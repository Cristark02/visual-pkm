import { memo, useEffect, useState, useRef } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { resolveLocalMedia } from '../../lib/mediaResolver';
import { useStore } from '../../store/useStore';
import { readableInk } from '../../lib/contrast';
import type { NodeData } from '../../types/store';
import Silhouette from './Silhouette';

/** Vértices de las formas recortadas, en una caja de 100 x 100. */
const SHAPE_POINTS: Record<string, string> = {
  star: '50,0 65,35 100,40 75,65 85,100 50,80 15,100 25,65 0,40 35,35',
  heart: '50,100 10,60 0,30 15,0 50,25 85,0 100,30 90,60',
  hexagon: '25,0 75,0 100,50 75,100 25,100 0,50',
  diamond: '50,0 100,50 50,100 0,50',
  triangle: '50,0 100,100 0,100',
  pentagon: '50,0 100,38 81,100 19,100 0,38',
  octagon: '30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30',
  shield: '0,0 100,0 100,75 50,100 0,75',
};
const SHAPE_CLIPS = Object.fromEntries(
  Object.entries(SHAPE_POINTS).map(([shape, points]) => [
    shape,
    `polygon(${points.split(' ').map(pt => pt.split(',').map(v => `${v}%`).join(' ')).join(', ')})`,
  ])
);

const getInitials = (given?: string, family?: string) => {
  const g = given ? given.charAt(0) : '';
  const f = family ? family.charAt(0) : '';
  return (g + f).toUpperCase();
};

const stringToColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
};

const IndividualNode = ({ id, data, selected }: NodeProps<NodeData>) => {
  const updateNodeData = useStore(s => s.updateNodeData);
  const { identity, mediaReferences } = data;
  const computedShape = data.biographicalAttributes?.shape || 'circle';
  
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const path = mediaReferences?.primaryAvatarPath;
    if (path) {
      if (path.startsWith('data:') || path.startsWith('http') || path.startsWith('blob:')) {
        setAvatarUrl(path);
      } else {
        resolveLocalMedia(path).then(setAvatarUrl);
      }
    } else {
      setAvatarUrl(null);
    }
  }, [mediaReferences]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const alias = identity?.alias || '';
  const givenName = identity?.givenName || '';
  const familyName = identity?.familyName || '';
  const fullName = [givenName, familyName].filter(Boolean).join(' ');
  const bgColor = stringToColor(fullName || alias || 'X');

  const primaryName = alias || fullName || 'Desconocido';
  const secondaryName = alias ? fullName : null;

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditName(alias ? alias : givenName);
    setIsEditing(true);
  };

  const saveName = () => {
    if (alias) {
      updateNodeData(id, { identity: { ...identity, givenName, alias: editName } });
    } else {
      updateNodeData(id, { identity: { ...identity, givenName: editName, familyName } });
    }
    setIsEditing(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') saveName();
    if (e.key === 'Escape') setIsEditing(false);
  };

  const clipPath = SHAPE_CLIPS[computedShape];
  const borderRadius = computedShape === 'circle' ? '9999px' : computedShape === 'square' ? '1rem' : undefined;

  const nodeColor = data.color;
  const gapClass = (selected || nodeColor) ? 'm-[4px]' : 'm-[3px]';

  const gender = data.biographicalAttributes?.gender;
  const getGenderIcon = (g?: string) => {
    switch(g) {
      case 'Mujer': return '♀';
      case 'Hombre': return '♂';
      case 'No binario': return '⚧';
      case 'Fluido': return '〰';
      case 'Otro': return '✦';
      default: return null;
    }
  }
  const genderIcon = getGenderIcon(gender);

  return (
    <div
      className="piece flex flex-col items-center justify-center group cursor-pointer relative"
      style={{ '--piece': nodeColor } as React.CSSProperties}
      onDoubleClick={handleDoubleClick}
    >
      {/* Central handles - Larger for fat fingers on mobile */}
      <Handle 
        type="source" 
        position={Position.Top} 
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '36px', height: '36px', opacity: 0, zIndex: 30, cursor: 'crosshair' }} 
      />
      <Handle 
        type="target" 
        position={Position.Top} 
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '36px', height: '36px', opacity: 0, zIndex: 29 }} 
      />
      
      {/* Visual crosshair hint on hover in the center */}
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-scrim text-(--on-dark) flex items-center justify-center opacity-0 group-hover:opacity-100 connect-hint transition-opacity z-20 pointer-events-none">
        <span className="text-[12px] font-bold">+</span>
      </div>

      <div data-shape={computedShape} className={`person-node ${selected ? 'is-selected' : ''} w-20 h-20 relative z-10 transition-transform duration-150 active:translate-y-px ${selected ? 'scale-105' : 'hover:scale-105'}`}>
        {clipPath && <Silhouette points={SHAPE_POINTS[computedShape]} selected={selected} />}
        {/* Borde de color */}
        <div
          className={`person-frame absolute inset-0 ${clipPath ? '' : `node-tile ${selected ? 'is-selected' : ''}`}`}
          style={{ backgroundColor: nodeColor, clipPath, borderRadius }}
        />
        {/* Foto o iniciales */}
        <div
          className={`person-photo ${clipPath ? 'is-clipped' : ''} absolute inset-0 overflow-hidden ${gapClass}`}
          style={{
            backgroundColor: avatarUrl ? 'white' : bgColor,
            clipPath,
            borderRadius: borderRadius ? `calc(${borderRadius} - 4px)` : undefined
          }}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover pointer-events-none" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-xl font-bold select-none pointer-events-none" style={{ color: readableInk(bgColor) }}>{getInitials(givenName, familyName)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Etiqueta: texto siempre oscuro; el color elegido va en el borde */}
      <div
        className="node-label absolute top-full mt-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-xl z-30 flex flex-col items-center text-ink"
        style={{ borderColor: nodeColor }}
      >
        <div className="flex items-center gap-1">
          {isEditing ? (
            <input
              ref={inputRef}
              value={editName}
              onChange={e => setEditName(e.target.value)}
              onBlur={saveName}
              onKeyDown={onKeyDown}
              aria-label={alias ? 'Alias' : 'Nombre'}
              className="nodrag bg-transparent rounded w-20 text-center text-xs font-bold"
            />
          ) : (
            <span className="font-bold text-xs">{primaryName}</span>
          )}
          {genderIcon && !isEditing && <span role="img" aria-label={gender} className="text-muted text-[10px] ml-0.5">{genderIcon}</span>}
        </div>

        {secondaryName && !isEditing && (
          <span className="text-[10px] leading-tight font-semibold text-muted">{secondaryName}</span>
        )}
      </div>
    </div>
  );
};

export default memo(IndividualNode);
