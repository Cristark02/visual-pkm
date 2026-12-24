import { create } from 'zustand';
import type { VisualPkmDocument, NodeModel, EdgeModel, DocumentMetadata, NodeType, NodeData } from '../types/store';
import { useUI } from './useUI';
import { normalizeDocument } from '../lib/documentMigration';
import { clearMediaCache } from '../lib/mediaResolver';

export interface UpdateOpts {
  history?: boolean;
  /** false = ajuste automático (p. ej. medir un texto), no una edición del usuario. */
  dirty?: boolean;
}

const MAX_HISTORY = 40;
const COALESCE_MS = 1000;

interface HistorySnapshot {
  nodes: NodeModel[];
  edges: EdgeModel[];
}

interface ClipboardData {
  nodes: NodeModel[];
  edges: EdgeModel[];
}

/**
 * Clona de forma ligera la estructura del grafo preservando por referencia las cadenas Base64 pesadas
 * (en JavaScript las cadenas son inmutables, pero evitar JSON.stringify/parse sobre imágenes de varios MB
 * hace el historial O(1) respecto al tamaño de los medios).
 */
function cloneNodeForSnapshot(n: NodeModel): NodeModel {
  const d = n.data;
  return {
    id: n.id,
    type: n.type,
    data: {
      ...d,
      ...(d.identity ? { identity: { ...d.identity } } : {}),
      ...(d.mediaReferences ? { mediaReferences: { ...d.mediaReferences } } : {}),
      ...(d.biographicalAttributes ? { biographicalAttributes: { ...d.biographicalAttributes } } : {}),
      ...(d.visualPosition ? { visualPosition: { ...d.visualPosition } } : {}),
      ...(d.visualDimensions ? { visualDimensions: { ...d.visualDimensions } } : {}),
      ...(d.imageStyle ? { imageStyle: { ...d.imageStyle } } : {}),
      ...(d.arrowStyle ? { arrowStyle: { ...d.arrowStyle } } : {}),
      ...(d.styleConfig ? { styleConfig: { ...d.styleConfig } } : {}),
      ...(d.clusterIds ? { clusterIds: [...d.clusterIds] } : {}),
    },
  };
}

function cloneEdgeForSnapshot(e: EdgeModel): EdgeModel {
  return {
    ...e,
    ...(e.data
      ? {
          data: {
            ...e.data,
            ...(e.data.temporalBounds ? { temporalBounds: { ...e.data.temporalBounds } } : {}),
            ...(e.data.controlPoints ? { controlPoints: [{ ...e.data.controlPoints[0] }, { ...e.data.controlPoints[1] }] as [{ t: number; d: number }, { t: number; d: number }] } : {}),
          },
        }
      : {}),
  };
}

function createSnapshot(nodes: NodeModel[], edges: EdgeModel[]): HistorySnapshot {
  return {
    nodes: nodes.map(cloneNodeForSnapshot),
    edges: edges.map(cloneEdgeForSnapshot),
  };
}

function shallowChanged(target: Record<string, any> | undefined, patch: Record<string, any>): boolean {
  if (!target) return true;
  for (const key of Object.keys(patch)) {
    const nextVal = patch[key];
    const prevVal = target[key];
    if (nextVal !== prevVal) {
      if (
        nextVal &&
        prevVal &&
        typeof nextVal === 'object' &&
        typeof prevVal === 'object' &&
        JSON.stringify(nextVal) === JSON.stringify(prevVal)
      ) {
        continue;
      }
      return true;
    }
  }
  return false;
}

function snapshotsEqual(a: HistorySnapshot, b: HistorySnapshot): boolean {
  if (a.nodes.length !== b.nodes.length || a.edges.length !== b.edges.length) return false;
  for (let i = 0; i < a.nodes.length; i++) {
    if (JSON.stringify(a.nodes[i]) !== JSON.stringify(b.nodes[i])) return false;
  }
  for (let i = 0; i < a.edges.length; i++) {
    if (JSON.stringify(a.edges[i]) !== JSON.stringify(b.edges[i])) return false;
  }
  return true;
}

interface PKMState {
  documentVersion: string;
  metadata: DocumentMetadata | null;
  nodes: NodeModel[];
  edges: EdgeModel[];

  selectedEntityId: string | null;
  selectedEntityType: 'node' | 'edge' | null;

  hasUnsavedChanges: boolean;
  markSaved: () => void;

  // History (Undo / Redo) + estado de coalescencia aislado por documento
  past: HistorySnapshot[];
  future: HistorySnapshot[];
  _coalesceKey: string | null;
  _coalesceAt: number;

  pushSnapshot: (coalesceKey?: string) => void;
  undo: () => void;
  redo: () => void;

  // Filter state
  /** null = filtro apagado (todo visible). [] = filtro activo sin categorías (todo atenuado). */
  activeFilterCategories: string[] | null;
  setActiveFilterCategories: (cats: string[] | null) => void;
  toggleFilterCategory: (cat: string) => void;
  selectAllFilterCategories: (allCats: string[]) => void;
  deselectAllFilterCategories: () => void;
  clearFilterCategories: () => void;

  // Clipboard
  clipboard: ClipboardData | null;
  copyNodes: (ids: string[]) => void;
  pasteClipboard: (offset?: { x: number; y: number }) => string[];
  duplicateNodes: (ids: string[]) => string[];

  // Actions
  loadDocument: (doc: VisualPkmDocument) => void;
  clearDocument: () => void;
  setSelectedEntity: (id: string | null, type: 'node' | 'edge' | null) => void;

  addNode: (type: NodeType, position?: { x: number; y: number }) => void;
  addEdge: (source: string, target: string) => void;

  /** `opts.history: false` evita registrar historial (arrastres en curso, recálculos automáticos). */
  updateNodeData: (id: string, data: Partial<NodeData>, opts?: UpdateOpts) => void;
  updateNode: (id: string, updates: Partial<NodeModel>) => void;
  updateEdgeData: (id: string, data: Partial<EdgeModel>, opts?: UpdateOpts) => void;

  updateNodeNotes: (id: string, notes: string) => void;
  updateEdgeNotes: (id: string, notes: string) => void;

  removeNode: (id: string) => void;
  /** Borra varios nodos, y las uniones indicadas, en un único paso de historial. */
  removeNodes: (ids: string[], edgeIds?: string[]) => void;
  removeEdge: (id: string) => void;

  // Operaciones de selección múltiple & agrupación manual
  alignNodes: (ids: string[], mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => void;
  distributeNodes: (ids: string[], axis: 'horizontal' | 'vertical') => void;
  batchUpdateNodes: (ids: string[], dataPatch: Partial<NodeData>) => void;
  createClusterFromNodes: (ids: string[], label?: string) => string | null;
  dissolveCluster: (clusterId: string) => void;
}

export const useStore = create<PKMState>((set, get) => ({
  documentVersion: '1.0.0',
  metadata: null,
  nodes: [],
  edges: [],
  selectedEntityId: null,
  selectedEntityType: null,

  hasUnsavedChanges: false,
  markSaved: () => set({ hasUnsavedChanges: false }),

  past: [],
  future: [],
  _coalesceKey: null,
  _coalesceAt: 0,

  activeFilterCategories: null,
  setActiveFilterCategories: (cats) => set({ activeFilterCategories: cats }),
  toggleFilterCategory: (cat) => set((state) => {
    const current = state.activeFilterCategories ?? [];
    const exists = current.includes(cat);
    return {
      activeFilterCategories: exists ? current.filter(c => c !== cat) : [...current, cat],
    };
  }),
  selectAllFilterCategories: (allCats) => set({ activeFilterCategories: [...allCats] }),
  deselectAllFilterCategories: () => set({ activeFilterCategories: [] }),
  clearFilterCategories: () => set({ activeFilterCategories: null }),

  clipboard: null,

  pushSnapshot: (coalesceKey) => {
    const now = Date.now();
    const { nodes, edges, past, _coalesceKey, _coalesceAt } = get();
    if (coalesceKey) {
      const sameBurst = coalesceKey === _coalesceKey && now - _coalesceAt < COALESCE_MS;
      set({ _coalesceKey: coalesceKey, _coalesceAt: now });
      if (sameBurst) return;
    } else {
      set({ _coalesceKey: null, _coalesceAt: 0 });
    }

    const snapshot = createSnapshot(nodes, edges);
    if (past.length > 0 && snapshotsEqual(past[past.length - 1], snapshot)) {
      return;
    }

    set({
      past: [...past.slice(-(MAX_HISTORY - 1)), snapshot],
      future: [],
    });
  },

  undo: () => {
    const { past, future, nodes, edges } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, -1);
    const current = createSnapshot(nodes, edges);
    useUI.getState().setSelectedIds([]);
    set({
      nodes: previous.nodes,
      edges: previous.edges,
      past: newPast,
      future: [current, ...future],
      selectedEntityId: null,
      selectedEntityType: null,
      _coalesceKey: null,
      _coalesceAt: 0,
      hasUnsavedChanges: true,
    });
  },

  redo: () => {
    const { past, future, nodes, edges } = get();
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    const current = createSnapshot(nodes, edges);
    useUI.getState().setSelectedIds([]);
    set({
      nodes: next.nodes,
      edges: next.edges,
      past: [...past, current],
      future: newFuture,
      selectedEntityId: null,
      selectedEntityType: null,
      _coalesceKey: null,
      _coalesceAt: 0,
      hasUnsavedChanges: true,
    });
  },

  loadDocument: (rawDoc) => {
    const doc = normalizeDocument(rawDoc);
    clearMediaCache();
    useUI.getState().setSelectedIds([]);
    useUI.getState().resetAdvancedFilters();
    useUI.getState().setSaveStatus('saved');
    set({
      documentVersion: doc.documentVersion,
      metadata: doc.metadata,
      nodes: doc.nodes,
      edges: doc.edges,
      selectedEntityId: null,
      selectedEntityType: null,
      past: [],
      future: [],
      _coalesceKey: null,
      _coalesceAt: 0,
      activeFilterCategories: null,
      hasUnsavedChanges: false,
    });
  },

  clearDocument: () => {
    clearMediaCache();
    useUI.getState().setSelectedIds([]);
    useUI.getState().resetAdvancedFilters();
    useUI.getState().setSaveStatus('idle');
    set({
      metadata: null,
      nodes: [],
      edges: [],
      selectedEntityId: null,
      selectedEntityType: null,
      past: [],
      future: [],
      _coalesceKey: null,
      _coalesceAt: 0,
      activeFilterCategories: null,
      hasUnsavedChanges: false,
    });
  },

  setSelectedEntity: (id, type) => set({
    selectedEntityId: id,
    selectedEntityType: type,
  }),

  addNode: (type, position) => {
    get().pushSnapshot();
    set((state) => {
      const id = `node-${crypto.randomUUID()}`;
      const isFirst = state.nodes.length === 0;

      let visualPosition: { x: number; y: number } | undefined = undefined;

      if (position) {
        if (type === 'cluster') {
          visualPosition = { x: Math.round(position.x - 400), y: Math.round(position.y - 400) };
        } else if (type === 'textAnnotation') {
          visualPosition = { x: Math.round(position.x - 70), y: Math.round(position.y - 25) };
        } else if (type === 'imageAnnotation') {
          visualPosition = { x: Math.round(position.x - 100), y: Math.round(position.y - 100) };
        } else if (type === 'arrowAnnotation') {
          visualPosition = { x: Math.round(position.x - 80), y: Math.round(position.y) };
        } else {
          visualPosition = { x: Math.round(position.x - 40), y: Math.round(position.y - 40) };
        }
      } else if (type === 'cluster' && state.nodes.length > 0) {
        let maxY = -Infinity;
        state.nodes.forEach(n => {
          const y = n.data.visualPosition?.y || 0;
          const h = n.data.visualDimensions?.height || (n.type === 'cluster' ? 800 : 80);
          if (y + h > maxY) maxY = y + h;
        });
        if (maxY === -Infinity) maxY = 0;
        visualPosition = { x: 0, y: maxY + 150 };
      }

      let nodeData: NodeData;
      if (type === 'textAnnotation') {
        nodeData = {
          description: 'Texto...',
          visualPosition,
          styleConfig: { fontFamily: 'sans', highlightStyle: 'pill', bgColor: '#ffffff', textColor: '#1e293b', textAlign: 'center' },
        };
      } else if (type === 'imageAnnotation') {
        nodeData = {
          visualPosition,
          visualDimensions: { width: 200, height: 200 },
          imageStyle: { shape: 'rounded', zoom: 1, offsetX: 0, offsetY: 0 },
        };
      } else if (type === 'arrowAnnotation') {
        nodeData = {
          visualPosition,
          visualDimensions: { width: 160, height: 24 },
          arrowStyle: { length: 160, angle: 0, thickness: 4, headThickness: 4, dash: 'solid', head: 'end', color: '#475569' },
        };
      } else if (type === 'cluster') {
        nodeData = {
          semanticLabel: 'Nuevo Grupo',
          historicalNotes: '',
          visualPosition,
          visualDimensions: { width: 800, height: 800 },
        };
      } else {
        nodeData = {
          identity: { givenName: isFirst ? 'Tú' : 'Nueva', familyName: isFirst ? '' : 'Persona' },
          biographicalAttributes: { shape: 'circle' },
          historicalNotes: '',
          visualPosition,
        };
      }

      const newNode: NodeModel = { id, type, data: nodeData };
      return { nodes: [...state.nodes, newNode], selectedEntityId: id, selectedEntityType: 'node', hasUnsavedChanges: true };
    });
  },

  addEdge: (source, target) => {
    get().pushSnapshot();
    set((state) => {
      const id = `edge-${crypto.randomUUID()}`;
      const newEdge: EdgeModel = {
        id,
        sourceNodeId: source,
        targetNodeId: target,
        semanticRelationshipType: 'Conexión',
        data: { contextualNotes: '' },
      };
      return { edges: [...state.edges, newEdge], selectedEntityId: id, selectedEntityType: 'edge', hasUnsavedChanges: true };
    });
  },

  updateNodeData: (id, data, opts) => {
    const existing = get().nodes.find(n => n.id === id);
    if (!existing) return;
    if (!shallowChanged(existing.data as Record<string, any>, data as Record<string, any>)) {
      return;
    }
    if (opts?.history !== false) get().pushSnapshot(`node:${id}`);
    set((state) => ({
      nodes: state.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, ...data } } : n),
      ...(opts?.dirty !== false ? { hasUnsavedChanges: true } : {}),
    }));
  },

  updateNode: (id, updates) => {
    const existing = get().nodes.find(n => n.id === id);
    if (!existing) return;
    set((state) => ({
      nodes: state.nodes.map(n => n.id === id ? { ...n, ...updates, data: { ...n.data, ...(updates.data || {}) } } : n),
      hasUnsavedChanges: true,
    }));
  },

  updateEdgeData: (id, data, opts) => {
    const existing = get().edges.find(e => e.id === id);
    if (!existing) return;
    if (!shallowChanged(existing as unknown as Record<string, any>, data as Record<string, any>)) {
      return;
    }
    if (opts?.history !== false) get().pushSnapshot(`edge:${id}`);
    set((state) => ({
      edges: state.edges.map(e => e.id === id ? { ...e, ...data } : e),
      hasUnsavedChanges: true,
    }));
  },

  updateNodeNotes: (id, notes) => {
    const existing = get().nodes.find(n => n.id === id);
    if (!existing || existing.data.historicalNotes === notes) return;
    get().pushSnapshot(`node:${id}`);
    set((state) => ({
      nodes: state.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, historicalNotes: notes } } : n),
      hasUnsavedChanges: true,
    }));
  },

  updateEdgeNotes: (id, notes) => {
    const existing = get().edges.find(e => e.id === id);
    if (!existing || existing.data?.contextualNotes === notes) return;
    get().pushSnapshot(`edge:${id}`);
    set((state) => ({
      edges: state.edges.map(e => e.id === id ? { ...e, data: { ...e.data, contextualNotes: notes } } : e),
      hasUnsavedChanges: true,
    }));
  },

  removeNode: (id) => {
    const existing = get().nodes.find(n => n.id === id);
    if (!existing) return;
    get().pushSnapshot();
    useUI.getState().removeSelectedIds([id]);
    set((state) => {
      const isCluster = existing.type === 'cluster';
      let remainingNodes = state.nodes.filter(n => n.id !== id);
      if (isCluster) {
        remainingNodes = remainingNodes.map(n => {
          if (n.data.clusterIds?.includes(id)) {
            return { ...n, data: { ...n.data, clusterIds: n.data.clusterIds.filter(c => c !== id) } };
          }
          return n;
        });
      }
      const remainingEdges = state.edges.filter(e => e.sourceNodeId !== id && e.targetNodeId !== id);
      return {
        nodes: remainingNodes,
        edges: remainingEdges,
        selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
        selectedEntityType: state.selectedEntityId === id ? null : state.selectedEntityType,
        hasUnsavedChanges: true,
      };
    });
  },

  removeNodes: (ids, edgeIds = []) => {
    if (ids.length === 0 && edgeIds.length === 0) return;
    get().pushSnapshot();
    useUI.getState().removeSelectedIds(ids);
    const gone = new Set([...ids, ...edgeIds]);
    set((state) => ({
      nodes: state.nodes
        .filter(n => !gone.has(n.id))
        .map(n => (n.data.clusterIds?.some(c => gone.has(c))
          ? { ...n, data: { ...n.data, clusterIds: n.data.clusterIds!.filter(c => !gone.has(c)) } }
          : n)),
      edges: state.edges.filter(e => !gone.has(e.id) && !gone.has(e.sourceNodeId) && !gone.has(e.targetNodeId)),
      selectedEntityId: state.selectedEntityId && gone.has(state.selectedEntityId) ? null : state.selectedEntityId,
      selectedEntityType: state.selectedEntityId && gone.has(state.selectedEntityId) ? null : state.selectedEntityType,
      hasUnsavedChanges: true,
    }));
  },

  removeEdge: (id) => {
    const existing = get().edges.find(e => e.id === id);
    if (!existing) return;
    get().pushSnapshot();
    set((state) => ({
      edges: state.edges.filter(e => e.id !== id),
      selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
      selectedEntityType: state.selectedEntityId === id ? null : state.selectedEntityType,
      hasUnsavedChanges: true,
    }));
  },

  copyNodes: (ids) => {
    if (ids.length === 0) return;
    const { nodes, edges } = get();
    const idSet = new Set(ids);
    const copiedNodes = nodes.filter(n => idSet.has(n.id)).map(cloneNodeForSnapshot);
    const copiedEdges = edges
      .filter(e => idSet.has(e.sourceNodeId) && idSet.has(e.targetNodeId))
      .map(cloneEdgeForSnapshot);
    set({ clipboard: { nodes: copiedNodes, edges: copiedEdges } });
  },

  pasteClipboard: (offset = { x: 48, y: 48 }) => {
    const { clipboard } = get();
    if (!clipboard || clipboard.nodes.length === 0) return [];
    get().pushSnapshot();
    const idMap = new Map<string, string>();
    const newNodes: NodeModel[] = clipboard.nodes.map(orig => {
      const clone = cloneNodeForSnapshot(orig);
      const newId = `node-${crypto.randomUUID()}`;
      idMap.set(orig.id, newId);
      clone.id = newId;
      const vp = clone.data.visualPosition || { x: 0, y: 0 };
      clone.data.visualPosition = { x: vp.x + offset.x, y: vp.y + offset.y };
      return clone;
    });
    // Las copias pertenecen al grupo copiado con ellas o, si no, al original mientras siga existiendo
    const existingIds = new Set(get().nodes.map(n => n.id));
    for (const n of newNodes) {
      if (!n.data.clusterIds) continue;
      n.data.clusterIds = n.data.clusterIds
        .map(c => idMap.get(c) ?? c)
        .filter(c => existingIds.has(c) || newNodes.some(x => x.id === c));
    }
    const newEdges: EdgeModel[] = clipboard.edges
      .map(orig => {
        const src = idMap.get(orig.sourceNodeId);
        const tgt = idMap.get(orig.targetNodeId);
        if (!src || !tgt) return null;
        const clone = cloneEdgeForSnapshot(orig);
        clone.id = `edge-${crypto.randomUUID()}`;
        clone.sourceNodeId = src;
        clone.targetNodeId = tgt;
        return clone;
      })
      .filter((e): e is EdgeModel => e !== null);

    const newIds = newNodes.map(n => n.id);
    set((state) => ({
      nodes: [...state.nodes, ...newNodes],
      edges: [...state.edges, ...newEdges],
      selectedEntityId: newIds.length === 1 ? newIds[0] : null,
      selectedEntityType: newIds.length === 1 ? 'node' : null,
      hasUnsavedChanges: true,
    }));
    useUI.getState().setSelectedIds(newIds);
    return newIds;
  },

  duplicateNodes: (ids) => {
    if (ids.length === 0) return [];
    get().copyNodes(ids);
    return get().pasteClipboard({ x: 40, y: 40 });
  },

  alignNodes: (ids, mode) => {
    if (ids.length < 2) return;
    get().pushSnapshot();
    const idSet = new Set(ids);
    const { nodes } = get();
    const targets = nodes.filter(n => idSet.has(n.id));
    if (targets.length < 2) return;

    const boxes = targets.map(n => {
      const x = n.data.visualPosition?.x ?? 0;
      const y = n.data.visualPosition?.y ?? 0;
      const w = n.data.visualDimensions?.width ?? (n.type === 'cluster' ? 800 : 80);
      const h = n.data.visualDimensions?.height ?? (n.type === 'cluster' ? 800 : 80);
      return { id: n.id, x, y, w, h };
    });

    const minX = Math.min(...boxes.map(b => b.x));
    const maxR = Math.max(...boxes.map(b => b.x + b.w));
    const avgCx = boxes.reduce((acc, b) => acc + b.x + b.w / 2, 0) / boxes.length;
    const minY = Math.min(...boxes.map(b => b.y));
    const maxB = Math.max(...boxes.map(b => b.y + b.h));
    const avgCy = boxes.reduce((acc, b) => acc + b.y + b.h / 2, 0) / boxes.length;

    const posMap = new Map<string, { x: number; y: number }>();
    for (const b of boxes) {
      let nx = b.x;
      let ny = b.y;
      if (mode === 'left') nx = minX;
      else if (mode === 'right') nx = maxR - b.w;
      else if (mode === 'centerX') nx = Math.round(avgCx - b.w / 2);
      else if (mode === 'top') ny = minY;
      else if (mode === 'bottom') ny = maxB - b.h;
      else if (mode === 'centerY') ny = Math.round(avgCy - b.h / 2);
      posMap.set(b.id, { x: Math.round(nx), y: Math.round(ny) });
    }

    set((state) => ({
      nodes: state.nodes.map(n => posMap.has(n.id) ? { ...n, data: { ...n.data, visualPosition: posMap.get(n.id)! } } : n),
      hasUnsavedChanges: true,
    }));
  },

  distributeNodes: (ids, axis) => {
    if (ids.length < 3) return;
    get().pushSnapshot();
    const idSet = new Set(ids);
    const { nodes } = get();
    const boxes = nodes
      .filter(n => idSet.has(n.id))
      .map(n => ({
        id: n.id,
        x: n.data.visualPosition?.x ?? 0,
        y: n.data.visualPosition?.y ?? 0,
        w: n.data.visualDimensions?.width ?? (n.type === 'cluster' ? 800 : 80),
        h: n.data.visualDimensions?.height ?? (n.type === 'cluster' ? 800 : 80),
      }));
    if (boxes.length < 3) return;

    boxes.sort((a, b) => axis === 'horizontal' ? (a.x + a.w / 2) - (b.x + b.w / 2) : (a.y + a.h / 2) - (b.y + b.h / 2));
    const first = boxes[0];
    const last = boxes[boxes.length - 1];
    const startC = axis === 'horizontal' ? first.x + first.w / 2 : first.y + first.h / 2;
    const endC = axis === 'horizontal' ? last.x + last.w / 2 : last.y + last.h / 2;
    const step = (endC - startC) / (boxes.length - 1);

    const posMap = new Map<string, { x: number; y: number }>();
    boxes.forEach((b, i) => {
      const targetC = startC + i * step;
      posMap.set(b.id, axis === 'horizontal'
        ? { x: Math.round(targetC - b.w / 2), y: b.y }
        : { x: b.x, y: Math.round(targetC - b.h / 2) });
    });

    set((state) => ({
      nodes: state.nodes.map(n => posMap.has(n.id) ? { ...n, data: { ...n.data, visualPosition: posMap.get(n.id)! } } : n),
      hasUnsavedChanges: true,
    }));
  },

  batchUpdateNodes: (ids, dataPatch) => {
    if (ids.length === 0) return;
    get().pushSnapshot();
    const idSet = new Set(ids);
    set((state) => ({
      nodes: state.nodes.map(n => idSet.has(n.id) ? { ...n, data: { ...n.data, ...dataPatch } } : n),
      hasUnsavedChanges: true,
    }));
  },

  createClusterFromNodes: (ids, label = 'Nuevo Grupo') => {
    const { nodes } = get();
    const idSet = new Set(ids);
    const members = nodes.filter(n => idSet.has(n.id) && n.type !== 'cluster');
    if (members.length === 0) return null;

    get().pushSnapshot();
    const pad = 60;
    const minX = Math.min(...members.map(n => n.data.visualPosition?.x ?? 0)) - pad;
    const minY = Math.min(...members.map(n => n.data.visualPosition?.y ?? 0)) - pad;
    const maxX = Math.max(...members.map(n => (n.data.visualPosition?.x ?? 0) + (n.data.visualDimensions?.width ?? 80))) + pad;
    const maxY = Math.max(...members.map(n => (n.data.visualPosition?.y ?? 0) + (n.data.visualDimensions?.height ?? 80))) + pad + 30;

    const clusterId = `node-${crypto.randomUUID()}`;
    const clusterNode: NodeModel = {
      id: clusterId,
      type: 'cluster',
      data: {
        semanticLabel: label,
        historicalNotes: '',
        visualPosition: { x: Math.round(minX), y: Math.round(minY) },
        visualDimensions: { width: Math.max(220, Math.round(maxX - minX)), height: Math.max(220, Math.round(maxY - minY)) },
      },
    };

    set((state) => ({
      nodes: [
        ...state.nodes.map(n => idSet.has(n.id) && n.type === 'individual'
          ? { ...n, data: { ...n.data, clusterIds: Array.from(new Set([...(n.data.clusterIds || []), clusterId])) } }
          : n),
        clusterNode,
      ],
      selectedEntityId: clusterId,
      selectedEntityType: 'node',
      hasUnsavedChanges: true,
    }));
    return clusterId;
  },

  dissolveCluster: (clusterId) => {
    get().removeNode(clusterId);
  },
}));
