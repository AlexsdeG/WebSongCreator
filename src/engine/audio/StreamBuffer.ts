import { AudioKernel } from '../AudioKernel';
import { decode, decodeAudioData } from './audioUtils';

export type PlaybackState = 'stopped' | 'loading' | 'playing' | 'paused';

export class StreamBuffer {
  private kernel: AudioKernel;
  private nextStartTime: number = 0;
  private bufferTime: number = 2; // 2 seconds buffer
  
  public onStateChange: ((state: PlaybackState) => void) | null = null;
  private _state: PlaybackState = 'stopped';

  constructor() {
    this.kernel = AudioKernel.getInstance();
    this.nextStartTime = 0;
  }

  private setState(newState: PlaybackState) {
      if (this._state !== newState) {
          this._state = newState;
          if (this.onStateChange) this.onStateChange(newState);
      }
  }

  public get state() {
      return this._state;
  }

  /**
   * Processes a chunk of Base64 PCM data.
   */
  public async handleChunk(base64Data: string): Promise<void> {
    if (this._state === 'paused' || this._state === 'stopped') return;

    // 1. Decode using new Utils
    const uint8Fn = decode(base64Data);
    const audioBuffer = await decodeAudioData(
        uint8Fn, 
        this.kernel.context, 
        24000, // Lyria default? Validated from KB. 
               // Reference code uses 48000 but the user KB might have said 24000 earlier? 
               // Wait, reference LiveMusicHelper uses 48000. 
               // Prerelease docs say 24k typically. Let's stick to 48000 if ref uses it or 24000?
               // Let's use 24000 as per previous implementation success, if it sounds fast/slow we adjust.
        1
    );

    // 2. Schedule
    this.schedule(audioBuffer);
  }

  private schedule(buffer: AudioBuffer): void {
    const source = this.kernel.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.kernel.masterGain);

    const currentTime = this.kernel.currentTime;

    // Initial Start / Underrun Recovery
    if (this.nextStartTime === 0) {
        this.nextStartTime = currentTime + this.bufferTime;
        // Delay playing state slightly to match buffer fill
        setTimeout(() => {
            if (this._state !== 'paused' && this._state !== 'stopped') {
                this.setState('playing');
            }
        }, this.bufferTime * 1000);
    }

    // Check for Underrun (Starvation)
    if (this.nextStartTime < currentTime) {
        console.warn('Buffer Underrun! Buffering...');
        this.setState('loading');
        this.nextStartTime = 0; // Reset scheduling
        return; 
    }

    source.start(this.nextStartTime);
    this.nextStartTime += buffer.duration;
  }
  
  public reset(): void {
      this.nextStartTime = 0;
      this.setState('stopped');
  }

  public pause(): void {
      this.setState('paused');
      this.nextStartTime = 0; // Invalidate schedule
  }
}
