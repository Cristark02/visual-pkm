import { useId, useRef, type CSSProperties } from 'react';
import { Check, Palette, X } from 'lucide-react';
import { useUI } from '../store/useUI';
import { PALETTES, STYLES, VARIANTS, hasVariants, type StyleId, type VariantId } from '../theme/theme';
import { useTheme } from '../theme/useTheme';
import Modal from './Modal';

/** Colores propios de cada miniatura: no usan los tokens, que son los de la estética activa. */
const PREVIEW: Record<StyleId, { bar: CSSProperties; tile: CSSProperties }> = {
  saas: {
    bar: { background: '#ffffff', borderBottom: '1px solid #cbd5e1' },
    tile: { background: '#2563eb', borderRadius: 6 },
  },
  dorfic: {
    bar: { background: 'radial-gradient(circle at 0 100%, #ffb45c 12px, transparent 13px 18px, #ffa03c 19px 26px, transparent 27px), #ff6b00', borderBottom: '3px solid #ffffff' },
    tile: { background: 'linear-gradient(#ffa850 45%, #ff6b00 46%)', border: '3px solid #ffffff', borderRadius: 12, boxShadow: '0 0 0 1.5px #c84a00, 0 4px 0 1.5px #c84a00' },
  },
  aero: {
    bar: { background: 'radial-gradient(78% 100% at 50% -48%, #ffffff, rgba(255, 255, 255, 0.6) 99%, transparent), linear-gradient(#a9e0f6, #74c8ec)', borderBottom: '1px solid #4d9fc2' },
    tile: { background: 'radial-gradient(82% 62% at 50% -16%, #ffffff, rgba(255, 255, 255, 0.4) 98%, transparent), radial-gradient(70% 40% at 50% 106%, #5cf0e4, transparent), #0a86bd', border: '3px solid #ffffff', borderRadius: 11, boxShadow: '0 0 0 1px #2f9cc9, 0 4px 7px 1px rgba(8, 72, 110, 0.45)' },
  },
  win95: {
    bar: { background: '#000080', borderBottom: '2px solid #c0c0c0' },
    tile: { background: '#c0c0c0', boxShadow: 'inset 1px 1px 0 #ffffff, inset -1px -1px 0 #000000' },
  },
};

const DORFIC = 'linear-gradient(#ffa646 40%, #ee6000 41%)';
const SKY = 'radial-gradient(circle at 30% 60%, #1b93c6 5px, transparent 6px), radial-gradient(circle at 72% 45%, #16a34a 5px, transparent 6px), #c4e8f8';

/** Miniatura de cada variante: barra de arriba, fondo y dock. `solid` son dos, según la estética. */
const VARIANT_PREVIEW: Partial<Record<`${StyleId}-${VariantId}`, { canvas: string; bar: string; dock: string }>> = {
  'dorfic-solid': { canvas: '#fff8ee', bar: DORFIC, dock: DORFIC },
  'dorfic-floating': {
    canvas: '#fff8ee',
    bar: `${DORFIC} left / 36% no-repeat, ${DORFIC} right / 36% no-repeat`,
    dock: `${DORFIC} left / 24% no-repeat, ${DORFIC} center / 24% no-repeat, ${DORFIC} right / 24% no-repeat`,
  },
  'aero-solid': { canvas: SKY, bar: 'linear-gradient(#ffffff, #a9def4)', dock: 'linear-gradient(#ffffff, #a9def4)' },
  'aero-glass': { canvas: SKY, bar: 'linear-gradient(rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0.25))', dock: 'linear-gradient(rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0.25))' },
  'win95-classic': { canvas: '#008080', bar: '#000080', dock: '#c0c0c0' },
  'win95-slate': { canvas: '#3d4b5c', bar: 'linear-gradient(90deg, #34597c 60%, #6b2737 60%)', dock: '#b4bcc5' },
};

const PALETTE_GROUPS = [
  { scheme: 'light', title: 'Claras' },
  { scheme: 'dark', title: 'Oscuras' },
] as const;

const OPTION =
  'relative flex border-2 border-soft has-checked:border-(--accent-ink) bg-(--panel) has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--ring-color) has-focus-visible:ring-2 has-focus-visible:ring-(--ring-line)';

/** Selector de estética y, debajo, de su variante o, con `saas`, de su paleta. El cambio se aplica al momento. */
export default function AppearanceModal() {
  const open = useUI(s => s.appearanceOpen);
  const setOpen = useUI(s => s.setAppearanceOpen);
  const { style, palette, variants, setTheme } = useTheme();
  const id = useId();
  const checkedRef = useRef<HTMLInputElement>(null);

  if (!open) return null;
  const close = () => setOpen(false);

  return (
    <Modal onClose={close} labelledBy={`${id}-title`} initialFocus={checkedRef} className="max-w-md p-5 space-y-4">
      <div className="modal-header -mx-5 -mt-5 pl-5 pr-3 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-accent flex items-center justify-center">
            <Palette size={18} aria-hidden />
          </span>
          <h2 id={`${id}-title`} className="font-extrabold text-xl leading-tight">Estética</h2>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar"
          className="w-11 h-11 flex items-center justify-center rounded-(--radius-pill) hover:bg-(--header-hover) active:translate-y-px cursor-pointer"
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      <p className="text-xs text-muted">Se guarda en este navegador; no cambia el mapa ni el PDF.</p>

      <div role="radiogroup" aria-labelledby={`${id}-title`} className="grid grid-cols-2 gap-3">
        {STYLES.map(s => (
          <label key={s.id} className={`${OPTION} flex-col rounded-2xl overflow-hidden ${s.available ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
            <input
              ref={s.id === style ? checkedRef : undefined}
              type="radio"
              name={`${id}-style`}
              checked={s.id === style}
              disabled={!s.available}
              onChange={() => setTheme({ style: s.id })}
              className="sr-only"
            />
            <span aria-hidden className={`block h-20 ${s.available ? '' : 'opacity-50'}`} style={{ background: s.canvas }}>
              <span className="block h-4" style={PREVIEW[s.id].bar} />
              <span className="block w-8 h-8 mx-auto mt-4" style={PREVIEW[s.id].tile} />
            </span>
            <span className="min-h-11 px-3 py-1.5 flex items-center justify-between gap-2 border-t border-soft">
              <span>
                <span className="block text-sm font-bold">{s.name}</span>
                {!s.available && <span className="block text-xs text-muted">Próximamente</span>}
              </span>
              {s.id === style && <Check size={18} className="text-accent-ink shrink-0" aria-hidden />}
            </span>
          </label>
        ))}
      </div>

      {hasVariants(style) && (
        <div>
          <h3 id={`${id}-variant`} className="text-sm font-bold mb-2">Variante</h3>
          <div role="radiogroup" aria-labelledby={`${id}-variant`} className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
            {VARIANTS[style].map(v => {
              const preview = VARIANT_PREVIEW[`${style}-${v.id}`];
              const checked = v.id === variants[style];
              return (
                <label key={v.id} className={`${OPTION} min-h-14 px-3 items-center gap-2.5 rounded-xl text-sm font-bold cursor-pointer`}>
                  <input
                    type="radio"
                    name={`${id}-variant`}
                    checked={checked}
                    onChange={() => setTheme({ variants: { ...variants, [style]: v.id } })}
                    className="sr-only"
                  />
                  <span aria-hidden className="flex flex-col justify-between w-14 h-9 p-1 shrink-0 rounded-md border border-(--field-line)" style={{ background: preview?.canvas }}>
                    <span className="block h-1.5 rounded-xs" style={{ background: preview?.bar }} />
                    <span className="block h-1.5 mx-1 rounded-xs" style={{ background: preview?.dock }} />
                  </span>
                  <span className="flex-1 min-w-0 leading-tight">{v.name}</span>
                  {checked && <Check size={16} className="text-accent-ink shrink-0" aria-hidden />}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {style === 'saas' && (
        <div>
          <h3 id={`${id}-palette`} className="text-sm font-bold mb-2">Paleta</h3>
          <div role="radiogroup" aria-labelledby={`${id}-palette`} className="space-y-3">
            {PALETTE_GROUPS.map(({ scheme, title }) => (
              <div key={scheme} role="group" aria-labelledby={`${id}-${scheme}`}>
                <h4 id={`${id}-${scheme}`} className="text-xs font-bold text-muted mb-1.5">{title}</h4>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
                  {PALETTES.filter(p => p.scheme === scheme).map(p => (
                    <label key={p.id} className={`${OPTION} min-h-11 px-3 items-center gap-2 rounded-xl text-sm font-bold cursor-pointer`}>
                      <input
                        type="radio"
                        name={`${id}-palette`}
                        checked={p.id === palette}
                        onChange={() => setTheme({ palette: p.id })}
                        className="sr-only"
                      />
                      <span aria-hidden className="flex w-9 h-5 shrink-0 rounded-md overflow-hidden border border-(--field-line)">
                        {[p.canvas, p.panel, p.accent].map((color, i) => <span key={i} className="flex-1" style={{ background: color }} />)}
                      </span>
                      <span className="flex-1 min-w-0 leading-tight">{p.name}</span>
                      {p.id === palette && <Check size={16} className="text-accent-ink shrink-0" aria-hidden />}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
