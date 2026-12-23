import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

interface ModalProps {
  onClose: () => void;
  /** Id del título visible; si no hay título, usar `label`. */
  labelledBy?: string;
  label?: string;
  /** Control que recibe el foco al abrir (por defecto, el primero). */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Posición y tamaño de la ventana. */
  align?: 'center' | 'top';
  className?: string;
  children: ReactNode;
}

/**
 * Marco común de los modales. Con <dialog> el navegador deja inerte el resto de la página,
 * mantiene el foco dentro y lo devuelve al cerrar. Se cierra con Escape o pulsando el velo.
 */
export default function Modal({ onClose, labelledBy, label, initialFocus, align = 'center', className = '', children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedScrim = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    initialFocus?.current?.focus();
    // Cerrarlo antes de que React lo retire es lo que devuelve el foco
    return () => dialog.close();
  }, [initialFocus]);

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-label={label}
      onCancel={e => { e.preventDefault(); onClose(); }}
      // El navegador puede cerrarlo sin pasar por `cancel`; si sigue abierto es un cierre ya superado
      onClose={() => { if (!ref.current?.open) onClose(); }}
      // Escape es solo de este modal: no llega a los atajos del mapa
      onKeyDown={e => { if (e.key === 'Escape') e.stopPropagation(); }}
      // Seleccionar texto arrastrando hasta el velo también acaba en un clic sobre él: no debe cerrar
      onPointerDown={e => { pressedScrim.current = e.target === e.currentTarget; }}
      onClick={e => { if (e.target === e.currentTarget && pressedScrim.current) onClose(); }}
      className={`fixed inset-0 w-full h-full max-w-none max-h-none overflow-y-auto bg-scrim backdrop:bg-transparent text-ink flex justify-center p-4 ${align === 'top' ? 'items-start sm:pt-24' : ''}`}
    >
      <div className={`pop-in w-full bg-surface rounded-2xl border border-soft ${align === 'center' ? 'm-auto' : ''} ${className}`}>
        {children}
      </div>
    </dialog>
  );
}
