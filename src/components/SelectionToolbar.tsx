import { memo } from 'react';
import {
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignStartVertical,
  AlignCenterVertical,
  Columns3,
  Rows3,
  FolderPlus,
  Copy,
  FileDown,
  Trash2,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { exportToVectorPDF } from '../lib/pdfExporter';
import { NODE_ACCENT_COLORS, colorName } from './editor/constants';
import ColorSwatch from './ColorSwatch';

const GROUP = 'flex items-center gap-0.5 sm:border-l border-soft sm:pl-1';

const ToolButton = ({ label, icon: Icon, onClick, danger = false }: { label: string; icon: typeof Copy; onClick: () => void; danger?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center hover:bg-(--hover-strong) active:bg-(--hover-strong) active:translate-y-px cursor-pointer ${danger ? 'text-danger' : 'text-ink'}`}
  >
    <Icon size={18} />
  </button>
);

/**
 * Barra flotante de selección múltiple (cuando hay 2 o más nodos seleccionados):
 * alinear, distribuir, agrupar, duplicar, cambiar color en lote, exportar selección o eliminar.
 * En táctil los botones crecen a 44px (index.css) y la barra pasa a dos filas en el móvil.
 */
const SelectionToolbar = () => {
  const selectedIds = useUI(s => s.selectedIds);
  const alignNodes = useStore(s => s.alignNodes);
  const distributeNodes = useStore(s => s.distributeNodes);
  const createClusterFromNodes = useStore(s => s.createClusterFromNodes);
  const duplicateNodes = useStore(s => s.duplicateNodes);
  const batchUpdateNodes = useStore(s => s.batchUpdateNodes);
  const removeNodes = useStore(s => s.removeNodes);

  if (selectedIds.length < 2) return null;

  return (
    <div className="absolute inset-x-2 top-2 z-30 flex justify-center pointer-events-none select-none">
      <div role="toolbar" aria-label="Acciones de la selección" className="selection-toolbar pointer-events-auto bg-surface rounded-3xl px-2 py-1.5 flex flex-wrap items-center justify-center gap-1 max-w-full">
        <span role="status" className="text-xs font-extrabold text-ink px-2 py-1 bg-(--panel-strong) rounded-lg whitespace-nowrap">
          {selectedIds.length} seleccionados
        </span>

        <div className={GROUP}>
          <ToolButton label="Alinear a la izquierda" icon={AlignStartVertical} onClick={() => alignNodes(selectedIds, 'left')} />
          <ToolButton label="Centrar horizontalmente" icon={AlignCenterVertical} onClick={() => alignNodes(selectedIds, 'centerX')} />
          <ToolButton label="Alinear arriba" icon={AlignStartHorizontal} onClick={() => alignNodes(selectedIds, 'top')} />
          <ToolButton label="Centrar verticalmente" icon={AlignCenterHorizontal} onClick={() => alignNodes(selectedIds, 'centerY')} />
        </div>

        {selectedIds.length >= 3 && (
          <div className={GROUP}>
            <ToolButton label="Distribuir horizontalmente" icon={Columns3} onClick={() => distributeNodes(selectedIds, 'horizontal')} />
            <ToolButton label="Distribuir verticalmente" icon={Rows3} onClick={() => distributeNodes(selectedIds, 'vertical')} />
          </div>
        )}

        {/* Colores rápidos en lote */}
        <div className="hidden sm:flex items-center border-l border-soft pl-1">
          {NODE_ACCENT_COLORS.slice(0, 5).map(c => (
            <ColorSwatch key={c} color={c} title={`Aplicar color ${colorName(c)}`} onClick={() => batchUpdateNodes(selectedIds, { color: c })} />
          ))}
        </div>

        <div className={GROUP}>
          <ToolButton
            label="Crear grupo con la selección"
            icon={FolderPlus}
            onClick={() => {
              const cid = createClusterFromNodes(selectedIds, 'Nuevo Grupo');
              if (cid) useUI.getState().showToast('Grupo creado con la selección', true);
            }}
          />
          <ToolButton label="Duplicar selección (Ctrl+D)" icon={Copy} onClick={() => duplicateNodes(selectedIds)} />
          <ToolButton label="Exportar solo la selección a PDF" icon={FileDown} onClick={() => exportToVectorPDF({ onlySelected: true })} />
          <ToolButton
            label="Eliminar selección (Supr)"
            icon={Trash2}
            danger
            onClick={() => {
              if (window.confirm(`¿Eliminar ${selectedIds.length} elementos seleccionados?`)) {
                removeNodes(selectedIds);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default memo(SelectionToolbar);
