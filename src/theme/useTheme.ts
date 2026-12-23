import { create } from 'zustand';
import { applyTheme, readTheme, saveTheme, type Theme } from './theme';

interface ThemeState extends Theme {
  setTheme: (patch: Partial<Theme>) => void;
}

/** Estética y paleta elegidas. Fuera de useStore: cambiarlas no modifica el mapa. */
export const useTheme = create<ThemeState>((set, get) => ({
  ...readTheme(),
  setTheme: (patch) => {
    set(patch);
    applyTheme(get());
    saveTheme(get());
  },
}));
