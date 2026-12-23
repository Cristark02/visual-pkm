import { useRef, type ReactNode } from 'react';
import { useUI } from '../../store/useUI';

/**
 * Hoja inferior de propiedades para móvil. Se abre y cierra deslizando (`transform`);
 * el paso de media a entera es directo, porque animar la altura recalcula todo el panel.
 */
export default function PropertiesSheet({ children }: { children: ReactNode }) {
  const sheet = useUI(s => s.sheet);
  const setSheet = useUI(s => s.setSheet);
  const startY = useRef<number | null>(null);
  const dragged = useRef(false);
  const open = sheet !== 'closed';

  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    startY.current = e.clientY;
    dragged.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (startY.current === null) return;
    const dy = e.clientY - startY.current;
    startY.current = null;
    // Los toques sin arrastre los atiende onClick, igual que el teclado
    dragged.current = Math.abs(dy) >= 8;
    if (dy > 60) setSheet(sheet === 'full' ? 'half' : 'closed');
    else if (dy < -60) setSheet('full');
  };
  const onClick = (e: React.MouseEvent) => {
    // detail 0 = teclado o lector de pantalla
    if (dragged.current && e.detail !== 0) return;
    setSheet(sheet === 'half' ? 'full' : 'half');
  };

  return (
    <>
      {sheet === 'full' && (
        <div className="fixed inset-0 z-[55] bg-scrim" onClick={() => setSheet('half')} />
      )}
      <div
        {...(open ? { 'data-bottom-ui': true } : {})}
        className="fixed inset-x-0 bottom-0 z-[60] bg-surface border-t border-soft rounded-t-3xl flex flex-col transition-transform duration-300 ease-out"
        style={{
          height: sheet === 'full' ? '92dvh' : '52dvh',
          transform: open ? 'translateY(0)' : 'translateY(105%)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        inert={!open}
      >
        <button
          type="button"
          aria-label={sheet === 'full' ? 'Reducir el panel' : 'Ampliar el panel'}
          aria-expanded={sheet === 'full'}
          className="focus-inset shrink-0 w-full flex items-center justify-center h-11 rounded-t-3xl touch-none select-none"
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => { startY.current = null; }}
          onClick={onClick}
        >
          <span className="w-12 h-1.5 bg-(--field-line) rounded-full" />
        </button>
        <div className="flex-1 min-h-0">{open ? children : null}</div>
      </div>
    </>
  );
}
