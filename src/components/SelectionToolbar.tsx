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
import { NODE_ACCENT_COLORS } from './editor/constants';

/**
 * Barra flotante de selección múltiple (cuando hay 2 o más nodos seleccionados):
 * alinear, distribuir, agrupar, duplicar, cambiar color en lote, exportar selección o eliminar.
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
    <div className="select-none absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-surface border border-soft rounded-2xl px-2.5 py-1.5 flex flex-wrap items-center gap-1 max-w-[95vw] animate-in fade-in slide-in-from-top-2 duration-150">
      <span className="text-[11px] font-extrabold text-orange-700 px-2 py-1 bg-orange-100 rounded-xl whitespace-nowrap">
        {selectedIds.length} seleccionados
      </span>

      <div className="flex items-center gap-0.5 border-l border-[rgba(133,88,47,0.16)] pl-1">
        <button
          type="button"
          onClick={() => alignNodes(selectedIds, 'left')}
          title="Alinear a la izquierda"
          className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
        >
          <AlignStartVertical size={15} />
        </button>
        <button
          type="button"
          onClick={() => alignNodes(selectedIds, 'centerX')}
          title="Centrar horizontalmente"
          className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
        >
          <AlignCenterVertical size={15} />
        </button>
        <button
          type="button"
          onClick={() => alignNodes(selectedIds, 'top')}
          title="Alinear arriba"
          className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
        >
          <AlignStartHorizontal size={15} />
        </button>
        <button
          type="button"
          onClick={() => alignNodes(selectedIds, 'centerY')}
          title="Centrar verticalmente"
          className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
        >
          <AlignCenterHorizontal size={15} />
        </button>
      </div>

      {selectedIds.length >= 3 && (
        <div className="flex items-center gap-0.5 border-l border-[rgba(133,88,47,0.16)] pl-1">
          <button
            type="button"
            onClick={() => distributeNodes(selectedIds, 'horizontal')}
            title="Distribuir horizontalmente"
            className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
          >
            <Columns3 size={15} />
          </button>
          <button
            type="button"
            onClick={() => distributeNodes(selectedIds, 'vertical')}
            title="Distribuir verticalmente"
            className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
          >
            <Rows3 size={15} />
          </button>
        </div>
      )}

      {/* Colores rápidos en lote */}
      <div className="hidden sm:flex items-center gap-1 border-l border-[rgba(133,88,47,0.16)] pl-1.5 pr-1">
        {NODE_ACCENT_COLORS.slice(0, 5).map(c => (
          <button
            key={c}
            type="button"
            onClick={() => batchUpdateNodes(selectedIds, { color: c })}
            title={`Aplicar color ${c}`}
            className="w-4 h-4 rounded-full border border-white shadow-xs hover:scale-125 transition-transform cursor-pointer"
            style={{ backgroundColor: c }}
          />
        ))}
      </div>

      <div className="flex items-center gap-1 border-l border-[rgba(133,88,47,0.16)] pl-1">
        <button
          type="button"
          onClick={() => {
            const cid = createClusterFromNodes(selectedIds, 'Nuevo Grupo');
            if (cid) useUI.getState().showToast('Grupo creado con la selección', true);
          }}
          title="Crear grupo con la selección"
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-bold cursor-pointer"
        >
          <FolderPlus size={14} /> <span className="hidden md:inline">Agrupar</span>
        </button>
        <button
          type="button"
          onClick={() => duplicateNodes(selectedIds)}
          title="Duplicar selección (Ctrl+D)"
          className="p-1.5 rounded-lg hover:bg-orange-100/70 text-[#3b2418] cursor-pointer"
        >
          <Copy size={15} />
        </button>
        <button
          type="button"
          onClick={() => exportToVectorPDF({ onlySelected: true })}
          title="Exportar solo selección a PDF"
          className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700 cursor-pointer"
        >
          <FileDown size={15} />
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`¿Eliminar ${selectedIds.length} elementos seleccionados?`)) {
              removeNodes(selectedIds);
            }
          }}
          title="Eliminar selección"
          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
};

export default memo(SelectionToolbar);
