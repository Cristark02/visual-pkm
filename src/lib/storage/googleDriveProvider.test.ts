import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGoogleDriveConfig, saveGoogleDriveConfig } from './googleDriveProvider';

const KEY = 'visual-pkm:gdrive-config';
const env = { clientId: 'env-id', apiKey: 'env-key' };

describe('credenciales de Google Drive', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', env.clientId);
    vi.stubEnv('VITE_GOOGLE_API_KEY', env.apiKey);
  });
  afterEach(() => { vi.unstubAllEnvs(); localStorage.clear(); });

  it('usa las variables de entorno por defecto, también si lo guardado está dañado', () => {
    expect(getGoogleDriveConfig()).toEqual(env);
    localStorage.setItem(KEY, '{roto');
    expect(getGoogleDriveConfig()).toEqual(env);
  });

  it('da prioridad a lo introducido a mano, campo a campo', () => {
    saveGoogleDriveConfig({ clientId: 'mio', apiKey: env.apiKey });
    expect(getGoogleDriveConfig()).toEqual({ clientId: 'mio', apiKey: env.apiKey });
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'env-key-2');
    expect(getGoogleDriveConfig()).toEqual({ clientId: 'mio', apiKey: 'env-key-2' });
  });

  it('vaciar los campos recupera los valores por defecto', () => {
    saveGoogleDriveConfig({ clientId: 'mio', apiKey: 'mia' });
    saveGoogleDriveConfig({ clientId: '', apiKey: '' });
    expect(getGoogleDriveConfig()).toEqual(env);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('sin variables de entorno devuelve campos vacíos', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    vi.stubEnv('VITE_GOOGLE_API_KEY', '');
    expect(getGoogleDriveConfig()).toEqual({ clientId: '', apiKey: '' });
  });
});
