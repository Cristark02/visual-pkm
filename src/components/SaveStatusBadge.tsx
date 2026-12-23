import { AlertCircle, Check, CircleDot, Loader2 } from 'lucide-react';
import { useUI } from '../store/useUI';
import { saveCurrentDocument } from '../hooks/useAutosave';

/** Estado del autoguardado en la cabecera. En error es un botón: el clic permite volver a pedir permiso de escritura. */
const SaveStatusBadge = ({ compact = false }: { compact?: boolean }) => {
  const status = useUI(s => s.saveStatus);
  const error = useUI(s => s.saveError);
  if (status === 'idle') return null;

  const base = `save-badge flex items-center font-semibold whitespace-nowrap ${compact ? 'flex-col justify-center text-[11px] leading-tight' : 'gap-1 text-xs'}`;

  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={() => void saveCurrentDocument()}
        title={error ?? undefined}
        aria-label={`Error al guardar: ${error ?? ''}. Reintentar`}
        className={`${base} text-danger cursor-pointer rounded-xl px-2 ${compact ? 'min-h-11' : 'min-h-10'}`}
      >
        <AlertCircle size={14} /> {compact ? 'Reintentar' : 'Error al guardar · Reintentar'}
      </button>
    );
  }

  const view = {
    dirty: { icon: error ? <AlertCircle size={14} /> : <CircleDot size={14} />, text: 'Sin guardar', color: 'text-accent-ink' },
    saving: { icon: <Loader2 size={14} className="animate-spin" />, text: 'Guardando…', color: 'text-muted' },
    saved: { icon: <Check size={14} />, text: 'Guardado', color: 'text-ink' },
  }[status];

  return (
    <span role="status" aria-label={error ? `${view.text}: ${error}` : view.text} title={error ?? view.text} className={`${base} ${view.color}`}>
      {view.icon} {view.text}
    </span>
  );
};

export default SaveStatusBadge;
