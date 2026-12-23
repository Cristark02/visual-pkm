import { memo, useState, useRef, useEffect } from 'react';
import type { NodeProps } from 'reactflow';
import ResizeHandles from './ResizeHandles';
import { AlignLeft, AlignCenter, AlignRight, Trash2, PaintBucket, Square, RectangleHorizontal } from 'lucide-react';
import type { NodeData } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { useInteraction } from '../../store/useInteraction';
import { useUIMode } from '../../lib/useMedia';
import { TEXT_FONTS, TEXT_EFFECTS } from '../../lib/textFonts';
import TextBlock, { focusEnd } from '../TextBlock';
import { EDITOR_PALETTE, colorName } from '../editor/constants';
import ColorSwatch from '../ColorSwatch';
import { NodeBar, BarButton, BarColor, BarGroup, BarRange } from './NodeBar';

const ALIGNS = [
  { id: 'left', icon: AlignLeft, title: 'Alinear a la izquierda' },
  { id: 'center', icon: AlignCenter, title: 'Centrar' },
  { id: 'right', icon: AlignRight, title: 'Alinear a la derecha' },
] as const;

const QUICK_COLORS = EDITOR_PALETTE.slice(0, 7);

/** Tiempo de gracia para que el ratón viaje del texto a su barra sin que esta desaparezca. */
const HOVER_GRACE_MS = 450;

const TextAnnotationNode = ({ id, data, selected, xPos, yPos }: NodeProps<NodeData>) => {
  const updateNodeData = useStore(s => s.updateNodeData);
  const removeNode = useStore(s => s.removeNode);
  const [isEditing, setIsEditing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLElement | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const touchUI = useUIMode() !== 'desktop';
  const studioOpen = useUI(st => st.studioId === id);
  const preview = useInteraction(s => (s.active?.nodeId === id ? s.active.patch : null));

  const styleConfig = { ...(data.styleConfig || {}), ...(preview?.styleConfig || {}) };
  const text = data.description ?? '';
  const fontFamily = styleConfig.fontFamily || 'sans';
  const highlightStyle = styleConfig.highlightStyle || 'pill';
  const textColor = styleConfig.textColor || '#1e293b';
  const bgColor = styleConfig.bgColor || '#ffffff';
  const textAlign = styleConfig.textAlign || 'center';
  const fontSize = styleConfig.fontSize || 20;
  const showBackground = styleConfig.showBackground !== false && highlightStyle !== 'transparent';
  const roundShape = highlightStyle !== 'solid';

  const editing = isEditing;

  useEffect(() => {
    if (!editing) return;
    const t0 = setTimeout(() => focusEnd(textareaRef.current), 30);
    const t = setTimeout(() => { if (document.activeElement !== textareaRef.current) focusEnd(textareaRef.current); }, 280);
    return () => { clearTimeout(t0); clearTimeout(t); };
  }, [editing]);

  // El tamaño del texto lo decide su contenido; se guarda medido (para exportar y colocar sin solapes)
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      const cur = useStore.getState().nodes.find(n => n.id === id)?.data.visualDimensions;
      if (w > 0 && h > 0 && (!cur || Math.abs(cur.width - w) > 1 || Math.abs(cur.height - h) > 1)) {
        useStore.getState().updateNodeData(id, { visualDimensions: { width: w, height: h } }, { history: false, dirty: false });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [id]);

  useEffect(() => () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); }, []);

  const patch = (p: Partial<NonNullable<NodeData['styleConfig']>>) =>
    updateNodeData(id, { styleConfig: { ...styleConfig, ...p } });

  const onEnter = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setHovered(true);
  };
  const onLeave = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => setHovered(false), HOVER_GRACE_MS);
  };

  const showToolbar = !touchUI && (selected || hovered || isEditing);
  const isEmpty = text.trim() === '' && !editing;
  const rotation = preview?.rotation ?? data.rotation ?? 0;

  return (
    <div 
      className="relative group select-none"
      onDoubleClick={() => { if (!touchUI) setIsEditing(true); }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >

      {/* Barra de edición. Su contenedor (relleno inferior transparente) hace de "puente de seguridad"
          entre el texto y los botones: moverse hacia ella nunca sale del hover. */}
      {showToolbar && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 node-bar-bridge z-50 nodrag nopan">
          <NodeBar label="Formato del texto" className="flex flex-col items-center gap-1 w-max">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5">
                {TEXT_FONTS.map(f => (
                  <BarButton
                    key={f.id}
                    label={`Tipografía: ${f.name}`}
                    active={fontFamily === f.id}
                    onClick={() => patch({ fontFamily: f.id })}
                    className={f.className}
                    style={{ ...f.style, textTransform: 'none', letterSpacing: 'normal' }}
                  >
                    Aa
                  </BarButton>
                ))}
              </div>
              <BarGroup>
                {ALIGNS.map(({ id: align, icon: Icon, title }) => (
                  <BarButton key={align} label={title} active={textAlign === align} onClick={() => patch({ textAlign: align })}>
                    <Icon size={16} aria-hidden />
                  </BarButton>
                ))}
              </BarGroup>
              <BarGroup>
                <BarButton
                  label="Fondo del texto"
                  active={showBackground}
                  onClick={() => {
                    if (showBackground) patch({ showBackground: false });
                    else patch({ showBackground: true, highlightStyle: highlightStyle === 'transparent' ? 'pill' : highlightStyle });
                  }}
                >
                  <PaintBucket size={16} aria-hidden />
                </BarButton>
                {showBackground && (
                  <BarButton
                    label={roundShape ? 'Esquinas rectas' : 'Esquinas redondeadas'}
                    onClick={() => patch({ highlightStyle: roundShape ? 'solid' : 'pill' })}
                  >
                    {roundShape ? <RectangleHorizontal size={16} aria-hidden /> : <Square size={16} aria-hidden />}
                  </BarButton>
                )}
              </BarGroup>
            </div>

            <div className="flex items-center gap-1.5">
              <BarColor title="Color del texto" value={textColor} onChange={v => patch({ textColor: v })}>A</BarColor>
              {showBackground && (
                <BarColor title="Color de fondo" value={bgColor} onChange={v => patch({ bgColor: v })}>
                  <PaintBucket size={14} aria-hidden />
                </BarColor>
              )}
              {/* Atajos de color (fondo + texto contrastado) */}
              <BarGroup>
                {QUICK_COLORS.map(col => (
                  <ColorSwatch
                    key={col}
                    color={col}
                    title={`Aplicar fondo ${colorName(col)}`}
                    onClick={() => patch({ bgColor: col, textColor: col === '#ffffff' ? '#000000' : '#ffffff', showBackground: true, highlightStyle: highlightStyle === 'transparent' ? 'pill' : highlightStyle })}
                  />
                ))}
              </BarGroup>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Efectos y tamaño (mismos que en el editor táctil) */}
              <div className="flex items-center gap-0.5">
                {TEXT_EFFECTS.map(ef => (
                  <BarButton
                    key={ef.id}
                    label={`Efecto: ${ef.label}`}
                    active={(styleConfig.textEffect ?? (showBackground ? 'none' : 'shadow')) === ef.id}
                    onClick={() => patch({ textEffect: ef.id })}
                  >
                    {ef.label}
                  </BarButton>
                ))}
              </div>
              <BarGroup>
                <BarRange label="Tamaño" title="Tamaño del texto" min={10} max={160} step={1} value={Math.round(fontSize)} onChange={v => patch({ fontSize: v })} />
              </BarGroup>
              <BarButton label="Eliminar texto" danger onClick={() => removeNode(id)}>
                <Trash2 size={16} aria-hidden />
              </BarButton>
            </div>
          </NodeBar>
        </div>
      )}

      <div className="relative" style={{ transform: rotation ? `rotate(${rotation}deg)` : undefined, transformOrigin: 'center' }}>
      <ResizeHandles id={id} xPos={xPos} yPos={yPos} mode="font" fontSize={fontSize} rotation={rotation} rotatable visible={selected && !studioOpen && !isEditing} />
      <div className={`rounded-md ${selected && !studioOpen ? 'text-ring' : isEmpty && hovered ? 'outline-2 outline-dashed outline-offset-1 outline-(--accent-ink)' : ''}`}>
        <TextBlock
          ref={boxRef}
          text={text}
          sc={styleConfig}
          fontPx={fontSize}
          edit={editing ? {
            editRef: textareaRef,
            onChange: v => updateNodeData(id, { description: v }),
            onBlur: () => setIsEditing(false),
            onKeyDown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); setIsEditing(false); } },
            placeholder: 'Escribe aquí…',
          } : undefined}
        />
      </div>
      </div>
    </div>
  );
};

export default memo(TextAnnotationNode);
