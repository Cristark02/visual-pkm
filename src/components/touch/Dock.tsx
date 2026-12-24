import { memo, useMemo, useRef } from 'react';
import { useReactFlow } from 'reactflow';
import {
  Plus, Filter, BoxSelect, Maximize, UserPlus, FolderPlus, Type, Image as ImageIcon, MoveUpRight,
  Link2, Pencil, Trash2, X, Check, Minus, Search,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { placeNode } from '../../lib/placeNode';
import { cameraDuration } from '../../lib/motion';
import { FILTER_PANEL_ID, FILTER_TOGGLE_ID, useActiveFilterCount } from '../../hooks/useActiveFilterCount';
import type { NodeType } from '../../types/store';
import type { UIMode } from '../../lib/useMedia';

interface DockProps {
  mode: Exclude<UIMode, 'desktop'>;
}

const ADD_TILES: { type: NodeType; label: string; icon: typeof Plus }[] = [
  { type: 'individual', label: 'Persona', icon: UserPlus },
  { type: 'cluster', label: 'Grupo', icon: FolderPlus },
  { type: 'textAnnotation', label: 'Texto', icon: Type },
  { type: 'imageAnnotation', label: 'Imagen', icon: ImageIcon },
  { type: 'arrowAnnotation', label: 'Flecha', icon: MoveUpRight },
];

const TYPE_LABEL: Record<string, string> = {
  individual: 'Persona', cluster: 'Grupo', textAnnotation: 'Texto', imageAnnotation: 'Imagen', arrowAnnotation: 'Flecha',
};

// Icono sobre rótulo, para que en 360px quepan todas las acciones y el nombre del elemento
const ACTION = 'console-tile min-w-[52px] min-h-[52px] px-2 shrink-0 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-ink select-none';
const ACTION_ACCENT = ACTION.replace('console-tile', 'console-tile-accent rounded-2xl').replace(' text-ink', '');
const ACTION_DANGER = ACTION.replace('text-ink', 'text-danger');
const KIND = 'text-xs font-bold uppercase tracking-wider text-accent-ink';

/**
 * Barra inferior táctil estilo Nintendo 3DS.
 */
const Dock = ({ mode }: DockProps) => {
  const flow = useReactFlow();
  const nodes = useStore(s => s.nodes);
  const edges = useStore(s => s.edges);
  const selectedEntityId = useStore(s => s.selectedEntityId);
  const selectedEntityType = useStore(s => s.selectedEntityType);
  const {
    multiSelect, setMultiSelect, connectFrom, setConnectFrom, sheet, setSheet,
    addSheetOpen, setAddSheetOpen, selectedIds, toast, hideToast, showToast, setSearchOpen,
    filterOpen, setFilterOpen,
  } = useUI();
  const filterCount = useActiveFilterCount();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const entity = useMemo(() => {
    if (!selectedEntityId) return null;
    if (selectedEntityType === 'edge') return edges.find(e => e.id === selectedEntityId) ?? null;
    return nodes.find(n => n.id === selectedEntityId) ?? null;
  }, [selectedEntityId, selectedEntityType, nodes, edges]);

  const isEdge = selectedEntityType === 'edge';
  const node = !isEdge ? (entity as typeof nodes[number] | null) : null;
  const isIndividual = node?.type === 'individual';
  const edgeData = isEdge ? (entity as typeof edges[number] | null)?.data : undefined;
  const isCurved = !!(edgeData?.controlPoints || edgeData?.curvature);

  const personName = (n?: typeof nodes[number] | null) =>
    n ? (n.data.identity?.alias || n.data.identity?.givenName || n.data.semanticLabel || 'Persona') : '';

  const label = isEdge
    ? 'Vínculo'
    : node ? (node.type === 'individual' ? personName(node) : (node.type === 'cluster' ? (node.data.semanticLabel || 'Grupo') : TYPE_LABEL[node.type])) : '';
  const kind = isEdge ? 'Relación' : node ? TYPE_LABEL[node.type] : '';

  const deleteSelected = () => {
    if (!selectedEntityId) return;
    if (isEdge) useStore.getState().removeEdge(selectedEntityId);
    else useStore.getState().removeNode(selectedEntityId);
    setSheet('closed');
    showToast('Eliminado', true);
  };

  const deleteMany = () => {
    const n = selectedIds.length;
    useStore.getState().removeNodes(selectedIds);
    setMultiSelect(false);
    showToast(`${n} elementos eliminados`, true);
  };

  const startConnect = () => {
    if (!node) return;
    setSheet('closed');
    setConnectFrom(node.id);
  };

  const straighten = () => {
    if (!selectedEntityId || !edgeData) return;
    useStore.getState().updateEdgeData(selectedEntityId, { data: { ...edgeData, curvature: 0, controlPoints: undefined } });
  };

  const connectSource = connectFrom ? nodes.find(n => n.id === connectFrom) : null;

  let context: React.ReactNode = null;
  if (connectFrom) {
    context = (
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className={KIND}>Conectar</div>
          <div className="text-sm font-bold text-ink leading-tight">Toca a la persona que quieres unir con {personName(connectSource)}</div>
        </div>
        <button type="button" onClick={() => setConnectFrom(null)} className={ACTION}>
          <X size={20} aria-hidden /> Cancelar
        </button>
      </div>
    );
  } else if (multiSelect) {
    context = (
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className={KIND}>Selección múltiple</div>
          <div className="text-sm font-bold text-ink leading-tight">
            {selectedIds.length === 0 ? 'Toca nodos o arrastra para encuadrarlos' : `${selectedIds.length} seleccionado${selectedIds.length === 1 ? '' : 's'}`}
          </div>
        </div>
        {selectedIds.length > 0 && (
          <button type="button" onClick={deleteMany} className={ACTION_DANGER}>
            <Trash2 size={20} aria-hidden /> Eliminar
          </button>
        )}
        <button type="button" onClick={() => setMultiSelect(false)} className={ACTION_ACCENT}>
          <Check size={20} aria-hidden /> Listo
        </button>
      </div>
    );
  } else if (entity) {
    context = (
      <div className="flex items-center gap-1.5">
        <div className="flex-1 min-w-0 pr-1">
          <div className={KIND}>{kind}</div>
          <div className="text-sm font-bold text-ink truncate">{label}</div>
        </div>
        {mode === 'phone' && (node?.type === 'individual' || node?.type === 'cluster' || isEdge) && (
          <button type="button" onClick={() => setSheet(sheet === 'closed' ? 'half' : 'closed')} className={ACTION_ACCENT}>
            <Pencil size={20} aria-hidden /> Editar
          </button>
        )}
        {isIndividual && (
          <button type="button" onClick={startConnect} className={ACTION}>
            <Link2 size={20} aria-hidden /> Conectar
          </button>
        )}
        {isEdge && isCurved && (
          <button type="button" onClick={straighten} className={ACTION}>
            <Minus size={20} aria-hidden /> Enderezar
          </button>
        )}
        <button type="button" onClick={deleteSelected} className={ACTION_DANGER}>
          <Trash2 size={20} aria-hidden /> Eliminar
        </button>
        <button type="button" onClick={() => { useStore.getState().setSelectedEntity(null, null); setSheet('closed'); }} aria-label="Quitar la selección" className="flat-key w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-ink active:bg-(--hover-strong)">
          <X size={20} />
        </button>
      </div>
    );
  }

  const dockItem = (active: boolean) =>
    `bar-button flex-1 min-w-0 min-h-[56px] flex flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold text-ink select-none active:translate-y-px border ${
      active ? 'is-active' : 'border-transparent active:bg-(--hover)'
    }`;

  const toggleAdd = () => { setFilterOpen(false); setAddSheetOpen(!addSheetOpen); };
  const toggleFilter = () => { setAddSheetOpen(false); setFilterOpen(!filterOpen); };

  return (
    <>
      {addSheetOpen && <div className="absolute inset-0 z-40" onClick={() => setAddSheetOpen(false)} />}

      <div
        data-bottom-ui
        className="dock-root absolute left-0 right-0 bottom-0 z-50 flex flex-col items-stretch gap-2 px-2 pointer-events-none"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
      >
        {/* Aviso con Deshacer. El contenedor siempre está montado para que el lector de pantalla lo anuncie */}
        <div role="status" className={toast ? 'self-center max-w-full' : 'sr-only'}>
          {toast && (
            <div className="pop-in pointer-events-auto bg-(--toast-bg) text-(--on-dark) rounded-2xl pl-4 pr-1 py-1 min-h-[52px] flex items-center gap-2">
              <span className="text-sm font-semibold pr-3">{toast.message}</span>
              {toast.canUndo && (
                <button
                  type="button"
                  onClick={() => { useStore.getState().undo(); hideToast(); }}
                  className="min-h-[44px] px-3 rounded-xl text-sm font-bold text-(--toast-accent) active:translate-y-px"
                >
                  Deshacer
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hoja "Añadir" */}
        {addSheetOpen && (
          <div
            role="group"
            aria-label="Añadir al lienzo"
            onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); addButtonRef.current?.focus(); setAddSheetOpen(false); } }}
            className="pop-in pointer-events-auto bg-surface rounded-3xl p-3"
          >
            <div className="text-xs font-extrabold uppercase tracking-wider text-muted px-1 pb-2">Añadir al lienzo</div>
            <div className="grid grid-cols-5 gap-2">
              {ADD_TILES.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => {
                      const newId = placeNode(t.type);
                      setAddSheetOpen(false); setMultiSelect(false);
                      if (newId && (t.type === 'textAnnotation' || t.type === 'imageAnnotation' || t.type === 'arrowAnnotation')) useUI.getState().openStudio(newId);
                    }}
                    className="console-tile min-h-[72px] flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold text-ink select-none"
                  >
                    <Icon size={26} className="text-accent-ink" aria-hidden />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Barra contextual */}
        {context && (
          <div className="pointer-events-auto bg-surface rounded-3xl px-3 py-2">
            {context}
          </div>
        )}

        {/* Dock */}
        <div role="toolbar" aria-label="Herramientas del mapa" className="app-toolbar pointer-events-auto bg-surface rounded-3xl p-1.5 flex items-stretch gap-1">
          <button
            ref={addButtonRef}
            type="button"
            onClick={toggleAdd}
            aria-expanded={addSheetOpen}
            className="flex-[1.2] min-h-[56px] flex flex-col items-center justify-center gap-0.5 rounded-2xl console-tile-accent text-[11px] font-extrabold select-none"
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden />
            <span className="dock-label">Añadir</span>
          </button>
          <button
            id={FILTER_TOGGLE_ID}
            type="button"
            onClick={toggleFilter}
            aria-label={filterCount > 0 ? `Filtros: ${filterCount} en uso` : 'Filtros'}
            aria-expanded={filterOpen}
            aria-controls={filterOpen ? FILTER_PANEL_ID : undefined}
            className={dockItem(filterOpen || filterCount > 0)}
          >
            <Filter size={19} aria-hidden />
            <span className="dock-label">{filterCount > 0 ? `Filtros (${filterCount})` : 'Filtros'}</span>
          </button>
          <button type="button" onClick={() => setSearchOpen(true)} className={dockItem(false)}>
            <Search size={19} aria-hidden />
            <span className="dock-label">Buscar</span>
          </button>
          <button
            type="button"
            onClick={() => { setMultiSelect(!multiSelect); setConnectFrom(null); setAddSheetOpen(false); }}
            className={dockItem(multiSelect)}
            aria-label="Varios: selección múltiple"
            aria-pressed={multiSelect}
          >
            <BoxSelect size={19} aria-hidden />
            <span className="dock-label">Varios</span>
          </button>
          <button type="button" onClick={() => flow.fitView({ duration: cameraDuration(350), padding: 0.2, maxZoom: 1.5 })} className={dockItem(false)}>
            <Maximize size={19} aria-hidden />
            <span className="dock-label">Centrar</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default memo(Dock);
