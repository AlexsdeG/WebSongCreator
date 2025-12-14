/**
 * RingBuffer
 * Stores a fixed duration of audio history (e.g., 30 seconds).
 * Useful for "Retroactive Capture" functionality.
 */
export class RingBuffer {
  private buffer: Float32Array;
  private size: number;
  private writePointer: number = 0;
  private sampleRate: number;

  constructor(durationSeconds: number, sampleRate: number = 44100) {
    this.size = sampleRate * durationSeconds;
    this.sampleRate = sampleRate;
    this.buffer = new Float32Array(this.size);
  }

  /**
   * Pushes new chunk data into the ring buffer.
   */
  public push(data: Float32Array): void {
    // If chunk is larger than total buffer, just take the end
    if (data.length > this.size) {
        data = data.slice(data.length - this.size);
    }

    const len = data.length;
    
    // Case 1: Data fits without wrapping
    if (this.writePointer + len <= this.size) {
        this.buffer.set(data, this.writePointer);
        this.writePointer += len;
    } 
    // Case 2: Data wraps around
    else {
        const endSpace = this.size - this.writePointer;
        this.buffer.set(data.slice(0, endSpace), this.writePointer);
        this.buffer.set(data.slice(endSpace), 0);
        this.writePointer = len - endSpace;
    }
    
    if (this.writePointer >= this.size) {
        this.writePointer = 0;
    }
  }

  /**
   * Gets the last N seconds of audio as a linear array.
   * This is computationally expensive, use only on 'Capture'.
   */
  public getHistory(seconds: number): Float32Array {
      const samplesNeeded = Math.floor(seconds * this.sampleRate);
      const safeSamples = Math.min(samplesNeeded, this.size);
      
      const result = new Float32Array(safeSamples);
      
      // We need to read *backwards* from writePointer? 
      // Or easier: reconstruct the linear buffer by unwrapping the loop.
      
      // Pointer is currently at the "index of the NEXT write".
      // So the "latest" sample is at writePointer - 1.
      
      // Let's deduce start index.
      // If we want the *last* 'safeSamples' amount:
      
      let readStart = this.writePointer - safeSamples;
      if (readStart < 0) readStart += this.size;
      
      // Now read 'safeSamples' from readStart, handling wrap.
      if (readStart + safeSamples <= this.size) {
          result.set(this.buffer.slice(readStart, readStart + safeSamples));
      } else {
          const firstPart = this.buffer.slice(readStart, this.size);
          const secondPart = this.buffer.slice(0, safeSamples - firstPart.length);
          result.set(firstPart);
          result.set(secondPart, firstPart.length);
      }
      
      return result;
  }
}
