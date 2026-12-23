import type { CloudFile, StorageProvider } from './types';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const CONFIG_KEY = 'visual-pkm:gdrive-config';

export interface GoogleDriveConfig {
  clientId: string;
  apiKey: string;
}

/** Credenciales del despliegue, fijadas al compilar (`.env.local` o variables de GitHub Actions). */
function defaultConfig(): GoogleDriveConfig {
  return {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    apiKey: import.meta.env.VITE_GOOGLE_API_KEY || '',
  };
}

/** Lo introducido a mano en el modal tiene prioridad, campo a campo, sobre los valores por defecto. */
export function getGoogleDriveConfig(): GoogleDriveConfig {
  const defaults = defaultConfig();
  try {
    const stored = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
    return {
      clientId: stored.clientId || defaults.clientId,
      apiKey: stored.apiKey || defaults.apiKey,
    };
  } catch {
    return defaults;
  }
}

/** Guarda solo lo que difiere de los valores por defecto: así un cambio de claves en el despliegue no queda tapado. */
export function saveGoogleDriveConfig(cfg: GoogleDriveConfig): void {
  const defaults = defaultConfig();
  const custom: Partial<GoogleDriveConfig> = {};
  if (cfg.clientId && cfg.clientId !== defaults.clientId) custom.clientId = cfg.clientId;
  if (cfg.apiKey && cfg.apiKey !== defaults.apiKey) custom.apiKey = cfg.apiKey;
  try {
    if (Object.keys(custom).length) localStorage.setItem(CONFIG_KEY, JSON.stringify(custom));
    else localStorage.removeItem(CONFIG_KEY);
  } catch {
    // ignore
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // Fuera, o el siguiente intento lo daría por cargado
      script.remove();
      reject(new Error('No se pudo conectar con Google. Comprueba tu conexión a internet.'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Proveedor zero-backend para Google Drive usando Google Identity Services (GIS)
 * + Google Picker + Drive API v3 con el alcance mínimo recomendado `drive.file`.
 */
export class GoogleDriveStorageProvider implements StorageProvider {
  readonly id = 'google-drive' as const;
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;

  isConnected(): boolean {
    return !!this.accessToken && Date.now() < this.tokenExpiresAt;
  }

  async connect(): Promise<string> {
    if (this.isConnected() && this.accessToken) return this.accessToken;

    const { clientId } = getGoogleDriveConfig();
    if (!clientId) {
      throw new Error('Configura tu Google OAuth Client ID en el panel de Google Drive.');
    }

    await loadScript('https://accounts.google.com/gsi/client');

    const googleObj = (window as any).google;
    if (!googleObj?.accounts?.oauth2) {
      throw new Error('Google Identity Services no está disponible.');
    }

    return new Promise((resolve, reject) => {
      const tokenClient = googleObj.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: (resp: any) => {
          if (resp.error) {
            reject(new Error(resp.error_description || resp.error || 'Error de autorización con Google'));
            return;
          }
          this.accessToken = resp.access_token;
          const expiresIn = Number(resp.expires_in) || 3500;
          this.tokenExpiresAt = Date.now() + (expiresIn - 60) * 1000;
          resolve(resp.access_token);
        },
        // Sin esto, cerrar la ventana de Google dejaría la espera abierta para siempre
        error_callback: (err: any) => {
          reject(new Error(err?.type === 'popup_closed'
            ? 'Se cerró la ventana de Google sin dar acceso.'
            : 'No se pudo abrir la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.'));
        },
      });
      tokenClient.requestAccessToken({ prompt: this.accessToken ? '' : 'consent' });
    });
  }

  async pickArchive(): Promise<CloudFile | null> {
    const token = await this.connect();
    const { apiKey, clientId } = getGoogleDriveConfig();
    if (!apiKey) {
      throw new Error('Configura también la Google API Key para abrir Google Picker.');
    }

    await loadScript('https://apis.google.com/js/api.js');
    const gapi = (window as any).gapi;
    await new Promise<void>((resolve, reject) => {
      gapi.load('picker', { callback: resolve, onerror: reject });
    });

    const googleObj = (window as any).google;
    return new Promise((resolve, reject) => {
      try {
        const view = new googleObj.picker.DocsView(googleObj.picker.ViewId.DOCS)
          .setMimeTypes('application/zip,application/x-zip-compressed')
          .setMode(googleObj.picker.DocsViewMode.LIST);

        const picker = new googleObj.picker.PickerBuilder()
          .addView(view)
          .setOAuthToken(token)
          .setDeveloperKey(apiKey)
          // Número del proyecto (inicio del Client ID): sin él, `drive.file` no da acceso a lo elegido
          .setAppId(clientId.split('-')[0])
          .setCallback((data: any) => {
            if (data.action === googleObj.picker.Action.PICKED) {
              const doc = data.docs?.[0];
              if (!doc) {
                resolve(null);
                return;
              }
              resolve({
                id: doc.id,
                name: doc.name,
                mimeType: doc.mimeType,
                size: doc.sizeBytes,
                provider: 'google-drive',
              });
            } else if (data.action === googleObj.picker.Action.CANCEL) {
              resolve(null);
            }
          })
          .build();
        picker.setVisible(true);
      } catch (err) {
        reject(err);
      }
    });
  }

  async download(file: CloudFile): Promise<Blob> {
    const token = await this.connect();
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      throw new Error(`No se pudo descargar desde Google Drive (${res.status})`);
    }
    return await res.blob();
  }

  async save(
    file: CloudFile | null,
    blob: Blob,
    options?: { createCopy?: boolean; filename?: string }
  ): Promise<CloudFile> {
    const token = await this.connect();
    const isUpdate = !!file && !options?.createCopy;
    const filename = options?.filename || file?.name || `Social-Link-${new Date().toISOString().slice(0, 10)}.zip`;

    const metadata = {
      name: filename,
      mimeType: blob.type || 'application/zip',
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob);

    const url = isUpdate
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(file!.id)}?uploadType=multipart`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';

    const res = await fetch(url, {
      method: isUpdate ? 'PATCH' : 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    if (!res.ok) {
      throw new Error(`Error al guardar en Google Drive (${res.status})`);
    }
    const created = await res.json();
    return {
      id: created.id,
      name: created.name || filename,
      mimeType: created.mimeType || metadata.mimeType,
      modifiedTime: new Date().toISOString(),
      provider: 'google-drive',
    };
  }

  async disconnect(): Promise<void> {
    const token = this.accessToken;
    this.accessToken = null;
    this.tokenExpiresAt = 0;
    const googleObj = (window as any).google;
    if (token && googleObj?.accounts?.oauth2?.revoke) {
      googleObj.accounts.oauth2.revoke(token, () => {});
    }
  }
}

export const googleDriveProvider = new GoogleDriveStorageProvider();
