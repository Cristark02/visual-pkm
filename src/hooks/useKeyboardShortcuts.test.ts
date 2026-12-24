import { describe, it, expect, beforeEach, vi } from 'vitest';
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
    useUI.setState({ searchOpen: false, cloudModalOpen: false, appearanceOpen: false, shortcutsOpen: false, filterOpen: false, studioId: null, connectFrom: null, multiSelect: false });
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
    ['de atajos', 'shortcutsOpen'],
  ] as const)('con el modal %s abierto solo responde Escape', (_name, flag) => {
    renderHook(() => useKeyboardShortcuts(true));
    useUI.setState({ [flag]: true });
    const { past, future, clipboard } = useStore.getState();
    for (const k of ['c', 'v', 'd', 'z', 'y', 'k', 'a']) ctrl(k);
    for (const k of ['Delete', 'Backspace', 'Enter', '/']) press(k);
    expect(useStore.getState()).toMatchObject({ past, future, clipboard });
    expect(nodes()).toHaveLength(2);
    expect(useUI.getState().searchOpen).toBe(false);
    press('Escape');
    expect(useUI.getState()[flag]).toBe(false);
    expect(useUI.getState().selectedIds).toHaveLength(2);
  });

  it.each(['Delete', 'Backspace'])('%s borra los nodos seleccionados en un solo paso', key => {
    renderHook(() => useKeyboardShortcuts(true));
    expect(press(key).defaultPrevented).toBe(true);
    expect(nodes()).toHaveLength(0);
    expect(press(key).defaultPrevented).toBe(false);
    ctrl('z');
    expect(nodes()).toHaveLength(2);
    ctrl('z', { shiftKey: true });
    expect(nodes()).toHaveLength(0);
  });

  it('Supr borra la unión abierta y conserva las personas', () => {
    renderHook(() => useKeyboardShortcuts(true));
    useStore.getState().addEdge(nodes()[0].id, nodes()[1].id);
    useUI.getState().setSelectedIds([]);
    useStore.getState().setSelectedEntity(useStore.getState().edges[0].id, 'edge');
    press('Delete');
    expect(useStore.getState().edges).toHaveLength(0);
    expect(nodes()).toHaveLength(2);
    expect(useStore.getState().selectedEntityId).toBeNull();
  });

  it.each(['<input>', '<input type="checkbox">', '<input type="range">', '<textarea></textarea>', '<select></select>', '<div contenteditable="true"></div>'])('las teclas sueltas y Ctrl+A no actúan en %s', html => {
    renderHook(() => useKeyboardShortcuts(true));
    document.body.innerHTML = html;
    const field = document.body.firstElementChild as HTMLElement;
    // jsdom no implementa isContentEditable
    if (field.hasAttribute('contenteditable')) Object.defineProperty(field, 'isContentEditable', { value: true });
    for (const k of ['Delete', 'Backspace', 'Enter', '/', '?']) expect(press(k, {}, field).defaultPrevented).toBe(false);
    expect(ctrl('a', {}, field).defaultPrevented).toBe(false);
    expect(nodes()).toHaveLength(2);
    expect(useUI.getState()).toMatchObject({ searchOpen: false, shortcutsOpen: false });
  });

  it('Intro abre el nodo seleccionado y enfoca su primer campo', async () => {
    renderHook(() => useKeyboardShortcuts(true));
    document.body.innerHTML = '<div class="sidebar-panel"><div class="panel-header"><button>Cerrar</button></div><div><input type="file"><input id="nombre"></div></div>';
    const id = nodes()[1].id;
    useStore.getState().setSelectedEntity(null, null);
    // Con varios no se sabe cuál abrir
    expect(press('Enter').defaultPrevented).toBe(false);
    useUI.getState().setSelectedIds([id]);
    expect(press('Enter', {}, document.querySelector('button')!).defaultPrevented).toBe(false);
    expect(useStore.getState().selectedEntityId).toBeNull();
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(useStore.getState()).toMatchObject({ selectedEntityId: id, selectedEntityType: 'node' });
    await vi.waitFor(() => expect(document.activeElement?.id).toBe('nombre'));
  });

  it('Intro no hace nada sin selección o si otro control ya la ha usado', () => {
    renderHook(() => useKeyboardShortcuts(true));
    useStore.getState().setSelectedEntity(null, null);
    useUI.getState().setSelectedIds([nodes()[0].id]);
    const text = document.body.appendChild(document.createElement('div'));
    text.addEventListener('keydown', e => e.preventDefault());
    press('Enter', {}, text);
    useUI.getState().setSelectedIds([]);
    expect(press('Enter').defaultPrevented).toBe(false);
    expect(useStore.getState().selectedEntityId).toBeNull();
  });

  it('Ctrl+A selecciona todos los nodos', () => {
    renderHook(() => useKeyboardShortcuts(true));
    useUI.getState().setSelectedIds([]);
    expect(ctrl('a').defaultPrevented).toBe(true);
    expect(useUI.getState().selectedIds).toEqual(nodes().map(n => n.id));
  });

  it('/ abre la búsqueda y ? abre y cierra la chuleta, con o sin Mayús', () => {
    renderHook(() => useKeyboardShortcuts(true));
    // En el teclado español / es Mayús+7
    expect(press('/', { shiftKey: true }).defaultPrevented).toBe(true);
    expect(useUI.getState().searchOpen).toBe(true);
    press('?', { shiftKey: true });
    expect(useUI.getState().shortcutsOpen).toBe(false);
    press('Escape');
    press('?', { shiftKey: true });
    expect(useUI.getState().shortcutsOpen).toBe(true);
    press('?', { shiftKey: true });
    expect(useUI.getState().shortcutsOpen).toBe(false);
  });

  it('ignora AltGr y no hace nada desactivado', () => {
    const { rerender } = renderHook(({ on }) => useKeyboardShortcuts(on), { initialProps: { on: true } });
    ctrl('d', { altKey: true });
    rerender({ on: false });
    ctrl('d');
    expect(nodes()).toHaveLength(2);
  });
});
