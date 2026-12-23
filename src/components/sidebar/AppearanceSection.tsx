import { X } from 'lucide-react';
import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { NODE_ACCENT_COLORS } from '../editor/constants';
import { CARD, CARD_TITLE, FIELD, FIELD_LABEL } from '../../theme/classes';
import ColorSwatch from '../ColorSwatch';

interface AppearanceSectionProps {
  node: NodeModel;
  isIndividual: boolean;
}

export function AppearanceSection({ node, isIndividual }: AppearanceSectionProps) {
  const updateNodeData = useStore(s => s.updateNodeData);

  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>Apariencia</h3>

      <select
        aria-label="Forma"
        value={node.data.biographicalAttributes?.shape || (isIndividual ? 'circle' : 'square')}
        onChange={e =>
          updateNodeData(node.id, {
            biographicalAttributes: { ...node.data.biographicalAttributes, shape: e.target.value },
          })
        }
        className={FIELD}
      >
        <option value="circle">Forma: Círculo/Óvalo</option>
        <option value="square">Forma: Rectángulo/Cuadrado</option>
        <option value="star">Forma: Estrella</option>
        <option value="heart">Forma: Corazón</option>
        <option value="hexagon">Forma: Hexágono</option>
        <option value="diamond">Forma: Rombo</option>
        <option value="triangle">Forma: Triángulo</option>
        <option value="pentagon">Forma: Pentágono</option>
        <option value="octagon">Forma: Octágono</option>
        <option value="shield">Forma: Escudo</option>
      </select>

      {isIndividual && (
        <select
          aria-label="Género"
          value={node.data.biographicalAttributes?.gender || ''}
          onChange={e =>
            updateNodeData(node.id, {
              biographicalAttributes: { ...node.data.biographicalAttributes, gender: e.target.value },
            })
          }
          className={FIELD}
        >
          <option value="">Género: No especificado</option>
          <option value="Mujer">Mujer</option>
          <option value="Hombre">Hombre</option>
          <option value="No binario">No binario</option>
          <option value="Fluido">Fluido</option>
          <option value="Otro">Otro</option>
          <option value="Prefiero no decirlo">Prefiero no decirlo</option>
        </select>
      )}

      <div role="group" aria-label="Color de destaque" className="space-y-1.5">
        <span className={FIELD_LABEL}>Color de destaque</span>
        <div className="flex flex-wrap gap-1">
          {NODE_ACCENT_COLORS.map(color => (
            <ColorSwatch
              key={color}
              color={color}
              selected={node.data.color === color}
              onClick={() => updateNodeData(node.id, { color })}
            />
          ))}
          <button
            type="button"
            onClick={() => updateNodeData(node.id, { color: undefined })}
            aria-pressed={!node.data.color}
            title="Sin color"
            aria-label="Sin color"
            className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer active:translate-y-px"
          >
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-ink ${node.data.color ? 'border border-soft' : 'border-2 border-(--ink)'}`}>
              <X size={14} aria-hidden />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
