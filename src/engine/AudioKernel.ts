/**
 * WebSongCreator - AudioKernel
 * Singleton class that wraps the AudioContext and manages the Master Bus.
 */
export class AudioKernel {
  private static instance: AudioKernel;
  public readonly context: AudioContext;
  public readonly masterGain: GainNode;
  public readonly limiter: DynamicsCompressorNode;

  private constructor() {
    // Initialize AudioContext
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.context = new AudioContextClass();

    // Create Master Bus Chain
    this.masterGain = this.context.createGain();
    this.limiter = this.context.createDynamicsCompressor();

    // Configure Limiter (Safety)
    this.limiter.threshold.value = -1.0; // Start compressing at -1dB
    this.limiter.knee.value = 12; // Soft knee
    this.limiter.ratio.value = 20; // High ratio (limiting)
    this.limiter.attack.value = 0.003; // Fast attack
    this.limiter.release.value = 0.25; // 250ms release

    // Connect Chain: MasterGain -> Limiter -> Destination
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.context.destination);

    // Initial State
    this.masterGain.gain.value = 0.8; // Default volume
  }

  /**
   * Get the singleton instance of the AudioKernel.
   */
  public static getInstance(): AudioKernel {
    if (!AudioKernel.instance) {
      AudioKernel.instance = new AudioKernel();
    }
    return AudioKernel.instance;
  }

  /**
   * Resumes the AudioContext. Must be called after a user gesture.
   */
  public async resume(): Promise<void> {
    if (this.context.state === 'suspended') {
      await this.context.resume();
      console.log('AudioContext Resumed');
    }
  }

  /**
   * Suspend the audio context (optional, for saving battery).
   */
  public async suspend(): Promise<void> {
    if (this.context.state === 'running') {
      await this.context.suspend();
    }
  }

  /**
   * Returns the current time of the audio context.
   */
  public get currentTime(): number {
    return this.context.currentTime;
  }
}
