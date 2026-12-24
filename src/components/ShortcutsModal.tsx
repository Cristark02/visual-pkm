import { Fragment, useId, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useUI } from '../store/useUI';
import Modal from './Modal';

/** Cada atajo es una lista de alternativas, y cada alternativa, las teclas que se pulsan a la vez. */
const GROUPS: { title: string; items: { label: string; keys: string[][] }[] }[] = [
  {
    title: 'Mapa',
    items: [
      { label: 'Buscar', keys: [['Ctrl', 'K'], ['/']] },
      { label: 'Seleccionar todo', keys: [['Ctrl', 'A']] },
      { label: 'Deshacer', keys: [['Ctrl', 'Z']] },
      { label: 'Rehacer', keys: [['Ctrl', 'Y'], ['Ctrl', 'Mayús', 'Z']] },
    ],
  },
  {
    title: 'Selección',
    items: [
      { label: 'Editar en el panel', keys: [['Intro']] },
      { label: 'Eliminar', keys: [['Supr'], ['Retroceso']] },
      { label: 'Copiar', keys: [['Ctrl', 'C']] },
      { label: 'Pegar', keys: [['Ctrl', 'V']] },
      { label: 'Duplicar', keys: [['Ctrl', 'D']] },
    ],
  },
  {
    title: 'General',
    items: [
      { label: 'Cerrar o quitar la selección', keys: [['Esc']] },
      { label: 'Ver estos atajos', keys: [['?']] },
    ],
  },
];

/** Chuleta de atajos de teclado (tecla `?`). Las teclas las atiende useKeyboardShortcuts. */
export default function ShortcutsModal() {
  const open = useUI(s => s.shortcutsOpen);
  const setOpen = useUI(s => s.setShortcutsOpen);
  const id = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  if (!open) return null;
  const close = () => setOpen(false);

  return (
    <Modal onClose={close} labelledBy={`${id}-title`} initialFocus={closeRef} className="max-w-md p-5 space-y-4">
      <div className="modal-header -mx-5 -mt-5 pl-5 pr-3 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-accent flex items-center justify-center">
            <Keyboard size={18} aria-hidden />
          </span>
          <h2 id={`${id}-title`} className="font-extrabold text-xl leading-tight">Atajos de teclado</h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="Cerrar"
          className="w-11 h-11 flex items-center justify-center rounded-(--radius-pill) hover:bg-(--header-hover) active:translate-y-px cursor-pointer"
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      {GROUPS.map(({ title, items }) => (
        <section key={title}>
          <h3 className="text-xs font-bold text-muted mb-1">{title}</h3>
          <dl>
            {items.map(({ label, keys }) => (
              <div key={label} className="flex items-center justify-between gap-3 py-1.5 border-b border-soft last:border-b-0">
                <dt className="text-sm font-medium">{label}</dt>
                <dd className="flex flex-wrap items-center justify-end gap-1 text-xs text-muted">
                  {keys.map((combo, i) => (
                    <Fragment key={combo.join('+')}>
                      {i > 0 && <span className="px-0.5">o</span>}
                      {combo.map(key => <kbd key={key} className="key-cap rounded-md">{key}</kbd>)}
                    </Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <p className="text-xs text-muted">En Mac, usa ⌘ en lugar de Ctrl. Mientras escribes en un campo, los atajos del mapa no actúan.</p>
    </Modal>
  );
}
