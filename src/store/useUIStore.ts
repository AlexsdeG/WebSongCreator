import { create } from 'zustand';

interface UIState {
  isSamplerOpen: boolean;
  openSampler: () => void;
  closeSampler: () => void;
  toggleSampler: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSamplerOpen: false,
  openSampler: () => set({ isSamplerOpen: true }),
  closeSampler: () => set({ isSamplerOpen: false }),
  toggleSampler: () => set((state) => ({ isSamplerOpen: !state.isSamplerOpen })),
}));
