import { describe, it, expect } from 'vitest';
import { RingBuffer } from '../audio/RingBuffer';

describe('RingBuffer', () => {
  it('should store and retrieve data correctly', () => {
    // 1 second buffer at 100Hz for easy math
    const rb = new RingBuffer(1, 100);
    
    // Create data [1, 1, 1, ..., 1] (50 samples)
    const input = new Float32Array(50).fill(1);
    rb.push(input);
    
    const output = rb.getHistory(0.5); // Get last 0.5s (50 samples)
    expect(output.length).toBe(50);
    expect(output[0]).toBe(1);
  });

  it('should handle wrapping correctly', () => {
    // Size 4 buffer
    const rb = new RingBuffer(0.04, 100); // 4 samples
    
    // Push [1, 2, 3] -> Buffer: [1, 2, 3, 0] (pointer at 3)
    rb.push(new Float32Array([1, 2, 3]));
    
    // Push [4, 5] -> Wrap! -> Buffer: [5, 2, 3, 4] (pointer at 1)
    rb.push(new Float32Array([4, 5]));
    
    // Get last 4 samples. Should be [2, 3, 4, 5] ordered chronologically.
    // Wait, RingBuffer logic overwrites oldest.
    // History: 1, 2, 3, 4, 5. Last 4 are 2, 3, 4, 5.
    const history = rb.getHistory(0.04);
    
    expect(history[0]).toBe(2);
    expect(history[3]).toBe(5);
  });
});
