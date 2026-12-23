import { memo, useState, useRef, useMemo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import ResizeHandles from './ResizeHandles';
import { Link2, Unlink } from 'lucide-react';
import type { NodeData } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useInteraction } from '../../store/useInteraction';

const ClusterNode = ({ id, data, selected, xPos, yPos }: NodeProps<NodeData>) => {
  const [isHovered, setIsHovered] = useState(false);
  const hoverTimeout = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    hoverTimeout.current = setTimeout(() => {
      setIsHovered(false);
    }, 400); // Permissive hover buffer
  };

  const updateNodeData = useStore(state => state.updateNodeData);
  const preview = useInteraction(state => (state.active?.nodeId === id ? state.active.patch : null));
  const shape = data.biographicalAttributes?.shape || 'square';
  
  const svgPaths: Record<string, string> = {
    circle: '<ellipse cx="50" cy="50" rx="48" ry="48" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    square: '<rect x="2" y="2" width="96" height="96" rx="8" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    star: '<polygon points="50,2 65,35 98,40 75,65 85,98 50,80 15,98 25,65 2,40 35,35" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    heart: '<polygon points="50,98 10,60 2,30 15,2 50,25 85,2 98,30 90,60" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    hexagon: '<polygon points="25,2 75,2 98,50 75,98 25,98 2,50" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    diamond: '<polygon points="50,2 98,50 50,98 2,50" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    triangle: '<polygon points="50,2 98,98 2,98" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    pentagon: '<polygon points="50,2 98,38 81,98 19,98 2,38" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    octagon: '<polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" vector-effect="non-scaling-stroke" style="pointer-events: all;" />',
    shield: '<polygon points="2,2 98,2 98,75 50,98 2,75" vector-effect="non-scaling-stroke" style="pointer-events: all;" />'
  };

  const svgInner = svgPaths[shape] || svgPaths.square;
  // Objeto estable: si cambia su identidad React reescribe el innerHTML en cada render, lo que
  // recrea la forma entre mousedown y mouseup y hace que el navegador pierda el evento `click`.
  const innerHtml = useMemo(() => ({ __html: svgInner }), [svgInner]);
  const ringHtml = useMemo(() => ({ __html: svgInner + svgInner }), [svgInner]);

  // Al redimensionar, el contenedor de React Flow no cambia hasta soltar: el grupo se dibuja
  // desplazado y con su nuevo tamaño respecto a él.
  const size = preview?.visualDimensions;
  const pos = preview?.visualPosition;
  const previewStyle: React.CSSProperties | undefined = preview
    ? {
        ...(size ? { width: size.width, height: size.height } : {}),
        ...(pos ? { transform: `translate(${pos.x - xPos}px, ${pos.y - yPos}px)` } : {}),
      }
    : undefined;

  return (
    <div 
      className="w-full h-full relative group pointer-events-none"
      style={previewStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Botón de Enlace (Lock/Link) */}
      <button
        type="button"
        aria-pressed={!!data.isChainLinked}
        aria-label="Arrastre en cadena"
        onClick={(e) => { 
          e.stopPropagation(); 
          updateNodeData(id, { isChainLinked: !data.isChainLinked }); 
        }}
        className={`absolute top-2 right-2 z-50 p-2.5 rounded-(--radius-pill) transition-opacity nodrag nopan cursor-pointer border pointer-events-auto active:translate-y-px ${
          data.isChainLinked
            ? 'bg-(--selected) text-accent-ink border-(--accent-ink)'
            : 'bg-(--panel) text-muted border-(--field-line) hover:bg-(--hover)'
        } ${selected || isHovered ? 'opacity-100' : 'opacity-75'}`}
        title={data.isChainLinked ? "Arrastre en cadena ACTIVADO (solapamientos se mueven juntos)" : "Arrastre en cadena DESACTIVADO"}
      >
        {data.isChainLinked ? <Link2 size={24} /> : <Unlink size={24} />}
      </button>

      <ResizeHandles id={id} xPos={xPos} yPos={yPos} mode="free" visible={selected || isHovered} minW={150} minH={150} selfPreview />
      
      <div className="w-full h-full relative z-0 pointer-events-none">
        {/* Banda del contorno o aro de selección. Va antes y sin <g>: el PDF lee el primer `svg g` del nodo */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full overflow-visible ${selected ? 'cluster-ring' : 'cluster-relief'}`}
          dangerouslySetInnerHTML={selected ? ringHtml : innerHtml}
        />
        <svg 
          viewBox="0 0 100 100" 
          preserveAspectRatio="none" 
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <g 
            // Los colores de los atributos son los del PDF; en pantalla, sin color propio, manda .is-plain
            className={`group-shape ${data.color ? '' : 'is-plain'} ${selected ? 'is-selected' : ''}`}
            dangerouslySetInnerHTML={innerHtml} 
            fill={data.color ? `${data.color}${selected ? '40' : '20'}` : (selected ? 'rgba(254, 215, 170, 0.36)' : 'rgba(255, 237, 213, 0.28)')}
            stroke={data.color || (selected ? '#f97316' : '#fdba74')}
            strokeWidth={selected ? 4 : 2.5}
            strokeDasharray={data.isChainLinked ? "none" : "8 8"}
          />
        </svg>

        <Handle type="target" position={Position.Top} className="opacity-0" />
        
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none z-20">
          <h3
            className="group-title text-xl font-black uppercase tracking-widest select-none px-3 py-1"
            style={{ borderColor: data.color }}
          >
            {data.semanticLabel || 'Grupo'}
          </h3>
          {data.description && (
            <p className="text-sm font-bold mt-2 max-w-[80%] line-clamp-2 select-none text-ink">
              {data.description}
            </p>
          )}
        </div>
        
        <Handle type="source" position={Position.Bottom} className="opacity-0" />
      </div>
    </div>
  );
};

export default memo(ClusterNode);
