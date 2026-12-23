import { create } from 'zustand';
import type { NodeData } from '../types/store';

interface ActiveInteraction {
  nodeId: string;
  patch: Partial<NodeData>;
}

interface InteractionState {
  active: ActiveInteraction | null;
  beginInteraction: (nodeId: string) => void;
  previewInteraction: (nodeId: string, patch: Partial<NodeData>) => void;
  commitOrClear: () => ActiveInteraction | null;
  cancelInteraction: () => void;
}

/**
 * Store transitorio para previsualizaciones a 60fps durante gestos continuos
 * (resize, rotación, curvatura) sin disparar reconstrucciones del grafo en Zustand
 * hasta soltar el puntero (pointerup).
 */
export const useInteraction = create<InteractionState>((set, get) => ({
  active: null,
  beginInteraction: (nodeId) => set({ active: { nodeId, patch: {} } }),
  previewInteraction: (nodeId, patch) => set((s) => ({
    active: {
      nodeId,
      patch: s.active?.nodeId === nodeId ? { ...s.active.patch, ...patch } : patch,
    },
  })),
  commitOrClear: () => {
    const cur = get().active;
    set({ active: null });
    return cur;
  },
  cancelInteraction: () => set({ active: null }),
}));
