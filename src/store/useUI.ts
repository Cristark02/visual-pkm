import { create } from 'zustand';
import type { CloudFile, CloudSyncState } from '../lib/storage/types';
import type { NodeType } from '../types/store';

/**
 * Estado de interfaz (no forma parte del documento ni del historial):
 * herramientas táctiles, hojas inferiores, modo conectar, avisos, filtros avanzados y estado cloud.
 */
export type SheetState = 'closed' | 'half' | 'full';
export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export interface AdvancedFilterCriteria {
  gender: string;
  clusterId: string;
  nodeType: '' | NodeType;
  onlyWithoutPhoto: boolean;
  onlyIsolated: boolean;
  onlyWithBirthDate: boolean;
  temporalMode: 'all' | 'active' | 'historical' | 'atDate';
  atDate: string; // YYYY-MM-DD
}

export const DEFAULT_ADVANCED_FILTERS: AdvancedFilterCriteria = {
  gender: '',
  clusterId: '',
  nodeType: '',
  onlyWithoutPhoto: false,
  onlyIsolated: false,
  onlyWithBirthDate: false,
  temporalMode: 'all',
  atDate: new Date().toISOString().slice(0, 10),
};

interface Toast {
  id: number;
  message: string;
  canUndo: boolean;
}

interface UIState {
  /** Selección múltiple táctil: el dedo dibuja caja y los toques suman/restan. */
  multiSelect: boolean;
  setMultiSelect: (v: boolean) => void;

  /** Ids de los nodos seleccionados en el lienzo (selección de React Flow). */
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  removeSelectedIds: (ids: string[]) => void;

  /** Modo "Conectar": id de la persona de origen, a la espera de tocar el destino. */
  connectFrom: string | null;
  setConnectFrom: (id: string | null) => void;

  /** Hoja de propiedades (solo móvil). */
  sheet: SheetState;
  setSheet: (s: SheetState) => void;

  addSheetOpen: boolean;
  setAddSheetOpen: (v: boolean) => void;

  /** Panel de filtros */
  filterOpen: boolean;
  setFilterOpen: (v: boolean) => void;

  /** Editor táctil a pantalla completa (texto / foto / flecha): id del nodo que se edita. */
  studioId: string | null;
  openStudio: (id: string) => void;
  closeStudio: () => void;

  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;

  /** Búsqueda global (Ctrl/Cmd+K) */
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;

  /** Modal de Google Drive / Nube */
  cloudModalOpen: boolean;
  setCloudModalOpen: (v: boolean) => void;

  /** Selector de estética */
  appearanceOpen: boolean;
  setAppearanceOpen: (v: boolean) => void;

  /** Chuleta de atajos de teclado (?) */
  shortcutsOpen: boolean;
  setShortcutsOpen: (v: boolean) => void;

  /** Estado del autoguardado local */
  saveStatus: SaveStatus;
  saveError: string | null;
  setSaveStatus: (status: SaveStatus, error?: string | null) => void;

  /** Estado de sincronización en nube (Drive) */
  cloudSync: CloudSyncState;
  setCloudSync: (patch: Partial<CloudSyncState>) => void;
  setCloudFile: (file: CloudFile | null) => void;

  /** Filtros avanzados combinables */
  advancedFilters: AdvancedFilterCriteria;
  setAdvancedFilters: (patch: Partial<AdvancedFilterCriteria>) => void;
  resetAdvancedFilters: () => void;

  toast: Toast | null;
  showToast: (message: string, canUndo?: boolean) => void;
  hideToast: () => void;
}

let toastSeq = 0;

export const useUI = create<UIState>((set) => ({
  multiSelect: false,
  setMultiSelect: (v) => set({ multiSelect: v }),

  selectedIds: [],
  setSelectedIds: (ids) => set((s) => (s.selectedIds.length === ids.length && s.selectedIds.every((x, i) => x === ids[i]) ? s : { selectedIds: ids })),
  removeSelectedIds: (ids) => set((s) => {
    const toRemove = new Set(ids);
    const next = s.selectedIds.filter(x => !toRemove.has(x));
    return next.length === s.selectedIds.length ? s : { selectedIds: next };
  }),

  connectFrom: null,
  setConnectFrom: (id) => set({ connectFrom: id }),

  sheet: 'closed',
  setSheet: (s) => set({ sheet: s }),

  studioId: null,
  openStudio: (id) => set({ studioId: id, addSheetOpen: false, connectFrom: null, sheet: 'closed' }),
  closeStudio: () => set({ studioId: null }),

  addSheetOpen: false,
  setAddSheetOpen: (v) => set({ addSheetOpen: v }),

  filterOpen: false,
  setFilterOpen: (v) => set({ filterOpen: v }),

  menuOpen: false,
  setMenuOpen: (v) => set({ menuOpen: v }),

  searchOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),

  cloudModalOpen: false,
  setCloudModalOpen: (v) => set({ cloudModalOpen: v }),

  appearanceOpen: false,
  setAppearanceOpen: (v) => set({ appearanceOpen: v }),

  shortcutsOpen: false,
  setShortcutsOpen: (v) => set({ shortcutsOpen: v }),

  saveStatus: 'idle',
  saveError: null,
  setSaveStatus: (status, error = null) => set({ saveStatus: status, saveError: error }),

  cloudSync: {
    connected: false,
    dirty: false,
    saving: false,
    lastSavedAt: null,
    error: null,
    file: null,
  },
  setCloudSync: (patch) => set((s) => ({ cloudSync: { ...s.cloudSync, ...patch } })),
  setCloudFile: (file) => set((s) => ({ cloudSync: { ...s.cloudSync, file } })),

  advancedFilters: { ...DEFAULT_ADVANCED_FILTERS },
  setAdvancedFilters: (patch) => set((s) => ({ advancedFilters: { ...s.advancedFilters, ...patch } })),
  resetAdvancedFilters: () => set({ advancedFilters: { ...DEFAULT_ADVANCED_FILTERS } }),

  toast: null,
  showToast: (message, canUndo = false) => {
    const id = ++toastSeq;
    set({ toast: { id, message, canUndo } });
    setTimeout(() => {
      set((s) => (s.toast?.id === id ? { toast: null } : s));
    }, 4500);
  },
  hideToast: () => set({ toast: null }),
}));
