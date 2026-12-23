import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAutosaveDocument, saveCurrentDocument } from './useAutosave';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { lastSelfSaveAt, openDocument, resetFileHandles } from '../lib/fsManager';
import { loadRecoverySnapshot, discardRecoverySnapshot } from '../lib/recovery';

const emptyDoc = JSON.stringify({ documentVersion: '1.0.0', metadata: { vaultOwner: 'Test' }, nodes: [], edges: [] });

/** Archivo falso cuya escritura se puede dejar a medias. */
function fakeFile(content = emptyDoc) {
  const file = { content, mtime: 1000, active: 0, maxActive: 0, writes: 0, gate: Promise.resolve(), fail: false };
  const handle = {
    getFile: async () => ({ lastModified: file.mtime, text: async () => file.content }),
    createWritable: async () => {
      if (file.fail) throw new Error('disco lleno');
      file.active++;
      file.maxActive = Math.max(file.maxActive, file.active);
      let pending = '';
      return {
        write: async (t: string) => { pending = t; await file.gate; },
        close: async () => { file.content = pending; file.mtime += 1000; file.active--; file.writes++; },
      };
    },
  };
  (window as any).showOpenFilePicker = async () => [handle];
  return file;
}

const store = () => useStore.getState();
const savedNodes = (f: { content: string }) => JSON.parse(f.content).nodes.length;
const open = async () => store().loadDocument((await openDocument()).doc);

describe('autoguardado', () => {
  beforeEach(() => {
    resetFileHandles();
    store().clearDocument();
    discardRecoverySnapshot();
    useUI.getState().setSaveStatus('idle');
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (window as any).showOpenFilePicker;
  });

  it('guarda tras el debounce y queda como guardado', async () => {
    const f = fakeFile();
    await open();
    vi.useFakeTimers();
    renderHook(() => useAutosaveDocument(100));
    act(() => { store().addNode('individual', { x: 0, y: 0 }); });
    expect(useUI.getState().saveStatus).toBe('dirty');
    await act(async () => { await vi.advanceTimersByTimeAsync(150); });
    expect(savedNodes(f)).toBe(1);
    expect(store().hasUnsavedChanges).toBe(false);
    expect(useUI.getState().saveStatus).toBe('saved');
    expect(loadRecoverySnapshot()).toBeNull();
    expect(lastSelfSaveAt).toBe(f.mtime);
  });

  it('no pierde lo editado mientras se escribe, ni solapa escrituras', async () => {
    const f = fakeFile();
    await open();
    vi.useFakeTimers();
    renderHook(() => useAutosaveDocument(100));
    let release!: () => void;
    f.gate = new Promise<void>(r => { release = r; });

    act(() => { store().addNode('individual', { x: 0, y: 0 }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(110); });
    expect(useUI.getState().saveStatus).toBe('saving');

    act(() => { store().addNode('individual', { x: 500, y: 0 }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(110); });
    await act(async () => { release(); await vi.advanceTimersByTimeAsync(10); });

    expect(f.writes).toBe(2);
    expect(f.maxActive).toBe(1);
    expect(savedNodes(f)).toBe(2);
    expect(store().hasUnsavedChanges).toBe(false);
  });

  it('sigue pendiente si se editó durante la escritura', async () => {
    const f = fakeFile();
    await open();
    let release!: () => void;
    f.gate = new Promise<void>(r => { release = r; });
    store().addNode('individual', { x: 0, y: 0 });
    const saving = saveCurrentDocument();
    await vi.waitFor(() => expect(f.active).toBe(1));
    store().addNode('individual', { x: 500, y: 0 });
    release();
    await saving;
    expect(savedNodes(f)).toBe(1);
    expect(store().hasUnsavedChanges).toBe(true);
    expect(useUI.getState().saveStatus).toBe('dirty');
  });

  it('un fallo conserva los cambios y permite reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const f = fakeFile();
    await open();
    f.fail = true;
    store().addNode('individual', { x: 0, y: 0 });
    await saveCurrentDocument();
    expect(useUI.getState().saveStatus).toBe('error');
    expect(store().hasUnsavedChanges).toBe(true);
    f.fail = false;
    await saveCurrentDocument();
    expect(useUI.getState().saveStatus).toBe('saved');
  });

  it('sin archivo abierto deja una copia de recuperación', async () => {
    store().loadDocument(JSON.parse(emptyDoc));
    vi.useFakeTimers();
    renderHook(() => useAutosaveDocument(100));
    act(() => { store().addNode('individual', { x: 0, y: 0 }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(150); });
    expect(loadRecoverySnapshot()?.doc.nodes).toHaveLength(1);
    expect(store().hasUnsavedChanges).toBe(true);
  });

  it('mover un nodo cuenta como cambio; medir un texto no', () => {
    store().loadDocument(JSON.parse(emptyDoc));
    store().addNode('individual', { x: 0, y: 0 });
    const id = store().nodes[0].id;
    store().markSaved();
    store().updateNodeData(id, { visualDimensions: { width: 99, height: 99 } }, { history: false, dirty: false });
    expect(store().hasUnsavedChanges).toBe(false);
    store().updateNodeData(id, { visualPosition: { x: 300, y: 300 } }, { history: false });
    expect(store().hasUnsavedChanges).toBe(true);
  });

  it('abrir un archivo inválido no lo deja como destino del autoguardado', async () => {
    const f = fakeFile('esto no es JSON');
    await expect(openDocument()).rejects.toThrow();
    store().loadDocument(JSON.parse(emptyDoc));
    store().addNode('individual', { x: 0, y: 0 });
    await saveCurrentDocument();
    expect(f.content).toBe('esto no es JSON');
  });
});
