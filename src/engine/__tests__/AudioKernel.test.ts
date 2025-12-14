import { describe, it, expect } from 'vitest';
import { AudioKernel } from '../AudioKernel';

describe('AudioKernel', () => {
  it('should be a singleton', () => {
    const k1 = AudioKernel.getInstance();
    const k2 = AudioKernel.getInstance();
    expect(k1).toBe(k2);
  });

  it('should initialize AudioContext in suspended state', () => {
    const kernel = AudioKernel.getInstance();
    expect(kernel.context.state).toBe('suspended');
  });

  it('should resume context', async () => {
    const kernel = AudioKernel.getInstance();
    await kernel.resume();
    expect(kernel.context.state).toBe('running');
  });
});
