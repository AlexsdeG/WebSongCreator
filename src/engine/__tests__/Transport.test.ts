import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Transport } from '../Transport';
import { AudioKernel } from '../AudioKernel';

describe('Transport', () => {
  let transport: Transport;

  beforeEach(() => {
    // Reset singleton if possible, or just re-get
    transport = Transport.getInstance();
  });

  afterEach(() => {
    transport.stop();
  });

  it('should start with isPlaying false', () => {
    expect(transport.isPlaying).toBe(false);
  });

  it('should switch isPlaying to true on start', () => {
    // Mock AudioContext to be running so start() proceeds
    Object.defineProperty(AudioKernel.getInstance().context, 'state', {
        value: 'suspended',
        writable: true
    });
    
    transport.start();
    expect(transport.isPlaying).toBe(true);
  });

  it('should stop and reset isPlaying', () => {
    transport.start();
    transport.stop();
    expect(transport.isPlaying).toBe(false);
  });
});
