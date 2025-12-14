/**
 * WebSongCreator - MidiManager
 * Handles Web MIDI API access and message normalized.
 * Singleton pattern to be used by UI components or Stores.
 */
export class MidiManager {
  private static instance: MidiManager;
  private access: MIDIAccess | null = null;
  
  // Callbacks for CC messages: key = CC Number, value = array of listeners
  private listeners: Map<number, ((value: number) => void)[]> = new Map();
  
  public isSupported: boolean = false;

  private constructor() {
    this.isSupported = !!navigator.requestMIDIAccess;
  }

  public static getInstance(): MidiManager {
    if (!MidiManager.instance) {
        MidiManager.instance = new MidiManager();
    }
    return MidiManager.instance;
  }

  public async initialize(): Promise<void> {
    if (!this.isSupported) {
        console.warn('Web MIDI API not supported in this environment.');
        return;
    }

    try {
        this.access = await navigator.requestMIDIAccess({ sysex: false });
        if (this.access) {
             console.log('MIDI Access Granted');
             
             // Attach to existing inputs
             for (const input of this.access.inputs.values()) {
                 input.onmidimessage = this.handleMessage.bind(this);
             }

             // Listen for connection changes
             this.access.onstatechange = (e: any) => {
                 const port = e.port;
                 if (port.type === 'input' && port.state === 'connected') {
                     port.onmidimessage = this.handleMessage.bind(this);
                 }
             };
        }
    } catch (err) {
        console.error('MIDI Access Denied or Failed', err);
    }
  }

  private handleMessage(event: MIDIMessageEvent): void {
      if (!event.data) return;
      
      const [status, data1, data2] = event.data;
      const type = status & 0xf0;
      
      // Control Change (0xB0)
      if (type === 0xb0) {
          const cc = data1;
          const value = data2;
          // Normalize value 0-127 -> 0.0-1.0 (optional, or keep raw)
          const normalized = value / 127.0;
          this.emit(cc, normalized);
      }
  }

  public on(cc: number, callback: (value: number) => void): void {
      if (!this.listeners.has(cc)) {
          this.listeners.set(cc, []);
      }
      this.listeners.get(cc)?.push(callback);
  }

  public off(cc: number, callback: (value: number) => void): void {
      const list = this.listeners.get(cc);
      if (list) {
          this.listeners.set(cc, list.filter(cb => cb !== callback));
      }
  }

  private emit(cc: number, value: number): void {
      const list = this.listeners.get(cc);
      if (list) {
          list.forEach(cb => cb(value));
      }
  }
}
