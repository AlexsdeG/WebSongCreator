import { GoogleGenAI, type LiveMusicSession } from '@google/genai';
import { StreamBuffer, type PlaybackState } from '../audio/StreamBuffer';
import { AudioKernel } from '../AudioKernel';

export interface WeightedPrompt {
    text: string;
    weight: number;
}

export class GenAISession {
  private static instance: GenAISession;
  private client: GoogleGenAI;
  private session: LiveMusicSession | null = null;
  private streamBuffer: StreamBuffer;
  
  public onError: ((err: string) => void) | null = null;
  public onStateChange: ((state: PlaybackState) => void) | null = null;
  
  private apiKey: string;
  private model: string = 'lyria-realtime-exp'; // Check valid model

  public static getInstance(): GenAISession {
    if (!GenAISession.instance) {
      GenAISession.instance = new GenAISession();
    }
    return GenAISession.instance;
  }

  private constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_API_KEY || '';
    this.client = new GoogleGenAI({ apiKey: this.apiKey, apiVersion: 'v1alpha' });
    this.streamBuffer = new StreamBuffer();
    
    // Bubble up state changes from buffer
    this.streamBuffer.onStateChange = (state) => {
        if (this.onStateChange) this.onStateChange(state);
    };
  }

  public async connect(): Promise<void> {
      try {
          this.session = await this.client.live.music.connect({
              model: this.model,
              callbacks: {
                  onmessage: async (msg) => {
                      // 1. Handle Audio
                      if (msg.serverContent?.audioChunks) {
                         const chunk = msg.serverContent.audioChunks[0]; // Assuming 1 chunk
                         if (chunk?.data) {
                             await this.streamBuffer.handleChunk(chunk.data);
                         }
                      }
                      // 2. Handle Safety/Filtered
                      if (msg.filteredPrompt) {
                          console.warn('Prompt Filtered:', msg.filteredPrompt);
                          if (this.onError) this.onError(`Filtered: ${msg.filteredPrompt.text}`);
                      }
                  },
                  onerror: (err) => {
                      console.error('GenAI Session Error:', err);
                      if (this.onError) this.onError(err.message || 'Connection Error');
                      this.stop();
                  },
                  onclose: (evt) => {
                      console.log('GenAI Session Closed', evt);
                      this.stop();
                  }
              }
          });
          console.log('GenAI Session Connected');
      } catch (err: any) {
          console.error('Failed to connect:', err);
          if (this.onError) this.onError(err.message);
          throw err;
      }
  }

  public async play() {
      // 1. Resume Audio Context (User gesture req)
      await AudioKernel.getInstance().resume();

      // 2. Connect if needed
      if (!this.session) {
          await this.connect();
      }
      
      // 3. Start Session & Buffer
      // We expect the user to have set prompts *before* or *immediately after* 
      // simple "play" might not be enough if no prompts, but let's assume prompts exist.
      this.session?.play();
  }

  public pause() {
      this.session?.pause();
      this.streamBuffer.pause();
  }

  public stop() {
      this.session?.stop(); // This closes the websocket usually? 
      // Reference code says session.stop() ...
      // If we want to keep connection open but stop audio, maybe just pause?
      // But let's follow reference: stop() closes session usually.
      this.streamBuffer.reset();
      this.session = null;
  }

  public async setWeightedPrompts(prompts: WeightedPrompt[]) {
      if (!this.session) return;
      try {
          await this.session.setWeightedPrompts({ weightedPrompts: prompts });
      } catch (e: any) {
          console.error('Error setting prompts', e);
      }
  }
}
