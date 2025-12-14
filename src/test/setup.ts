import { vi } from 'vitest';

// Mock Web Audio API
class AudioContextMock {
  state = 'suspended';
  currentTime = 0;
  destination = {};

  createGain() {
    return {
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { value: 1, linearRampToValueAtTime: vi.fn() },
    };
  }

  createDynamicsCompressor() {
    return {
      connect: vi.fn(),
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
    };
  }

  resume() {
    this.state = 'running';
    return Promise.resolve();
  }

  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
}

vi.stubGlobal('AudioContext', AudioContextMock);
vi.stubGlobal('requestAnimationFrame', (cb: any) => setTimeout(cb, 16));
vi.stubGlobal('cancelAnimationFrame', (id: any) => clearTimeout(id));
