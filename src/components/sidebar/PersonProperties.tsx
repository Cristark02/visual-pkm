import { useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { IdentityData, NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { compressImageFile } from '../../lib/imageCompression';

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
    <div className="bg-orange-50/55 border border-orange-200/70 rounded-2xl p-4 space-y-3 shrink-0 shadow-xs">
      <span className="text-[11px] font-extrabold text-orange-700 uppercase tracking-wider block">
        Identidad
      </span>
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
          className="w-full px-3 py-2 text-sm bg-white/95 border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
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
          className="w-full px-3 py-2 text-sm bg-white/95 border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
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
        className="w-full px-3 py-2 text-sm bg-white/95 border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
      />

      {/* Fotografía */}
      <div className="pt-1 space-y-2">
        <label className="text-[10px] font-bold text-[#8b6f5c] uppercase tracking-wider block">
          Fotografía
        </label>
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
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-orange-50 text-[#3b2418] text-xs font-bold rounded-xl border border-orange-200/80 shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Camera size={14} className="text-orange-500" />
            {avatarPath ? 'Cambiar Foto' : 'Subir Foto'}
          </button>
          {avatarPath && (
            <button
              type="button"
              onClick={handleRemoveImage}
              className="p-2 text-red-500 hover:bg-red-50 rounded-xl border border-red-100 transition-colors cursor-pointer"
              title="Quitar fotografía"
              aria-label="Quitar fotografía"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Fecha de Nacimiento y Edad (propiedad canónica única: identity.birthDate) */}
      <div className="pt-1 space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-bold text-[#8b6f5c] uppercase tracking-wider">
            Fecha de Nacimiento
          </label>
          {calculatedAge !== null && (
            <span className="text-[11px] font-extrabold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
              {calculatedAge} años
            </span>
          )}
        </div>
        <input
          type="date"
          value={birthDate}
          onChange={e => {
            const val = e.target.value;
            updateNodeData(node.id, {
              identity: { givenName: '', ...(node.data.identity || {}), birthDate: val },
            });
          }}
          className="w-full px-3 py-2 text-sm bg-white/95 border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
        />
      </div>
    </div>
  );
}
