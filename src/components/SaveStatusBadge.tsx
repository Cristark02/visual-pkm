import { AlertCircle, Check, CircleDot, Loader2 } from 'lucide-react';
import { useUI } from '../store/useUI';
import { saveCurrentDocument } from '../hooks/useAutosave';

/** Estado del autoguardado en la cabecera. En error es un botón: el clic permite volver a pedir permiso de escritura. */
const SaveStatusBadge = ({ compact = false }: { compact?: boolean }) => {
  const status = useUI(s => s.saveStatus);
  const error = useUI(s => s.saveError);
  if (status === 'idle') return null;

  const base = 'flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap';

  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={() => void saveCurrentDocument()}
        title={error ?? undefined}
        aria-label={`Error al guardar: ${error ?? ''}. Reintentar`}
        className={`${base} text-red-600 cursor-pointer ${compact ? 'min-h-11 px-2' : ''}`}
      >
        <AlertCircle size={14} /> {compact ? 'Reintentar' : 'Error al guardar · Reintentar'}
      </button>
    );
  }

  const view = {
    dirty: { icon: error ? <AlertCircle size={14} /> : <CircleDot size={14} />, text: 'Sin guardar', color: 'text-amber-700' },
    saving: { icon: <Loader2 size={14} className="animate-spin" />, text: 'Guardando…', color: 'text-gray-500' },
    saved: { icon: <Check size={14} />, text: 'Guardado', color: 'text-green-700' },
  }[status];

  return (
    <span role="status" aria-label={error ?? view.text} title={error ?? view.text} className={`${base} ${view.color}`}>
      {view.icon} {!compact && view.text}
    </span>
  );
};

export default SaveStatusBadge;
