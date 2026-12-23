import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import GoogleDriveModal from './GoogleDriveModal';
import { googleDriveProvider } from '../lib/storage/googleDriveProvider';
import type { CloudFile } from '../lib/storage/types';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';

// jsdom no implementa la apertura de <dialog>
const proto = HTMLDialogElement.prototype;
const original = { showModal: proto.showModal, close: proto.close };
beforeAll(() => {
  proto.showModal = function () { this.setAttribute('open', ''); };
  proto.close = function () { this.removeAttribute('open'); };
});
afterAll(() => { Object.assign(proto, original); });

const file: CloudFile = { id: 'f1', name: 'Mapa.zip', provider: 'google-drive' };
const doc = () => ({
  documentVersion: '1.0.0',
  metadata: { creationTimestamp: '', lastModifiedTimestamp: '', vaultOwner: 'U', encryptionStatus: 'unencrypted' as const },
  nodes: [], edges: [],
});
const onLoad = vi.fn(async () => {});
const open = () => render(<GoogleDriveModal onBuildZipBlob={async () => new Blob(['zip'])} onLoadZipBlob={onLoad} />);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('GoogleDriveModal', () => {
  beforeEach(() => {
    onLoad.mockClear();
    useStore.getState().loadDocument(doc());
    useUI.setState({ cloudModalOpen: true });
    useUI.getState().setCloudSync({ connected: false, file: null, lastSavedAt: null });
    vi.spyOn(googleDriveProvider, 'connect').mockResolvedValue('token');
    vi.spyOn(googleDriveProvider, 'download').mockResolvedValue(new Blob(['zip']));
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('se retira mientras se elige el archivo, con los atajos aún bloqueados, y luego lo carga', async () => {
    let pick!: (f: CloudFile | null) => void;
    vi.spyOn(googleDriveProvider, 'pickArchive').mockReturnValue(new Promise(r => { pick = r; }));
    open();
    click('Importar ZIP desde Google Drive');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useUI.getState().cloudModalOpen).toBe(true);
    await act(async () => pick(file));
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(useUI.getState().cloudSync.file).toEqual(file);
    expect(useUI.getState().cloudModalOpen).toBe(false);
  });

  it('vuelve a mostrarse si se cancela la elección', async () => {
    vi.spyOn(googleDriveProvider, 'pickArchive').mockResolvedValue(null);
    open();
    click('Importar ZIP desde Google Drive');
    await waitFor(() => expect(googleDriveProvider.pickArchive).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Importar ZIP desde Google Drive' })).toBeEnabled());
    expect(onLoad).not.toHaveBeenCalled();
  });

  it('pide confirmación antes de importar encima de cambios sin guardar', () => {
    useStore.setState({ hasUnsavedChanges: true });
    open();
    click('Importar ZIP desde Google Drive');
    expect(screen.getByRole('alert')).toHaveTextContent('cambios sin guardar');
    expect(googleDriveProvider.connect).not.toHaveBeenCalled();
  });

  it('al guardar vincula el archivo, pero no da por guardado lo editado durante la subida', async () => {
    let finish!: (f: CloudFile) => void;
    const save = vi.spyOn(googleDriveProvider, 'save').mockReturnValue(new Promise(r => { finish = r; }));
    useStore.setState({ hasUnsavedChanges: true });
    open();
    click('Subir a Drive');
    await waitFor(() => expect(save).toHaveBeenCalled());
    act(() => useStore.getState().addNode('individual', { x: 0, y: 0 }));
    await act(async () => finish(file));
    expect(useUI.getState().cloudSync.file).toEqual(file);
    expect(useStore.getState().hasUnsavedChanges).toBe(true);
  });

  it('no vincula el archivo si se cambió de mapa durante la subida', async () => {
    let finish!: (f: CloudFile) => void;
    const save = vi.spyOn(googleDriveProvider, 'save').mockReturnValue(new Promise(r => { finish = r; }));
    open();
    click('Subir a Drive');
    await waitFor(() => expect(save).toHaveBeenCalled());
    act(() => useStore.getState().loadDocument(doc()));
    await act(async () => finish(file));
    expect(useUI.getState().cloudSync.file).toBeNull();
  });
});
