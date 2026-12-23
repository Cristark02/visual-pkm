import { useId, useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { IdentityData, NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { compressImageFile } from '../../lib/imageCompression';
import { CARD, CARD_TITLE, FIELD, FIELD_LABEL } from '../../theme/classes';

export function calculateAge(birthDateString?: string): number | null {
  if (!birthDateString) return null;
  const parts = birthDateString.split('-');
  if (parts.length < 3) return null;
  const birthDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

interface PersonPropertiesProps {
  node: NodeModel;
}

export function PersonProperties({ node }: PersonPropertiesProps) {
  const updateNodeData = useStore(s => s.updateNodeData);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const birthDateId = useId();

  const avatarPath = node.data.mediaReferences?.primaryAvatarPath;
  const birthDate = node.data.identity?.birthDate || '';
  const calculatedAge = calculateAge(birthDate);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      updateNodeData(node.id, {
        mediaReferences: {
          ...node.data.mediaReferences,
          primaryAvatarPath: dataUrl,
        },
      });
    } catch (err: any) {
      useUI.getState().showToast(err?.message || 'Error al cargar la fotografía', false);
    }
  };

  const handleRemoveImage = () => {
    updateNodeData(node.id, {
      mediaReferences: {
        ...node.data.mediaReferences,
        primaryAvatarPath: undefined,
      },
    });
  };

  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>Identidad</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={node.data.identity?.givenName || ''}
          onChange={e =>
            updateNodeData(node.id, {
              identity: { ...(node.data.identity || ({} as IdentityData)), givenName: e.target.value },
            })
          }
          placeholder="Nombre"
          aria-label="Nombre"
          className={FIELD}
        />
        <input
          type="text"
          value={node.data.identity?.familyName || ''}
          onChange={e =>
            updateNodeData(node.id, {
              identity: { givenName: '', ...(node.data.identity || {}), familyName: e.target.value },
            })
          }
          placeholder="Apellidos"
          aria-label="Apellidos"
          className={FIELD}
        />
      </div>
      <input
        type="text"
        value={node.data.identity?.alias || ''}
        onChange={e =>
          updateNodeData(node.id, {
            identity: { givenName: '', ...(node.data.identity || {}), alias: e.target.value },
          })
        }
        placeholder="Alias / Apodo"
        aria-label="Alias o apodo"
        className={FIELD}
      />

      {/* Fotografía */}
      <div className="pt-1 space-y-2">
        <span className={`${FIELD_LABEL} block`}>Fotografía</span>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          className="hidden"
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="console-tile flex-1 min-h-10 flex items-center justify-center gap-2 px-3 text-ink text-sm font-bold cursor-pointer"
          >
            <Camera size={16} className="text-accent-ink" aria-hidden />
            {avatarPath ? 'Cambiar Foto' : 'Subir Foto'}
          </button>
          {avatarPath && (
            <button
              type="button"
              onClick={handleRemoveImage}
              className="console-tile w-11 min-h-10 shrink-0 flex items-center justify-center text-danger cursor-pointer"
              title="Quitar fotografía"
              aria-label="Quitar fotografía"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Fecha de Nacimiento y Edad (propiedad canónica única: identity.birthDate) */}
      <div className="pt-1 space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor={birthDateId} className={FIELD_LABEL}>
            Fecha de nacimiento
          </label>
          {calculatedAge !== null && (
            <span className="text-xs font-extrabold text-ink bg-(--panel-strong) px-2 py-0.5 rounded-(--radius-pill)">
              {calculatedAge} años
            </span>
          )}
        </div>
        <input
          id={birthDateId}
          type="date"
          value={birthDate}
          onChange={e => {
            const val = e.target.value;
            updateNodeData(node.id, {
              identity: { givenName: '', ...(node.data.identity || {}), birthDate: val },
            });
          }}
          className={FIELD}
        />
      </div>
    </div>
  );
}
