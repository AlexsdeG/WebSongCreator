Project Name: WebSongCreator

### 1. Technology Stack Recommendations

To satisfy "fast UI," "robust code," and "web-based," this is the optimal stack:

*   **Build Tool:** **Vite** (Instant HMR, crucial for tweaking UI knobs).
*   **Package Manager:** **pnpm** (Disk efficient, fast installation).
*   **Language:** **TypeScript** (Strict mode required for complex audio state).
*   **UI Framework:** **React** or **SolidJS**.
    *   *Why not Lit (from KB)?* While the Knowledge Base uses Lit, a full DAW requires complex state management (drag-and-drop, track orchestration, history/undo). React has a richer ecosystem for this (e.g., `react-use-gesture`, `zustand`). *SolidJS* is a faster alternative if raw DOM performance is #1.
*   **State Management:** **Zustand** (for UI state) + **Refs/Class Instances** (for Audio Engine). *Never put the AudioContext in a React State/Store to avoid re-renders causing glitches.*
*   **AI Integration:** **@google/genai** (v1alpha).
*   **Audio Engine:** **Native Web Audio API** (No Tone.js).
    *   *Why?* The Knowledge Base emphasizes raw PCM decoding and scheduling. Libraries often add overhead/latency.
*   **Visuals:** **PixiJS** or **Canvas API** (For 60FPS waveform rendering).

---

### 2. Architecture: The "Tri-Layer" Model

To ensure the music never stutters even if the UI lags, use a decoupled architecture.

#### Layer A: The Core Engine (Headless)
This runs the logic. It doesn't know the UI exists.
*   **`AudioKernel`**: Singleton. Wraps `AudioContext`. Handles the "Global Clock" and mixing.
*   **`PluginHost`**: Manages the chain of effects (VST-like structure).
*   **`GenAISession`**: Dedicated class for the Google Socket connection (from KB logic).

#### Layer B: The Bridge (State)
*   **`TrackStore`**: specific store for track data (volume, pan, sample URLs).
*   **`SelectionStore`**: Which clip is selected? Which knobs are active?

#### Layer C: The UI (Visuals)
*   **`TimelineView`**: The DAW grid.
*   **`GeneratorModal`**: The AI playground.
*   **`MixerPanel`**: Faders and Knobs.

---

### 3. Core Features & "DAW-Like" Workflow

Here is how to structure the specific features you requested:

#### Feature 1: The "Generator Modal" (The Forge)
This is where the user interacts with the AI before adding to the track.
*   **Input:** "DJ Prompts" (Sliders for genres, knobs for density/temperature).
*   **Process:** Connects to `lyria-realtime-exp`.
*   **Live Preview:** Plays the generated audio stream immediately (using the `nextStartTime` logic from the KB).
*   **Action:** "Capture". When the user hears something good, they hit "Drag to Timeline".
*   **Technical:** This converts the accumulated `AudioBuffer` chunks from the stream into a fixed `Blob` or `AudioBuffer` meant for the DAW tracks.

#### Feature 2: The Track Editor (Timeline)
*   **Structure:** multiple `Row` components.
*   **Instances:** `AudioClip` instances.
*   **Drag & Drop:** Use `@dnd-kit/core` or `react-draggable`.
*   **Fine-tuning:**
    *   *Fade In/Out handles* (Web Audio Gain ramps).
    *   *Pitch Shift* (`playbackRate`).
    *   *Slicing:* Non-destructive editing (changing start/end offset of the buffer node).

#### Feature 3: Modular Effect System (OOP)
You need a class-based system for effects so they are expandable.

```typescript
// Abstract Base Class
abstract class AudioPlugin {
  public input: AudioNode;
  public output: AudioNode;
  protected context: AudioContext;

  constructor(ctx: AudioContext) {
    this.context = ctx;
    this.input = ctx.createGain();
    this.output = ctx.createGain();
  }

  abstract setParam(key: string, value: number): void;
  connect(destination: AudioNode) { this.output.connect(destination); }
}

// Example Implementation: Delay
class SimpleDelay extends AudioPlugin {
  private delayNode: DelayNode;

  constructor(ctx: AudioContext) {
    super(ctx);
    this.delayNode = ctx.createDelay();
    this.input.connect(this.delayNode);
    this.delayNode.connect(this.output);
  }

  setParam(key: string, value: number) {
    if (key === 'time') this.delayNode.delayTime.value = value;
  }
}
```

---

### 4. Implementation Details & Structure

Here is the recommended folder structure and code strategies.

#### Project Structure
```text
/src
  /audio             <-- The Brain (No UI code here!)
    /engine
      AudioKernel.ts     <-- Main Context & Scheduler
      Transport.ts       <-- Play/Pause/BPM logic
    /genai
      LyriaClient.ts     <-- Wraps Google SDK (Socket logic)
      PromptManager.ts   <-- Handles weighted prompts
    /plugins
      BasePlugin.ts
      Reverb.ts
      Compressor.ts
  /components        <-- The UI
    /knobs
      RotaryKnob.tsx     <-- SVG based, mouse-drag logic
      FaderSlider.tsx
    /daw
      Timeline.tsx
      TrackRow.tsx
      Clip.tsx
    /generator
      AiSessionModal.tsx
  /store
    useProjectStore.ts   <-- Zustand store
```

#### Vital Code Strategies (From Knowledge Base)

**1. The PCM Decoder Utility:**
You must implement the `decodeAudioData` (Int16 to Float32) efficiently. Do this in a **Web Worker** if possible to keep the UI thread free for animations.

**2. Gapless Streaming Logic:**
In your `LyriaClient.ts`, maintain the scheduler logic:
```typescript
// LyriaClient.ts (Simplified)
handleAudioChunk(chunk: Uint8Array) {
  // 1. Decode
  const buffer = await this.decode(chunk); 
  
  // 2. Schedule
  const src = this.ctx.createBufferSource();
  src.buffer = buffer;
  
  // 3. Perfect Timing (The "Zipper" effect prevention)
  // Ensure we schedule slightly ahead if we are falling behind
  const queueTime = Math.max(this.context.currentTime, this.nextStartTime);
  src.start(queueTime);
  
  this.nextStartTime = queueTime + buffer.duration;
  
  // 4. Record for Drag-and-Drop
  this.recordingBuffer.push(buffer); 
}
```

**3. Throttled UI Controls:**
When you make a "Knob" component, do not send the value to the AI on every pixel of movement.

```typescript
// utils/throttle.ts
export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  }
}

// In your UI Component
const updateAI = throttle((val) => aiSession.setWeight('Techno', val), 200);
```

---

### 5. UI Layout Ideas

#### A. The "Channel Strip" Style (Settings per Layer)
Instead of a boring list of inputs, create vertical "strips" for the AI settings, similar to a mixer.
*   **Top:** Generative Params (Temperature, Density).
*   **Middle:** Prompt Weights (Knobs for "Drums", "Bass", "Synth").
*   **Bottom:** Audio Effects (Insert slots for Reverb/Delay).

#### B. The "Prompt-to-Sample" Workflow
1.  **Top Bar:** Transport controls (Play, Stop, BPM).
2.  **Center:** The Timeline. Empty initially.
3.  **Button:** "New AI Layer".
4.  **Popup:**
    *   User types "Cyberpunk Jazz".
    *   Adjusts a slider for "Chaos" (Temperature).
    *   Clicks "Generate".
    *   Waveform streams in.
    *   User clicks "Keep".
    *   The popup closes, and a new purple clip appears on Track 1.

---

### 7. Feasibility Check

*   **Is it feasible web-based?** Yes. Tools like *Soundtrap* or *BandLab* work entirely in the browser. Using the Native Web Audio API is the key to performance.
*   **Latency:** The AI stream has network latency (approx 500ms-1s start time). You cannot use it for "live jamming" alongside a metronome perfectly without buffering.
*   **Solution:** Treat the AI as a **"Sampler"** (Generate -> Buffer -> Play on Grid), rather than a live instrument. This solves the latency issue entirely for the final song structure.