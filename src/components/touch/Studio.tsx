import { memo, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useReactFlow } from 'reactflow';
import { Trash2, ImagePlus } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { entityRect } from '../../lib/viewport';
import { cameraDuration } from '../../lib/motion';
import TextStudio from './TextStudio';
import type { ArrowStyle, NodeData } from '../../types/store';
import { EDITOR_PALETTE, IMAGE_SHAPES_LIST, ARROW_DASHES, ARROW_HEAD_SHAPES, ARROW_HEADS, colorName } from '../editor/constants';
import { compressImageFile } from '../../lib/imageCompression';

/**
 * Editor táctil a pantalla completa para fotos y flechas (los textos usan TextStudio):
 *  1. Se oscurece solo el fondo; el elemento que editas sigue a la vista, centrado sobre las opciones.
 *  2. Las opciones van encima del teclado y una barra lateral ajusta el tamaño.
 *  3. "Listo" lo cierra; después se coloca/rota/mueve con los gestos normales y,
 *     al tocar el elemento, se vuelve a abrir este editor.
 */

/** Altura que ocupa el teclado cuando solo reduce el viewport visual (iOS). En Android el layout ya se reduce. */
function useKeyboardOffset() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => setOffset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    f();
    vv.addEventListener('resize', f);
    vv.addEventListener('scroll', f);
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }, []);
  return offset;
}

type ArrowTab = 'color' | 'puntas' | 'medidas';
const SliderRow = ({ label, min, max, step, value, onChange }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) => (
  <div className="flex items-center gap-3 px-1 min-h-[44px]">
    <span className="text-xs font-bold text-white w-14">{label}</span>
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={e => onChange(Number(e.target.value))}
      className="flex-1" style={{ accentColor: '#ffffff', height: 36 }} aria-label={label}
    />
  </div>
);

/** Panel de la flecha en pestañas: solo se ve un grupo de opciones a la vez. */
const ArrowTabs = ({ ast, patchArrow }: { ast: ArrowStyle; patchArrow: (p: Partial<ArrowStyle>) => void }) => {
  const [tab, setTab] = useState<ArrowTab>('color');
  const tabs: [ArrowTab, string][] = [['color', 'Color'], ['puntas', 'Puntas'], ['medidas', 'Medidas']];
  return (
    <>
      <div className="flex gap-1 p-1 rounded-(--radius-pill) bg-white/10 self-start" role="group" aria-label="Opciones de la flecha">
        {tabs.map(([id, label]) => (
          <button
            key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={`min-h-[44px] px-4 rounded-(--radius-pill) text-sm font-bold select-none ${tab === id ? 'bg-white text-(--studio-bg)' : 'text-white'}`}
          >{label}</button>
        ))}
      </div>
      {tab === 'color' && (
        <>
          <Row><Swatches value={ast.color || '#475569'} onPick={c => patchArrow({ color: c })} /></Row>
          <Row>{ARROW_DASHES.map(d => <Chip key={d.id} active={(ast.dash || 'solid') === d.id} onClick={() => patchArrow({ dash: d.id })}>{d.label}</Chip>)}</Row>
        </>
      )}
      {tab === 'puntas' && (
        <>
          <Row>{ARROW_HEADS.map(h => <Chip key={h.id} active={(ast.head || 'end') === h.id} onClick={() => patchArrow({ head: h.id })}>{h.label}</Chip>)}</Row>
          <Row>
            {ARROW_HEAD_SHAPES.map(h => <Chip key={h.id} active={(ast.headShape || 'triangle') === h.id} onClick={() => patchArrow({ headShape: h.id })} label={`Cabeza ${h.name}`} className="min-w-[44px]">{h.label}</Chip>)}
          </Row>
          <Row>
            {([['shadow', 'Sombra'], ['outline', 'Contorno'], ['depth', '3D']] as const).map(([k, l]) => (
              <Chip key={k} active={!!ast[k]} onClick={() => patchArrow({ [k]: !ast[k] })}>{l}</Chip>
            ))}
          </Row>
        </>
      )}
      {tab === 'medidas' && (
        <>
          <SliderRow label="Cabeza" min={1} max={40} step={1} value={ast.headThickness ?? ast.thickness ?? 4} onChange={v => patchArrow({ headThickness: v, thickness: ast.thickness ?? 4 })} />
          <SliderRow label="Curva" min={-300} max={300} step={1} value={ast.bend ?? 0} onChange={v => patchArrow({ bend: v })} />
          <SliderRow label="Largo" min={30} max={800} step={5} value={ast.length ?? 160} onChange={v => patchArrow({ length: v })} />
        </>
      )}
    </>
  );
};

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1" style={{ touchAction: 'pan-x' }}>{children}</div>
);

const Chip = ({ active, onClick, children, label, className = '' }: { active?: boolean; onClick: () => void; children: ReactNode; label?: string; className?: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={active}
    className={`shrink-0 min-h-[44px] px-3.5 rounded-(--radius-pill) text-sm font-bold whitespace-nowrap select-none active:translate-y-px ${active ? 'bg-white text-(--studio-bg)' : 'bg-white/15 text-white'} ${className}`}
  >
    {children}
  </button>
);

const Swatches = ({ value, onPick }: { value?: string; onPick: (c: string) => void }) => (
  <>
    {EDITOR_PALETTE.map(c => (
      <button
        key={c}
        type="button"
        aria-label={`Color ${colorName(c)}`}
        aria-pressed={value?.toLowerCase() === c}
        onClick={() => onPick(c)}
        className={`shrink-0 w-11 h-11 rounded-full active:translate-y-px ${value?.toLowerCase() === c ? 'border-4 border-white ring-2 ring-inset ring-(--studio-bg)' : 'border-2 border-white/40'}`}
        style={{ backgroundColor: c }}
      />
    ))}
    <label className="shrink-0 w-11 h-11 rounded-full border-2 border-white/40 overflow-hidden relative" style={{ background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }}>
      <input type="color" value={value || '#000000'} onChange={e => onPick(e.target.value)} className="absolute inset-0 opacity-0 w-full h-full" aria-label="Color personalizado" />
    </label>
  </>
);

const Studio = () => {
  const flow = useReactFlow();
  const studioId = useUI(s => s.studioId);
  const closeStudio = useUI(s => s.closeStudio);
  const showToast = useUI(s => s.showToast);
  const node = useStore(s => s.nodes.find(n => n.id === studioId));
  const updateNodeData = useStore(s => s.updateNodeData);
  const kb = useKeyboardOffset();
  const panelRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Oscurece el fondo mientras el editor está abierto
  useEffect(() => {
    if (!studioId) return;
    document.documentElement.classList.add('studio-open');
    return () => document.documentElement.classList.remove('studio-open');
  }, [studioId]);

  // Centra el elemento en el hueco visible entre la cabecera y el panel de opciones
  const exists = !!node;
  useEffect(() => {
    if (!studioId || !exists) return;
    const t = setTimeout(() => {
      const st = useStore.getState();
      const r = entityRect(studioId, 'node', st.nodes, st.edges);
      const pane = document.querySelector('.react-flow')?.getBoundingClientRect();
      const panel = panelRef.current?.getBoundingClientRect();
      if (!r || !pane || !panel) return;
      const top = pane.top + 56;
      const bottom = panel.top - 12;
      if (bottom - top < 60) return;
      const vp = flow.getViewport();
      const z = vp.zoom || 1;
      flow.setViewport({
        x: (pane.left + pane.right) / 2 - pane.left - (r.x + r.w / 2) * z,
        y: (top + bottom) / 2 - pane.top - (r.y + r.h / 2) * z,
        zoom: z,
      }, { duration: cameraDuration(280) });
    }, 320);
    return () => clearTimeout(t);
  }, [studioId, exists, kb, flow]);

  if (!studioId || !node) return null;
  if (node.type === 'textAnnotation') return <TextStudio key={node.id} id={node.id} />;
  const id = node.id;
  const data = node.data as NodeData;
  const type: string = node.type;

  const patchData = (p: Partial<NodeData>) => updateNodeData(id, p);
  const ast: ArrowStyle = data.arrowStyle || {};
  const patchArrow = (p: Partial<ArrowStyle>) => {
    const next = { ...ast, ...p };
    updateNodeData(id, { arrowStyle: next, visualDimensions: { width: Math.round(next.length ?? 160), height: 24 } });
  };
  const ist = data.imageStyle || {};
  const imageUrl = data.mediaReferences?.primaryAvatarPath;
  const dims = { w: data.visualDimensions?.width ?? 200, h: data.visualDimensions?.height ?? 200 };

  const finish = () => {
    closeStudio();
  };
  const remove = () => {
    useStore.getState().removeNode(id);
    closeStudio();
    showToast('Eliminado', true);
  };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      patchData({ mediaReferences: { primaryAvatarPath: dataUrl }, imageStyle: { ...ist, zoom: 1, offsetX: 0, offsetY: 0 } });
    } catch (err: any) {
      showToast(err?.message || 'Error cargando imagen', false);
    }
  };

  // ---- Barra lateral de tamaño ----
  let side: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void } | null = null;
  if (type === 'imageAnnotation' && imageUrl) {
    side = {
      label: 'Tam.', value: Math.round(dims.w), min: 60, max: 700, step: 5,
      onChange: v => patchData({ visualDimensions: { width: v, height: Math.round(v * (dims.h / (dims.w || 1))) } }),
    };
  } else if (type === 'arrowAnnotation') {
    side = { label: 'Cola', value: ast.thickness ?? 4, min: 1, max: 40, step: 1, onChange: v => patchArrow({ thickness: v, headThickness: ast.headThickness ?? (ast.thickness ?? 4) }) };
  }

  const title = type === 'imageAnnotation' ? 'Foto' : 'Flecha';

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none" data-studio>
      {/* Barra superior */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 pointer-events-auto bg-(--studio-bg)" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))', paddingBottom: 6 }}>
        <button type="button" onClick={remove} aria-label="Eliminar" className="min-w-[44px] min-h-[44px] flex items-center justify-start text-white active:translate-y-px">
          <Trash2 size={22} />
        </button>
        <span className="text-white font-semibold text-sm tracking-wide">{title}</span>
        <button type="button" onClick={finish} className="min-h-[44px] px-2 text-[17px] font-bold text-white active:translate-y-px">Listo</button>
      </div>

      {/* Barra lateral de tamaño */}
      {side && (
        <input
          type="range" min={side.min} max={side.max} step={side.step} value={side.value}
          onChange={e => side!.onChange(Number(e.target.value))}
          aria-label={side.label === 'Cola' ? 'Grosor de la cola' : 'Tamaño'} className="ig-range pointer-events-auto" data-studio-side
          style={{ position: 'absolute', left: 6, top: 96, height: 'min(32vh, 260px)', zIndex: 5 }}
        />
      )}

      {/* Opciones, encima del teclado */}
      <div
        ref={panelRef}
        data-bottom-ui
        className="absolute left-0 right-0 pointer-events-auto bg-(--studio-bg) text-white rounded-t-3xl px-3 pt-3 flex flex-col gap-2"
        style={{ bottom: kb, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >

        {type === 'imageAnnotation' && (
          <>
            <input type="file" ref={fileRef} accept="image/*" className="hidden" onChange={onFile} />
            <Row>
              <Chip onClick={() => fileRef.current?.click()}><span className="flex items-center gap-1.5"><ImagePlus size={17} /> {imageUrl ? 'Cambiar foto' : 'Elegir foto'}</span></Chip>
              {IMAGE_SHAPES_LIST.map(s => (
                <Chip key={s.id} active={(ist.shape || 'rounded') === s.id} onClick={() => patchData({ imageStyle: { ...ist, shape: s.id } })}>{s.label}</Chip>
              ))}
            </Row>
            {imageUrl && (
              <div className="flex flex-col gap-0 px-1">
                <span className="text-xs text-white/80">Arrastra la foto para elegir el encuadre</span>
              <div className="flex items-center gap-3 min-h-[44px]">
                <span className="text-xs font-bold text-white w-14">Zoom</span>
                <input
                  type="range" min={1} max={4} step={0.05} value={ist.zoom ?? 1}
                  onChange={e => {
                    const z = Number(e.target.value);
                    const m = ((z - 1) * 100) / 2;
                    patchData({ imageStyle: { ...ist, zoom: z, offsetX: Math.max(-m, Math.min(m, ist.offsetX ?? 0)), offsetY: Math.max(-m, Math.min(m, ist.offsetY ?? 0)) } });
                  }}
                  className="flex-1" style={{ accentColor: '#ffffff', height: 36 }} aria-label="Zoom de la foto"
                />
              </div>
              </div>
            )}
          </>
        )}

        {type === 'arrowAnnotation' && <ArrowTabs ast={ast} patchArrow={patchArrow} />}
      </div>
    </div>
  );
};

export default memo(Studio);
