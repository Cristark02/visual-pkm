import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = window) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(e);
  return e;
};
const ctrl = (key: string, init: KeyboardEventInit = {}, target?: EventTarget) => press(key, { ctrlKey: true, ...init }, target);
const nodes = () => useStore.getState().nodes;

describe('useKeyboardShortcuts', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    useStore.getState().clearDocument();
    useStore.setState({ clipboard: null });
    useUI.setState({ searchOpen: false, cloudModalOpen: false, appearanceOpen: false, studioId: null, connectFrom: null, multiSelect: false });
    useStore.getState().addNode('individual', { x: 40, y: 40 });
    useStore.getState().addNode('individual', { x: 240, y: 40 });
    useUI.getState().setSelectedIds(nodes().map(n => n.id));
  });

  it('copia y pega la selección, escalonando las copias', () => {
    renderHook(() => useKeyboardShortcuts(true));
    expect(ctrl('c').defaultPrevented).toBe(true);
    ctrl('v');
    ctrl('v');
    expect(nodes().map(n => n.data.visualPosition!.x)).toEqual([0, 200, 48, 248, 96, 296]);
    expect(useUI.getState().selectedIds).toEqual(nodes().slice(4).map(n => n.id));
  });

  it('respeta el texto resaltado en el panel, pero no el de los botones', () => {
    renderHook(() => useKeyboardShortcuts(true));
    document.body.innerHTML = '<div class="sidebar-panel"><p>nota</p></div><button>Agrupar</button>';
    window.getSelection()!.selectAllChildren(document.querySelector('p')!);
    expect(ctrl('c').defaultPrevented).toBe(false);
    window.getSelection()!.selectAllChildren(document.querySelector('button')!);
    expect(ctrl('c').defaultPrevented).toBe(true);
  });

  it('duplica con Ctrl+D, o el nodo abierto si no hay selección en el lienzo', () => {
    renderHook(() => useKeyboardShortcuts(true));
    useUI.getState().setSelectedIds([]);
    useStore.getState().setSelectedEntity(nodes()[0].id, 'node');
    expect(ctrl('d').defaultPrevented).toBe(true);
    expect(nodes()).toHaveLength(3);
    ctrl('d', { repeat: true });
    expect(nodes()).toHaveLength(3);
  });

  it('al escribir en un campo solo responde Ctrl+K', () => {
    renderHook(() => useKeyboardShortcuts(true));
    const input = document.body.appendChild(document.createElement('input'));
    for (const k of ['c', 'd', 'z']) expect(ctrl(k, {}, input).defaultPrevented).toBe(false);
    press('Escape', {}, input);
    expect(nodes()).toHaveLength(2);
    expect(useUI.getState().selectedIds).toHaveLength(2);
    ctrl('k', {}, input);
    expect(useUI.getState().searchOpen).toBe(true);
  });

  it('Escape cierra la búsqueda antes de quitar la selección', () => {
    renderHook(() => useKeyboardShortcuts(true));
    ctrl('k');
    ctrl('d');
    expect(nodes()).toHaveLength(2);
    press('Escape');
    expect(useUI.getState().searchOpen).toBe(false);
    expect(useUI.getState().selectedIds).toHaveLength(2);
    press('Escape');
    expect(useUI.getState().selectedIds).toEqual([]);
    expect(useStore.getState().selectedEntityId).toBeNull();
  });

  it('Escape cierra los filtros antes de quitar la selección, también desde una casilla', () => {
    renderHook(() => useKeyboardShortcuts(true));
    const box = document.createElement('input');
    box.type = 'checkbox';
    document.body.append(box);
    useUI.getState().setFilterOpen(true);
    press('Escape', {}, box);
    expect(useUI.getState().filterOpen).toBe(false);
    expect(useUI.getState().selectedIds).toHaveLength(2);
  });

  it.each([
    ['de Drive', 'cloudModalOpen'],
    ['de estética', 'appearanceOpen'],
  ] as const)('con el modal %s abierto solo responde Escape', (_name, flag) => {
    renderHook(() => useKeyboardShortcuts(true));
    useUI.setState({ [flag]: true });
    const { past, future, clipboard } = useStore.getState();
    for (const k of ['c', 'v', 'd', 'z', 'y', 'k']) ctrl(k);
    expect(useStore.getState()).toMatchObject({ past, future, clipboard });
    expect(nodes()).toHaveLength(2);
    expect(useUI.getState().searchOpen).toBe(false);
    press('Escape');
    expect(useUI.getState()[flag]).toBe(false);
    expect(useUI.getState().selectedIds).toHaveLength(2);
  });

  it('ignora AltGr y no hace nada desactivado', () => {
    const { rerender } = renderHook(({ on }) => useKeyboardShortcuts(on), { initialProps: { on: true } });
    ctrl('d', { altKey: true });
    rerender({ on: false });
    ctrl('d');
    expect(nodes()).toHaveLength(2);
  });
});
