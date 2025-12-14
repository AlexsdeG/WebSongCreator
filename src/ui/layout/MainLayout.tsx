import React, { useEffect, useState } from 'react';
import { Play, Pause, Square, Music, Sliders } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { Transport } from '../../engine/Transport';
import { SamplerModal } from '../components/SamplerModal';

const MainLayout: React.FC = () => {
  const { isSamplerOpen, openSampler } = useUIStore();
  const [transportState, setTransportState] = useState({ isPlaying: false, bpm: 120 });
  
  // Transport instance (in a real app, use a dedicated hook)
  const transport = Transport.getInstance();

  const togglePlay = () => {
    if (transport.isPlaying) {
      transport.stop();
      setTransportState(s => ({ ...s, isPlaying: false }));
    } else {
      transport.start();
      setTransportState(s => ({ ...s, isPlaying: true }));
    }
  };

  return (
    <div className="flex flex-col h-screen bg-neutral-900 text-white overflow-hidden font-sans">
      {/* HEADER / TOP BAR */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-neutral-800 bg-neutral-950/50 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-indigo-400">
            <Music className="w-6 h-6" />
            <span className="text-xl font-bold tracking-tight">WebSongCreator</span>
          </div>
          <div className="h-6 w-px bg-neutral-700 mx-2" />
          
          <div className="flex items-center gap-2">
            <button 
              onClick={togglePlay}
              className={`p-2 rounded-full transition-all ${
                transportState.isPlaying 
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' 
                  : 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30'
              }`}
            >
              {transportState.isPlaying ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
            <div className="flex flex-col">
              <span className="text-xs text-neutral-500 font-mono uppercase">BPM</span>
              <span className="text-sm font-mono text-neutral-300">{transportState.bpm}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
           <button 
             onClick={openSampler}
             className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors text-sm font-medium shadow-lg shadow-indigo-900/20"
           >
             <Sliders className="w-4 h-4" />
             Open Sampler (AI)
           </button>
        </div>
      </header>

      {/* MAIN WORKSPACE - SPLIT VIEW */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT COLUMN: TRACK HEADERS */}
        <aside className="w-64 border-r border-neutral-800 bg-neutral-900 z-10">
           <div className="p-4 border-b border-neutral-800">
             <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Tracks</h2>
           </div>
           {/* Placeholder Tracks */}
           {[1, 2, 3, 4].map(i => (
             <div key={i} className="h-24 border-b border-neutral-800 bg-neutral-800/20 p-4 flex flex-col justify-center gap-1 group hover:bg-neutral-800/40 transition-colors">
               <span className="text-sm font-medium text-neutral-300">Track {i}</span>
               <div className="w-full h-1 bg-neutral-700 rounded-full overflow-hidden">
                 <div className="h-full w-2/3 bg-neutral-600 group-hover:bg-indigo-500 transition-colors"></div>
               </div>
             </div>
           ))}
        </aside>

        {/* RIGHT COLUMN: TIMELINE */}
        <main className="flex-1 bg-neutral-900 relative overflow-x-auto overflow-y-hidden">
           {/* Grid Background */}
           <div className="absolute inset-0 opacity-10" style={{ 
             backgroundImage: 'linear-gradient(to right, #404040 1px, transparent 1px), linear-gradient(to bottom, #404040 1px, transparent 1px)', 
             backgroundSize: '40px 100%' 
           }}></div>
           
           <div className="relative p-10 flex items-center justify-center h-full pointer-events-none">
             <div className="text-neutral-700 text-center">
                <Music className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <h3 className="text-xl font-bold opacity-40">Timeline Area</h3>
                <p className="opacity-30">Drag & Drop samples here in Phase 3</p>
             </div>
           </div>
        </main>
      </div>

      {/* BOTTOM PANEL: INFO / VISUALIZER */}
      <div className="h-12 border-t border-neutral-800 bg-neutral-950 px-6 flex items-center justify-between text-xs text-neutral-500 font-mono">
        <div>Phase 2: Sampler Implementation</div>
        <div>CPU: 0% | MEM: 45MB</div>
      </div>

      {/* MODALS */}
      {isSamplerOpen && <SamplerModal />}
    </div>
  );
};

export default MainLayout;
