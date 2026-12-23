import type { VisualPkmDocument } from '../types/store';
import { normalizeDocument } from './documentMigration';
import { clearMediaCache } from './mediaResolver';
import { AppError } from './errors';
import type { AppErrorCode } from './errors';

/**
 * Handles File System Access API and fallbacks safely.
 */

export type FileHandle = FileSystemFileHandle & {
  queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
};
export type DirectoryHandle = FileSystemDirectoryHandle;

export let currentFileHandle: FileHandle | null = null;
export let currentDirHandle: DirectoryHandle | null = null;
/** Fecha de modificación del archivo tras nuestra última escritura (para no tomarla por un cambio externo). */
export let lastSelfSaveAt = 0;

export function resetFileHandles(): void {
  currentFileHandle = null;
  currentDirHandle = null;
  lastSelfSaveAt = 0;
  clearMediaCache();
}

/**
 * Parses raw string to VisualPkmDocument with migration/normalization.
 */
export function parseDocument(raw: string): VisualPkmDocument {
  try {
    const data = JSON.parse(raw);
    return normalizeDocument(data);
  } catch {
    throw new AppError('INVALID_DOCUMENT', 'El archivo seleccionado no es un JSON válido.');
  }
}

export interface SaveResult {
  ok: boolean;
  error?: string;
  code?: AppErrorCode;
}

async function ensureWritePermission(handle: FileHandle): Promise<boolean> {
  try {
    if (typeof handle.queryPermission === 'function') {
      const state = await handle.queryPermission({ mode: 'readwrite' });
      if (state === 'granted') return true;
      if (typeof handle.requestPermission === 'function') {
        const req = await handle.requestPermission({ mode: 'readwrite' });
        return req === 'granted';
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Saves document via File System Access API.
 */
export async function saveDocument(doc: VisualPkmDocument): Promise<SaveResult> {
  const docToSave: VisualPkmDocument = {
    ...doc,
    metadata: {
      ...doc.metadata,
      lastModifiedTimestamp: new Date().toISOString(),
    },
  };

  // Se fija al empezar: si se abre otro archivo durante las esperas, no se escribe en el equivocado.
  const handle = currentFileHandle;
  if (!handle) {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      error: 'Autoguardado no disponible en modo fallback',
    };
  }

  try {
    const hasPerm = await ensureWritePermission(handle);
    if (!hasPerm) {
      return {
        ok: false,
        code: 'PERMISSION_DENIED',
        error: 'Permiso de escritura denegado sobre el archivo.',
      };
    }

    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(docToSave, null, 2));
    await writable.close();
    const savedAt = await handle.getFile().then(f => f.lastModified, () => Date.now());
    if (handle === currentFileHandle) lastSelfSaveAt = savedAt;
    return { ok: true };
  } catch (e: any) {
    console.error('Error durante el autoguardado:', e);
    if (e?.name === 'NotAllowedError') {
      return { ok: false, code: 'PERMISSION_DENIED', error: 'Permiso de escritura necesario' };
    }
    return { ok: false, code: 'SAVE_FAILED', error: e?.message || 'No se pudo guardar' };
  }
}

/**
 * Exports JSON data to a downloadable blob (fallback).
 */
export function exportDocumentBlob(doc: VisualPkmDocument, filename: string = 'state.json') {
  const docToSave: VisualPkmDocument = {
    ...doc,
    metadata: {
      ...doc.metadata,
      lastModifiedTimestamp: new Date().toISOString(),
    },
  };
  const dataStr = JSON.stringify(docToSave, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Imports a JSON using File System Access API if supported, or fallback.
 */
export async function openDocument(): Promise<{ doc: VisualPkmDocument; dirHandle?: DirectoryHandle | null }> {
  clearMediaCache();
  if ('showOpenFilePicker' in window) {
    try {
      const [fileHandle] = await (window as any).showOpenFilePicker({
        types: [
          {
            description: 'JSON Document',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const file = await fileHandle.getFile();
      const text = await file.text();
      const doc = parseDocument(text);

      // Solo tras validar: con un archivo inválido el autoguardado no debe quedar apuntando a él.
      currentFileHandle = fileHandle as FileHandle;
      currentDirHandle = null;
      lastSelfSaveAt = 0;

      return { doc };
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        throw new AppError('CANCELLED', 'Cancelado');
      }
      if (error?.name === 'NotAllowedError') {
        throw new AppError('PERMISSION_DENIED', 'Permiso denegado al abrir el archivo.');
      }
      throw error;
    }
  } else {
    currentFileHandle = null;
    currentDirHandle = null;
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) {
          reject(new AppError('CANCELLED', 'Cancelado'));
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const doc = parseDocument(event.target?.result as string);
            resolve({ doc });
          } catch (err) {
            reject(err);
          }
        };
        reader.readAsText(file);
      };
      input.click();
    });
  }
}

/**
 * Selects a workspace directory containing state.json.
 */
export async function openWorkspace(): Promise<{ doc: VisualPkmDocument; dirHandle: DirectoryHandle }> {
  clearMediaCache();
  if (!('showDirectoryPicker' in window)) {
    throw new AppError(
      'SAVE_FAILED',
      'File System Access API no está soportado en este navegador. Usa la importación de archivos estándar.'
    );
  }

  try {
    const dirHandle = (await (window as any).showDirectoryPicker()) as DirectoryHandle;
    currentDirHandle = dirHandle;

    const fileHandle = (await dirHandle.getFileHandle('state.json', { create: false })) as FileHandle;
    currentFileHandle = fileHandle;
    const file = await fileHandle.getFile();
    const text = await file.text();
    return { doc: parseDocument(text), dirHandle };
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new AppError('CANCELLED', 'Cancelado');
    }
    if (error?.name === 'NotAllowedError') {
      throw new AppError('PERMISSION_DENIED', 'Permiso denegado para leer la carpeta.');
    }
    throw new AppError('FILE_NOT_FOUND', 'No se encontró el archivo state.json en el directorio seleccionado.');
  }
}
