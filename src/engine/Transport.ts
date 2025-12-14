import { AudioKernel } from './AudioKernel';

/**
 * WebSongCreator - Transport
 * Handles the Global Clock, Play/Pause state, and the Scheduler Loop.
 */
export class Transport {
  private static instance: Transport;
  private kernel: AudioKernel;
  
  public isPlaying: boolean = false;
  public bpm: number = 120;
  
  // Scheduler Config
  private lookahead: number = 25.0; // milliseconds
  private scheduleAheadTime: number = 0.1; // seconds
  private nextNoteTime: number = 0.0;
  private timerID: number | null = null;

  // Event Callbacks (for UI sync)
  private callbacks: (() => void)[] = [];

  private constructor() {
    this.kernel = AudioKernel.getInstance();
  }

  public static getInstance(): Transport {
    if (!Transport.instance) {
      Transport.instance = new Transport();
    }
    return Transport.instance;
  }

  /**
   * Starts the Transport.
   */
  public start(): void {
    if (this.isPlaying) return;

    // Ensure AudioContext is running
    if (this.kernel.context.state === 'suspended') {
      this.kernel.resume();
    }

    this.isPlaying = true;
    this.nextNoteTime = this.kernel.currentTime;
    this.scheduler();
  }

  /**
   * Stops the Transport.
   */
  public stop(): void {
    this.isPlaying = false;
    if (this.timerID) {
      cancelAnimationFrame(this.timerID);
      this.timerID = null;
    }
  }

  /**
   * The core scheduler loop.
   * Uses requestAnimationFrame for checking if audio needs to be scheduled.
   */
  private scheduler(): void {
    if (!this.isPlaying) return;

    // While there are notes that will need to play before the next interval,
    // schedule them and advance the pointer.
    while (this.nextNoteTime < this.kernel.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.nextNoteTime);
      this.advanceNote();
    }

    this.timerID = requestAnimationFrame(this.scheduler.bind(this));
  }

  /**
   * Temporary placeholder: Advance the timer by a 16th note.
   */
  private advanceNote(): void {
    const secondsPerBeat = 60.0 / this.bpm;
    // Advance by 1/16th note (0.25 of a beat)
    this.nextNoteTime += 0.25 * secondsPerBeat;
  }

  /**
   * Placeholder for triggering actual audio events.
   */
  private scheduleNote(time: number): void {
    // Determine 16th note index, etc.
    // Dispatch events to tracks.
    // For now, just a console log or emit
    this.callbacks.forEach(cb => cb());
  }

  public onTick(callback: () => void) {
    this.callbacks.push(callback);
  }
}
