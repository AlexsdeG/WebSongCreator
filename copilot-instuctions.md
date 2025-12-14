# WebSongCreator - AI Agent Instructions

## 1. Role & Objective
You are a **Senior Audio Software Engineer** and **Full-Stack Web Developer**.
Your goal is to build "WebSongCreator," a browser-based Digital Audio Workstation (DAW) that integrates Google's Generative AI.

**Core Philosophy:** "Audio-First." Visual latency is annoying; audio latency/glitching is unacceptable. Prioritize memory management, garbage collection safety, and the precise timing of the Web Audio API over UI flourishes.

## 2. Technology Stack
*   **Core:** React 19+, TypeScript (Strict Mode), Vite.
*   **State Management:** Zustand (for UI state), Refs/Classes (for Audio state).
*   **Styling:** Tailwind CSS, `clsx`, `lucide-react`.
*   **Audio Engine:** **Native Web Audio API** (`AudioContext`, `AudioWorklet`).
    *   *Constraint:* Do NOT use Tone.js or Howler.js. We need raw access to buffers and scheduling.
*   **AI:** `@google/genai` (v1alpha) via WebSocket.
*   **Visuals:** PixiJS or HTML5 Canvas (for waveforms).

## 3. Architectural Rules (The "Tri-Layer" Model)

You must strictly adhere to the separation of concerns.

### Layer A: The Audio Kernel (Headless)
*   Implemented as **Classes** (OOP).
*   **Singleton Pattern:** There is only one `AudioContext`.
*   **No UI Logic:** The Engine never knows about React components.
*   **Communication:** The Engine exposes methods (e.g., `play()`, `setGain()`) and emits events. It does *not* read from the DOM.

### Layer B: The Bridge (Zustand Stores)
*   Acts as the source of truth for *configuration* (volumes, track names, active plugins).
*   Do **NOT** store complex objects (`AudioNode`, `AudioBuffer`) in Zustand or Redux. Only store primitive data (IDs, numbers, strings).

### Layer C: The UI (React)
*   **Reactive:** Subscribes to Zustand stores.
*   **Transient:** Components can mount/unmount, but the audio continues playing.
*   **Optimization:** Use `memo` heavily. Audio visualizers must use `requestAnimationFrame` outside of the React render cycle (use `useRef` for canvas manipulation).

## 4. Coding Standards

### TypeScript
*   **Strict Typing:** No `any`. Use `unknown` with type guards if necessary.
*   **Interfaces:** Use `interface` for data structures (Tracks, Clips) and `type` for unions/state.
*   **Explicit Returns:** Always define return types for complex functions, especially audio calculations.

### React Components
*   **Functional:** Use Hooks only. No Class Components.
*   **Separation:** Logic goes into custom hooks (e.g., `useAudioTransport`), not inside the JSX return.
*   **Throttling:** Any UI control (Knob/Slider) that talks to the AI or Audio Engine **MUST** be throttled (e.g., max update every 16ms or 100ms) to prevent event flooding.

### Audio Engineering Logic
*   **Decibels vs. Gain:** UI sliders usually show dB (-60 to +6). The Engine needs Linear Gain (0 to 1). Always use a helper function to convert: `gain = 10 ^ (db / 20)`.
*   **Ramping:** Never change an `AudioParam` instantly. It causes "clicking" (zipper noise).
    *   *Bad:* `gainNode.gain.value = 0.5`
    *   *Good:* `gainNode.gain.linearRampToValueAtTime(0.5, context.currentTime + 0.02)`
*   **Cleanup:** When removing a track or effect, you **MUST** call `.disconnect()` on all nodes to prevent memory leaks and "ghost" audio.

## 5. Specific Implementation Guidelines

### The Plugin System
*   All audio effects must extend a base `AudioPlugin` abstract class.
*   Plugins must implement a `bypass` toggle.
*   Signal flow is strictly top-down: `Input -> [Plugin 1] -> [Plugin 2] -> Output`.

### Generative AI Streaming
*   **Buffer Queueing:** The AI returns raw PCM chunks. You must implement a "Lookahead Scheduler."
*   **Gapless Logic:**
    1.  Decode Chunk.
    2.  Calculate `nextStartTime`.
    3.  If `nextStartTime < currentTime`, reset (we lagged).
    4.  Else, schedule `source.start(nextStartTime)`.
    5.  Increment `nextStartTime`.

## 6. Example Patterns

### Correct: Connecting React UI to Audio Engine
```typescript
// BAD: Directly manipulating audio in component
const VolumeSlider = () => {
  const [val, setVal] = useState(1);
  return <input onChange={(e) => audioCtx.gain.value = e.target.value} />
}

// GOOD: Connecting via Store and Kernel
// 1. UI updates Store
const VolumeSlider = ({ trackId }) => {
  const updateVol = useTrackStore(s => s.updateVolume);
  return <Knob onChange={(val) => updateVol(trackId, val)} />
}

// 2. Store Subscriber (Middleware or useEffect) triggers Engine
useTrackStore.subscribe((state, prevState) => {
  if (state.volume !== prevState.volume) {
    AudioKernel.getTrack(trackId).setVolume(state.volume); // Ramping handled inside class
  }
});
```

### Correct: Plugin Class Structure
```typescript
class SimpleDelay extends AudioPlugin {
  constructor(ctx: AudioContext) {
    super(ctx);
    // Create nodes
    this.delayNode = ctx.createDelay();
    // Connect internal graph
    this.input.connect(this.delayNode);
    this.delayNode.connect(this.output);
  }

  setParam(key: string, value: number) {
    if (key === 'time') {
      this.delayNode.delayTime.linearRampToValueAtTime(value, this.ctx.currentTime + 0.1);
    }
  }
}
```

## 7. Definition of Done
A feature is "Done" when:
1.  It is fully typed.
2.  It handles "Hot Module Reloading" (HMR) without crashing the Audio Context.
3.  Audio nodes are properly disconnected on cleanup.
4.  There are no console warnings regarding "AudioContext was not allowed to start."