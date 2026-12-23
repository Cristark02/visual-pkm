import type { CloudFile, StorageProvider } from './types';
import { saveAs } from 'file-saver';

/**
 * Implementación local de StorageProvider para descargas/cargas ZIP en el dispositivo.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly id = 'local' as const;

  async pickArchive(): Promise<CloudFile | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.zip';
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) {
          resolve(null);
          return;
        }
        (this as any)._lastFile = f;
        resolve({
          id: `local:${f.name}`,
          name: f.name,
          mimeType: f.type,
          size: f.size,
          modifiedTime: new Date(f.lastModified).toISOString(),
          provider: 'local',
        });
      };
      input.click();
    });
  }

  async download(_file: CloudFile): Promise<Blob> {
    const f = (this as any)._lastFile as File | undefined;
    if (!f) throw new Error('No hay archivo local seleccionado.');
    return f;
  }

  async save(
    file: CloudFile | null,
    blob: Blob,
    options?: { createCopy?: boolean; filename?: string }
  ): Promise<CloudFile> {
    const name = options?.filename || file?.name || 'Social-Link.zip';
    saveAs(blob, name);
    return {
      id: `local:${name}`,
      name,
      mimeType: blob.type || 'application/zip',
      size: blob.size,
      modifiedTime: new Date().toISOString(),
      provider: 'local',
    };
  }

  async disconnect(): Promise<void> {
    (this as any)._lastFile = undefined;
  }
}
