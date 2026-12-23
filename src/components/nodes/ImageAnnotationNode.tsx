import { memo, useEffect, useRef, useState } from 'react';
import type { NodeProps } from 'reactflow';
import ResizeHandles from './ResizeHandles';
import { useUI } from '../../store/useUI';
import { Image, Upload, Trash2, Crop, Check, Shapes } from 'lucide-react';
import type { NodeData, ImageShape, ImageStyle } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useInteraction } from '../../store/useInteraction';
import { useUIMode } from '../../lib/useMedia';
import { STAR_CLIP, STAR_POINTS, HEART_PATH } from '../../lib/imageShapes';
import { compressImageFile } from '../../lib/imageCompression';
import { IMAGE_SHAPES_LIST } from '../editor/constants';
import { NodeBar, BarButton, BarRange } from './NodeBar';
import Silhouette from './Silhouette';

const STAR_SILHOUETTE = STAR_POINTS.map(pt => pt.join(',')).join(' ');

/** Orden del ciclo al hacer clic sobre una imagen ya seleccionada. */
const IMAGE_SHAPES: ImageShape[] = IMAGE_SHAPES_LIST.map(s => s.id);
const SHAPE_LABEL: Record<ImageShape, string> = {
  square: 'Cuadrado',
  rounded: 'Cuadrado redondeado',
  circle: 'Círculo',
  star: 'Estrella',
  heart: 'Corazón',
};

const shapeBoxStyle = (shape: ImageShape, clipId: string): React.CSSProperties => {
  switch (shape) {
    case 'square': return { borderRadius: 0 };
    case 'rounded': return { borderRadius: '18%' };
    case 'circle': return { borderRadius: '50%' };
    case 'star': return { clipPath: STAR_CLIP };
    case 'heart': return { clipPath: `url(#${clipId})` };
  }
};

/** Arrastre de encuadre en curso: inicio (x, y), puntero actual (cx, cy) y encuadre inicial (ox, oy). */
interface PanGesture {
  pointerId: number;
  x: number; y: number;
  cx: number; cy: number;
  ox: number; oy: number;
  raf: number;
  last: { offsetX: number; offsetY: number } | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const ImageAnnotationNode = ({ id, data, selected, xPos, yPos }: NodeProps<NodeData>) => {
  const updateNodeData = useStore(s => s.updateNodeData);
  const removeNode = useStore(s => s.removeNode);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropMode, setCropMode] = useState(false);
  // Con el editor táctil abierto, arrastrar la foto la encuadra directamente
  const studioOpen = useUI(st => st.studioId === id);
  const preview = useInteraction(s => (s.active?.nodeId === id ? s.active.patch : null));
  const crop = cropMode || studioOpen;
  const panRef = useRef<PanGesture | null>(null);

  const imageUrl = data.mediaReferences?.primaryAvatarPath;
  const w = preview?.visualDimensions?.width ?? data.visualDimensions?.width ?? 200;
  const h = preview?.visualDimensions?.height ?? data.visualDimensions?.height ?? 200;

  const style: ImageStyle = { ...data.imageStyle, ...preview?.imageStyle };
  const shape: ImageShape = style.shape || 'rounded';
  const zoom = style.zoom ?? 1;
  const offsetX = style.offsetX ?? 0;
  const offsetY = style.offsetY ?? 0;
  const rotation = preview?.rotation ?? data.rotation ?? 0;
  const clipId = `heart-clip-${id}`;
  const clipped = shape === 'star' || shape === 'heart';
  const keepAspect = shape === 'circle' || shape === 'star' || shape === 'heart';

  const touchUI = useUIMode() !== 'desktop';
  const patchStyle = (patch: Partial<ImageStyle>) =>
    updateNodeData(id, { imageStyle: { ...style, ...patch } });

  const cycleShape = () => {
    const next = IMAGE_SHAPES[(IMAGE_SHAPES.indexOf(shape) + 1) % IMAGE_SHAPES.length];
    patchStyle({ shape: next });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      updateNodeData(id, {
        mediaReferences: { primaryAvatarPath: dataUrl },
        imageStyle: { ...style, zoom: 1, offsetX: 0, offsetY: 0 }
      });
    } catch (err: any) {
      useUI.getState().showToast(err?.message || 'Error al cargar la imagen', false);
    }
  };

  // --- Recorte no destructivo: arrastrar para encuadrar, deslizador para zoom ---
  const maxOffset = (z: number) => ((z - 1) * 100) / 2;

  // La previsualización va en `useInteraction` (una por fotograma) y el documento se escribe al soltar.
  const applyPan = () => {
    const p = panRef.current;
    if (!p) return;
    p.raf = 0;
    const m = maxOffset(zoom);
    const nx = clamp(p.ox + ((p.cx - p.x) / w) * 100, -m, m);
    const ny = clamp(p.oy + ((p.cy - p.y) / h) * 100, -m, m);
    p.last = { offsetX: Math.round(nx * 10) / 10, offsetY: Math.round(ny * 10) / 10 };
    useInteraction.getState().previewInteraction(id, { imageStyle: p.last });
  };

  const onPanDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!crop) return;
    e.stopPropagation();
    if (panRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, ox: offsetX, oy: offsetY, raf: 0, last: null };
    useInteraction.getState().beginInteraction(id);
  };
  const onPanMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = panRef.current;
    if (!p || !crop || e.pointerId !== p.pointerId) return;
    p.cx = e.clientX;
    p.cy = e.clientY;
    // `applyPanRef`: el fotograma usa siempre el zoom y el tamaño del último render
    if (!p.raf) p.raf = requestAnimationFrame(() => applyPanRef.current());
  };
  const onPanUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = panRef.current;
    if (!p || e.pointerId !== p.pointerId) return;
    if (p.raf) {
      cancelAnimationFrame(p.raf);
      applyPan();
    }
    panRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    useInteraction.getState().commitOrClear();
    const { last } = p;
    if (!last || (last.offsetX === p.ox && last.offsetY === p.oy)) return;
    const store = useStore.getState();
    const current = store.nodes.find(n => n.id === id)?.data.imageStyle;
    store.pushSnapshot();
    store.updateNodeData(id, { imageStyle: { ...current, ...last } }, { history: false });
  };

  const applyPanRef = useRef(applyPan);
  useEffect(() => { applyPanRef.current = applyPan; });
  // Si la imagen desaparece a mitad del arrastre, no queda una previsualización huérfana
  useEffect(() => () => {
    if (!panRef.current) return;
    cancelAnimationFrame(panRef.current.raf);
    panRef.current = null;
    useInteraction.getState().cancelInteraction();
  }, []);

  const changeZoom = (z: number) => {
    const m = maxOffset(z);
    patchStyle({ zoom: z, offsetX: clamp(offsetX, -m, m), offsetY: clamp(offsetY, -m, m) });
  };

  return (
    <div className="relative group select-none">
    {imageUrl && selected && !touchUI && (
      <NodeBar label="Edición de la imagen" className="node-bar-gap absolute bottom-full left-1/2 -translate-x-1/2 w-max flex items-center gap-1 z-50">
        <BarButton label={`Cambiar forma (actual: ${SHAPE_LABEL[shape]}). También con un clic sobre la imagen`} onClick={cycleShape}>
          <Shapes size={16} aria-hidden /> {SHAPE_LABEL[shape]}
        </BarButton>
        <BarButton label="Recortar o encuadrar" active={cropMode} onClick={() => setCropMode(v => !v)}>
          {cropMode ? <Check size={16} aria-hidden /> : <Crop size={16} aria-hidden />} {cropMode ? 'Listo' : 'Recortar'}
        </BarButton>
        {cropMode && <BarRange label="Zoom" title="Zoom del recorte" min={1} max={3} step={0.05} value={zoom} onChange={changeZoom} />}
        <BarRange
          label="Tamaño" title="Tamaño de la foto" min={60} max={700} step={5} value={Math.round(w)}
          onChange={nw => updateNodeData(id, { visualDimensions: { width: nw, height: Math.round(nw * (h / (w || 1))) } })}
        />
        <BarButton label="Cambiar imagen" onClick={() => fileInputRef.current?.click()}>
          <Upload size={16} aria-hidden />
        </BarButton>
        <BarButton label="Eliminar imagen" danger onClick={() => removeNode(id)}>
          <Trash2 size={16} aria-hidden />
        </BarButton>
      </NodeBar>
    )}
      <div className="relative" style={{ transform: rotation ? `rotate(${rotation}deg)` : undefined, transformOrigin: 'center' }}>
      <ResizeHandles id={id} xPos={xPos} yPos={yPos} mode={keepAspect ? 'uniform' : 'free'} rotation={rotation} rotatable visible={selected && !crop} minW={60} minH={60} />

      <input 
        type="file" 
        ref={fileInputRef} 
        accept="image/*" 
        className="hidden" 
        onChange={handleImageUpload} 
      />

      {/* Defs del corazón (clipPath en unidades de caja) */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={HEART_PATH} />
          </clipPath>
        </defs>
      </svg>

      {imageUrl ? (
        <>
          {/* El relieve va en el contenedor: el recorte del hijo taparía un box-shadow */}
          <div
            className={`relative ${clipped ? '' : `node-tile ${selected && !studioOpen ? 'is-selected' : ''}`}`}
            style={{ width: `${w}px`, height: `${h}px`, ...(clipped ? {} : shapeBoxStyle(shape, clipId)) }}
          >
            {clipped && (
              <Silhouette
                points={shape === 'star' ? STAR_SILHOUETTE : undefined}
                path={shape === 'heart' ? HEART_PATH : undefined}
                selected={selected && !studioOpen}
              />
            )}
            <div
              className={`relative w-full h-full overflow-hidden bg-white ${crop ? 'nodrag nopan touch-none' : ''}`}
              style={shapeBoxStyle(shape, clipId)}
              onClick={() => { if (selected && !crop && !touchUI) cycleShape(); }}
              onPointerDown={onPanDown}
              onPointerMove={onPanMove}
              onPointerUp={onPanUp}
              onPointerCancel={onPanUp}
            >
              <img 
                src={imageUrl} 
                alt="Sticker" 
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
                style={{ transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom})` }}
              />
            </div>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-2xl border-2 border-dashed border-(--field-line) bg-(--paper) hover:bg-orange-50 flex flex-col items-center justify-center p-4 text-center cursor-pointer active:translate-y-px"
          style={{ width: `${w}px`, height: `${h}px` }}
        >
          <Image size={32} className="text-accent-ink mb-2" aria-hidden />
          <span className="text-xs font-bold text-ink">Subir imagen o sticker</span>
          <span className="text-[11px] text-muted mt-0.5">Pulsa para elegir un archivo</span>
        </button>
      )}
      </div>
    </div>
  );
};

export default memo(ImageAnnotationNode);
