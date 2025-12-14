import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Wand2, Square, Loader, Upload, Plus, Trash2 } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { WaveformCrop } from './WaveformCrop';
import { throttle } from '../../utils/throttle';
import { type PlaybackState } from '../../engine/audio/StreamBuffer';

// Tabs
type Tab = 'generate' | 'upload';

// Prompt Type
interface WeightedPrompt {
  id: string;
  text: string;
  weight: number;
}

import { MidiManager } from '../../engine/midi/MidiManager';
import { GenAISession } from '../../engine/genai/GenAISession';

export const SamplerModal: React.FC = () => {
  const { closeSampler } = useUIStore();
  const [activeTab, setActiveTab] = useState<Tab>('generate');
  
  // State from GenAI
  const [playbackState, setPlaybackState] = useState<PlaybackState>('stopped');
  
  // Prompt State
  const [prompts, setPrompts] = useState<WeightedPrompt[]>([
    { id: '1', text: 'Drum and Bass', weight: 1.0 },
    { id: '2', text: 'Jazz Chords', weight: 0.5 }
  ]);
  const [newPromptText, setNewPromptText] = useState('');

  // Throttled GenAI Update
  const updateGenAI = useRef(throttle((currentPrompts: WeightedPrompt[]) => {
      const payload = currentPrompts.map(p => ({ text: p.text, weight: p.weight }));
      GenAISession.getInstance().setWeightedPrompts(payload);
  }, 200)).current;

  // Listen to GenAI State
  useEffect(() => {
      const session = GenAISession.getInstance();
      session.onStateChange = (state) => setPlaybackState(state);
      return () => { session.onStateChange = null; };
  }, []);

  // MIDI Listening
  useEffect(() => {
     const midi = MidiManager.getInstance();
     midi.initialize();

     const handleKnob1 = (val: number) => handleWeightChange('1', val * 2); // Scale 0-1 to 0-2
     const handleKnob2 = (val: number) => handleWeightChange('2', val * 2);

     midi.on(16, handleKnob1); // CC 16
     midi.on(17, handleKnob2); // CC 17

     return () => {
         midi.off(16, handleKnob1);
         midi.off(17, handleKnob2);
     }
  }, []); // Only on mount

  const handleAddPrompt = () => {
    if (!newPromptText.trim()) return;
    const newP = { id: Date.now().toString(), text: newPromptText, weight: 0.5 };
    const updated = [...prompts, newP];
    setPrompts(updated);
    setNewPromptText('');
    updateGenAI(updated); // Update AI
  };

  const handleRemovePrompt = (id: string) => {
    const updated = prompts.filter(p => p.id !== id);
    setPrompts(updated);
    updateGenAI(updated); // Update AI
  };

  const handleWeightChange = (id: string, val: number) => {
    setPrompts(prev => {
        const updated = prev.map(p => p.id === id ? { ...p, weight: val } : p);
        updateGenAI(updated);
        return updated;
    });
  };

  const toggleGeneration = async () => {
    const session = GenAISession.getInstance();
    if (playbackState === 'playing' || playbackState === 'loading') {
        session.pause(); 
    } else {
        await session.play();
        // Send initial prompts
        updateGenAI(prompts);
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-8 animate-in fade-in duration-200">
      <div className="w-full max-w-5xl h-full max-h-[800px] bg-neutral-900 rounded-xl border border-neutral-700 shadow-2xl flex flex-col overflow-hidden">
        
        {/* HEADER */}
        <div className="h-16 border-b border-neutral-800 flex items-center justify-between px-6 bg-neutral-950 shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-indigo-500" />
              <span className="font-bold text-lg text-white">Sampler</span>
            </div>
            {/* TABS */}
            <div className="flex bg-neutral-900 rounded-lg p-1 border border-neutral-800">
               <button 
                 onClick={() => setActiveTab('generate')}
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'generate' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}
               >
                 AI Generator
               </button>
               <button
                 onClick={() => setActiveTab('upload')} 
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'upload' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}
               >
                 Upload
               </button>
            </div>
          </div>

          <button 
            onClick={closeSampler} 
            className="p-2 hover:bg-neutral-800 rounded-full transition-colors text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* MAIN CONTENT */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
           
           {/* LEFT PANEL: CONTROLS */}
           <div className="w-full md:w-96 border-r border-neutral-800 bg-neutral-900/50 flex flex-col min-h-0">
             
             {activeTab === 'generate' ? (
                <div className="p-6 flex flex-col gap-6 h-full overflow-y-auto">
                   
                   {/* ACTION BUTTON */}
                   <button 
                      onClick={toggleGeneration}
                      disabled={playbackState === 'loading'}
                      className={`w-full py-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-lg shrink-0 ${
                        playbackState === 'playing'
                          ? 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500/20 shadow-red-900/20' 
                          : playbackState === 'loading'
                          ? 'bg-neutral-800 text-neutral-400 cursor-wait'
                          : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-900/40'
                      }`}
                   >
                      {playbackState === 'loading' ? (
                          <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Connecting...
                          </>
                      ) : playbackState === 'playing' ? (
                        <>
                          <Square className="w-5 h-5 fill-current" />
                          Pause Session
                        </>
                      ) : (
                        <>
                          <Mic className="w-5 h-5" />
                          Start Session
                        </>
                      )}
                   </button>

                   {/* PROMPT STACK */}
                   <div className="space-y-3">
                     <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Sound Palette (Weighted)</label>
                     
                     <div className="space-y-3">
                        {prompts.map(p => (
                          <div key={p.id} className="bg-neutral-800/50 rounded-lg p-3 border border-neutral-700/50">
                             <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-white">{p.text}</span>
                                <button onClick={() => handleRemovePrompt(p.id)} className="text-neutral-600 hover:text-red-400">
                                   <Trash2 className="w-3.5 h-3.5" />
                                </button>
                             </div>
                             <div className="flex items-center gap-3">
                               <input 
                                 type="range" 
                                 min="0" max="2" step="0.1"
                                 value={p.weight}
                                 onChange={(e) => handleWeightChange(p.id, parseFloat(e.target.value))}
                                 className="flex-1 h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" 
                               />
                               <span className="text-xs font-mono text-indigo-300 w-8 text-right">{p.weight}</span>
                             </div>
                          </div>
                        ))}
                     </div>

                     {/* ADD PROMPT */}
                     <div className="flex gap-2">
                        <input 
                          value={newPromptText}
                          onChange={e => setNewPromptText(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleAddPrompt()}
                          placeholder="Add style (e.g. '80s Synth')"
                          className="flex-1 bg-neutral-800 border-neutral-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-neutral-600"
                        />
                        <button onClick={handleAddPrompt} className="bg-neutral-800 hover:bg-neutral-700 text-white p-2 rounded-md border border-neutral-700 transition-colors">
                           <Plus className="w-4 h-4" />
                        </button>
                     </div>
                   </div>

                   {/* GLOBAL PARAMS */}
                   <div className="space-y-4 pt-4 border-t border-neutral-800">
                     <div className="space-y-2">
                       <div className="flex justify-between text-xs text-neutral-500 uppercase font-bold tracking-wider">
                         <span>Chaos / Temp</span>
                         <span>0.7</span>
                       </div>
                       <input type="range" className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-neutral-500" />
                     </div>
                   </div>
                </div>
             ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-neutral-500 gap-4">
                   <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center">
                     <Upload className="w-8 h-8 text-neutral-600" />
                   </div>
                   <p className="text-sm">Drag audio files here or click to browse</p>
                   <button className="px-4 py-2 bg-neutral-800 text-white text-sm font-bold rounded-md hover:bg-neutral-700 transition-colors">
                     Select File
                   </button>
                </div>
             )}
           </div>

           {/* RIGHT PANEL: VISUALIZER */}
           <div className="flex-1 bg-black relative flex flex-col">
              {/* Visualizer Placeholder */}
              <div className="flex-1 flex items-center justify-center relative overflow-hidden">
                 {/* Grid */}
                 <div className="absolute inset-0 opacity-20" style={{ 
                    backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)', 
                    backgroundSize: '24px 24px' 
                 }}></div>
                 
                   <div className="text-neutral-600 font-mono text-xs w-full h-full p-4">
                      {activeTab === 'generate' ? (
                          <div className="w-full h-full flex items-center justify-center border border-dashed border-neutral-800 rounded-lg">
                             <span>Live Visualizer Placeholder</span>
                          </div>
                      ) : (
                          <WaveformCrop />
                      )}
                   </div>

              </div>

              {/* CAPTURE BAR */}
              <div className="h-20 border-t border-neutral-800 bg-neutral-900 p-4 flex items-center justify-between shrink-0">
                 <div className="text-xs text-neutral-500">
                   Capture Buffer: <span className="text-white font-mono">00:00 / 00:30</span>
                 </div>
                 <div className="flex gap-2">
                    <button className="px-4 py-2 bg-neutral-800 text-neutral-400 rounded-md text-sm font-bold border border-neutral-700 hover:bg-neutral-700 hover:text-white transition-colors">
                      Clear
                    </button>
                    <button disabled className="px-6 py-2 bg-indigo-600/50 text-white/50 rounded-md text-sm font-bold cursor-not-allowed">
                      Drag to Timeline
                    </button>
                 </div>
              </div>
           </div>

        </div>
      </div>
    </div>
  );
};
