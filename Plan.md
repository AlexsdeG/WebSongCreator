# Project Plan: AI-Powered DAW (WebSongCreator)

## Architecture Overview
*   **Frontend:** React (UI), Zustand (State), PixiJS (High-perf visualization).
*   **Audio Engine:** Native Web Audio API (Headless class structure).
*   **AI:** Google GenAI SDK (`v1alpha` / `lyria-realtime-exp`).
*   **Build:** Vite + pnpm + TypeScript.

---

## Phase 1: Core Foundation & Audio Kernel
*Goal: Establish the project structure and the "Singleton" audio engine that runs independently of the UI.*

### Step 1.1: Project Skeleton & Tooling
- [ ] Initialize Vite project with React/TypeScript (`pnpm create vite`).
- [ ] Install core dependencies: `zustand` (state), `lucide-react` (icons), `clsx/tailwind` (styling).
- [ ] **Architecture Setup:** Create two distinct root folders: `src/ui` and `src/engine`.
- [ ] **Strict Mode:** Ensure `tsconfig.json` has `strict: true` to prevent audio state bugs.

### Step 1.2: The Audio Kernel (Singleton)
- [ ] Implement `AudioKernel.ts`. This class should manage the `AudioContext`.
- [ ] Implement `resumeContext()` method (browsers require user gesture to start audio).
- [ ] Create a `MasterBus` node (GainNode + Limiter/Compressor) to prevent clipping.
- [ ] **Test:** Write a unit test verifying `AudioContext` initializes in `suspended` state and switches to `running` on trigger.

### Step 1.3: The Global Clock & Transport
- [ ] Create `Transport.ts` class.
- [ ] Implement properties: `isPlaying`, `bpm`, `currentTime`, `loopStart`, `loopEnd`.
- [ ] Implement the `scheduler()` loop using `requestAnimationFrame` (for UI sync) and `context.currentTime` (for audio sync).
- [ ] **Test:** Create a test that logs time drifts. Ensure audio clock does not desync from system time.

---

## Phase 2: The "Live" AI Generator (The Sampler)
*Goal: The "Playground" where users generate, filter, and capture audio before placing it on the timeline.*

### Step 2.1: Google GenAI Connection
- [ ] Implement `GenAISession.ts` (Class).
- [ ] Handle WebSocket connection to `lyria-realtime-exp`.
- [ ] Implement `sendPrompts(weightedPrompts)` with a **throttle** (max 1 request per 200ms).
- [ ] **Security:** Set up a simple backend proxy or `.env` handling so API keys aren't exposed in client bundles.

### Step 2.2: Gapless Streaming & Buffering
- [ ] Implement `StreamBuffer.ts`.
- [ ] **Decoder:** Write a utility to convert base64 PCM chunks -> Int16 -> Float32 AudioBuffers. *Crucial: Move this to a Web Worker if performance drops.*
- [ ] **Scheduler:** Implement the `nextStartTime` logic (from the Knowledge Base) to queue chunks without clicks.
- [ ] **Test:** Mock incoming chunks and verify the buffer queue length increases without errors.

### Step 2.3: Capture & Slicing
- [ ] Create a `RingBuffer` (always keeps the last 30 seconds of audio in memory).
- [ ] Implement `captureRegion(start, end)`: Extracts a specific slice of the buffer.
- [ ] **Action:** Convert captured slice to a standard `AudioBuffer` and store it in a `SampleLibrary` (in-memory Map).

### Step 2.4: Generator UI
- [ ] Create the Modal Interface.
- [ ] Add "Live Controls" (Temperature, Density) knobs.
- [ ] Add "Prompt Stack" (List of active prompts with sliders).
- [ ] Visualizer: Draw the incoming stream waveform on a Canvas.

---

## Phase 3: The Timeline & Track Architecture
*Goal: A DAW-like grid where captured samples are arranged.*

### Step 3.1: Data Model (Store)
- [ ] Define interfaces: `Track`, `Clip`, `Project`.
- [ ] Create `useProjectStore` (Zustand).
    ```typescript
    interface Clip {
      id: string;
      sampleId: string; // Ref to SampleLibrary
      startTick: number; // Timeline position
      offset: number; // Start point within sample
      duration: number;
    }
    ```

### Step 3.2: Track & Clip Audio Nodes
- [ ] Implement `TrackChannel.ts` (Class). Contains: `GainNode` (Volume), `StereoPannerNode`.
- [ ] Implement `ClipPlayer.ts` (Class). Wraps `AudioBufferSourceNode`.
- [ ] **Signal Chain:** Clip -> Track Input -> Track Output -> Master Bus.

### Step 3.3: The Timeline UI (Grid)
- [ ] Create `TimelineView` component.
- [ ] Implement Zoom/Scroll state.
- [ ] Render `TrackRow` components.
- [ ] Render `Clip` components (absolute positioning based on `startTick`).

### Step 3.4: Drag & Drop Implementation
- [ ] Use `@dnd-kit` or custom mouse handlers.
- [ ] **Interaction:** Drag a "captured sample" from Phase 2 onto a Track.
- [ ] **Logic:** On drop, create a new `Clip` entry in the Store. Trigger the `AudioKernel` to schedule playback.

---

## Phase 4: Modular Plugin System (Effects Rack)
*Goal: Object-oriented, stackable effects that process audio Top-to-Bottom.*

### Step 4.1: The `AudioPlugin` Base Class
- [ ] Create `abstract class AudioPlugin`.
- [ ] Requirements:
    *   `input`: AudioNode
    *   `output`: AudioNode
    *   `params`: Map<string, AudioParam | number>
    *   `process(time: number)`: Function to update state.
- [ ] Implement `bypass` functionality.

### Step 4.2: Core Effects Implementation
- [ ] **Gain/Volume:** Simple utility plugin.
- [ ] **Delay:** Feedback delay line.
- [ ] **Filter:** BiquadFilter (Lowpass/Highpass with Resonance).
- [ ] **Reverb:** ConvolutionReverb (load impulse responses).

### Step 4.3: The Plugin Chain (Rack)
- [ ] Modify `TrackChannel`: Add `PluginChain` array.
- [ ] **Routing Logic:**
    *   Disconnect Track Input -> Track Output.
    *   Reconnect Track Input -> Plugin 1 -> Plugin 2 -> Track Output.
- [ ] **UI:** Create a "Rack View" where users can drag to reorder plugins.

### Step 4.4: Clip-Level vs Track-Level
- [ ] Add a `PluginChain` to the `Clip` class as well.
- [ ] **Hierarchy Test:** Ensure signal flows: `Clip Source` -> `Clip FX` -> `Track FX` -> `Master`.

---

## Phase 5: Automation System
*Goal: "Draw" movement for knobs and sliders.*

### Step 5.1: Automation Data Structure
- [ ] Define `AutomationLane`.
    ```typescript
    interface AutomationPoint { time: number; value: number; curve: 'linear' | 'exponential' }
    interface AutomationTarget { trackId: string; pluginId: string; paramId: string; }
    ```

### Step 5.2: The Interpolation Engine
- [ ] Implement `AutomationEngine` inside the Audio Kernel.
- [ ] **Lookahead:** Every 100ms, scan for automation points occurring in the near future.
- [ ] **Apply:** Use `AudioParam.linearRampToValueAtTime()` for native nodes.
- [ ] **Apply (Virtual):** For non-native params (like AI settings), calculate value per frame and update the JS object.

### Step 5.3: UI - The Automation Editor
- [ ] Create an overlay on `TrackRow` or `Clip`.
- [ ] **Interaction:** Double click to add point. Drag to move.
- [ ] **Visuals:** Draw SVG path connecting points.
- [ ] **Mapping:** Right-click *any* knob in the UI -> "Edit Automation". This links the knob to a new Lane.

---

## Phase 6: Persistence & Refinement
*Goal: Save functionality and smooth UX.*

### Step 6.1: Serialization (Save/Load)
- [ ] Create `ProjectSerializer`.
- [ ] **Challenge:** `AudioBuffer` cannot be JSON stringified.
- [ ] **Solution:** Convert buffers to Blob/Base64 or use IndexedDB to store heavy audio data. Save the JSON structure (tracks/clips/plugin settings) separately.

### Step 6.2: Optimization
- [ ] **Virtualization:** Only render tracks/clips currently visible in the viewport.
- [ ] **Web Workers:** Move the "AI Stream Decoding" and "Project Serialization" to workers to keep the UI at 60fps.

---

## Testing Strategy

### Unit Tests (Vitest)
1.  **Audio Math:** Test the decibel-to-gain conversion logic.
2.  **Automation Interpolation:** Given time `T` between Point A and Point B, assert the calculated value is correct.
3.  **Plugin Chain:** Verify that adding a plugin correctly reroutes the `connect()` graph.

### Integration Tests
1.  **Store <> Engine Sync:** Action: Add Track in Store. Assertion: `AudioKernel` has one more `TrackChannel` instance.
2.  **Load Project:** Mock a JSON project file. Load it. Assert the number of clips and active plugins matches.

### Manual "Feel" Tests
1.  **The "Zipper" Test:** Rapidly move a volume fader. Ensure no crackling (zipper noise) occurs (requires smoothing/ramping).
2.  **Latency Test:** Hit "Generate" on AI. Measure time to first sound. (Aim for <1s).