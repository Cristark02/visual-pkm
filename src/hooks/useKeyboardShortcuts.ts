import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { NodeModel } from '../types/store';
import { selectedFlowEdgeIds } from '../lib/placeNode';

const PASTE_STEP = 48;

/** Campos en los que no se escribe: no bloquean los atajos. */
const NON_TEXT_INPUTS = ['checkbox', 'radio', 'range', 'color', 'file'];

/** Nodos sobre los que actúan los atajos: la selección del lienzo o, si no hay, el nodo abierto en el panel. */
function targetNodeIds(): string[] {
  const { selectedIds } = useUI.getState();
  if (selectedIds.length > 0) return selectedIds;
  const { selectedEntityId, selectedEntityType } = useStore.getState();
  return selectedEntityId && selectedEntityType === 'node' ? [selectedEntityId] : [];
}

/**
 * Con texto resaltado en el panel lateral manda la copia normal del navegador. Fuera de él no cuenta:
 * al dibujar la caja de selección se resaltan sin querer los rótulos de los botones.
 */
function hasPanelTextSelected(): boolean {
  const sel = window.getSelection();
  return !!sel?.toString() && !!sel.anchorNode?.parentElement?.closest('.sidebar-panel');
}

/** Borra la selección en un solo paso de deshacer. Devuelve false si no había nada que borrar. */
function deleteSelection(): boolean {
  const { selectedEntityId, selectedEntityType, removeNodes } = useStore.getState();
  const nodeIds = targetNodeIds();
  let edgeIds: string[] = [];
  if (selectedEntityId && selectedEntityType === 'edge') {
    // Las del lienzo solo cuentan si incluyen la abierta: tras Escape o buscar pueden quedar marcas antiguas
    const marked = selectedFlowEdgeIds();
    edgeIds = marked.includes(selectedEntityId) ? marked : [selectedEntityId];
  }
  if (nodeIds.length === 0 && edgeIds.length === 0) return false;
  removeNodes(nodeIds, edgeIds);
  return true;
}

/** Nodo que abre Intro: el que tiene el foco del teclado o, si no, el único seleccionado. */
function nodeToEdit(target: Element | null) {
  // En un botón, enlace o unión, Intro conserva su función
  if (target?.closest('button, a, summary, [role="slider"], .react-flow__edge')) return undefined;
  const ids = targetNodeIds();
  const id = target?.closest('.react-flow__node')?.getAttribute('data-id') ?? (ids.length === 1 ? ids[0] : null);
  return useStore.getState().nodes.find(n => n.id === id);
}

/** Abre las propiedades del nodo, como al pulsarlo en el lienzo, y lleva el foco a su primer campo. */
function editNode(node: NodeModel) {
  const ui = useUI.getState();
  const matches = (query: string) => !!window.matchMedia?.(query).matches;
  ui.setSelectedIds([node.id]);
  useStore.getState().setSelectedEntity(node.id, 'node');
  const isAnnotation = node.type !== 'individual' && node.type !== 'cluster';
  if (isAnnotation && matches('(pointer: coarse), (max-width: 767px)')) return ui.openStudio(node.id);
  if (matches('(max-width: 767px)')) ui.setSheet('half');
  // El panel se monta con este cambio: se espera a que esté dibujado
  requestAnimationFrame(() => {
    const panel = document.querySelector('.sidebar-panel');
    const field = panel?.querySelector<HTMLElement>('input:not([type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"]), textarea, select')
      ?? panel?.querySelector<HTMLElement>(':scope > :not(.panel-header) button');
    field?.focus();
  });
}

/** Escape cierra lo que esté más arriba; solo si no hay nada abierto quita la selección. */
function handleEscape() {
  const ui = useUI.getState();
  if (ui.searchOpen) return ui.setSearchOpen(false);
  if (ui.cloudModalOpen) return ui.setCloudModalOpen(false);
  if (ui.appearanceOpen) return ui.setAppearanceOpen(false);
  if (ui.shortcutsOpen) return ui.setShortcutsOpen(false);
  if (ui.studioId) return ui.closeStudio();
  if (ui.menuOpen) return ui.setMenuOpen(false);
  if (ui.addSheetOpen) return ui.setAddSheetOpen(false);
  if (ui.filterOpen) return ui.setFilterOpen(false);
  if (ui.connectFrom) return ui.setConnectFrom(null);
  ui.setMultiSelect(false);
  ui.setSelectedIds([]);
  useStore.getState().setSelectedEntity(null, null);
}

/**
 * Teclado global del mapa: Ctrl/Cmd + Z, Y, K, A, C, V, D, y sueltas Supr, Retroceso, Intro, /, ? y Escape.
 * Al escribir en un campo solo responde Ctrl/Cmd+K; el resto conserva su función normal.
 * La lista que ve el usuario está en ShortcutsModal.
 */
export function useKeyboardShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    // Pegar varias veces lo mismo va escalonando las copias en lugar de apilarlas
    let lastClipboard: unknown = null;
    let pasteCount = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && ((target instanceof HTMLInputElement && !NON_TEXT_INPUTS.includes(target.type)) || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const key = e.key.toLowerCase();
      const store = useStore.getState();
      const ui = useUI.getState();
      const modalOpen = ui.cloudModalOpen || ui.appearanceOpen || ui.shortcutsOpen;
      // Las teclas sueltas y Ctrl+A no actúan en ningún campo, tampoco en casillas y deslizadores
      const inField = typing || target instanceof HTMLInputElement || target instanceof HTMLSelectElement;

      if (key === 'escape') {
        if (!typing) handleEscape();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        // defaultPrevented: otro control ya la ha usado (p. ej. Intro al terminar de editar un texto)
        if (inField || e.defaultPrevented || e.repeat || ui.studioId) return;
        if (key === '?' && ui.shortcutsOpen) {
          e.preventDefault();
          ui.setShortcutsOpen(false);
          return;
        }
        if (ui.searchOpen || modalOpen) return;

        if (key === '?') {
          e.preventDefault();
          ui.setShortcutsOpen(true);
        } else if (key === '/') {
          e.preventDefault();
          ui.setSearchOpen(true);
        } else if (key === 'delete' || key === 'backspace') {
          if (deleteSelection()) e.preventDefault();
        } else if (key === 'enter' && !e.shiftKey && !ui.connectFrom) {
          const node = nodeToEdit(target instanceof Element ? target : null);
          if (!node) return;
          e.preventDefault();
          editNode(node);
        }
        return;
      }
      // Ctrl+Alt es AltGr en teclados españoles: sirve para escribir símbolos
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;

      if (key === 'k' && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat && !modalOpen) ui.setSearchOpen(!ui.searchOpen);
        return;
      }
      if (typing || target instanceof HTMLSelectElement || ui.searchOpen || modalOpen) return;

      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (key === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }

      if (e.shiftKey || ui.studioId) return;

      if (key === 'a') {
        if (inField) return;
        e.preventDefault();
        // Sin una entidad abierta, la selección es solo la del lienzo
        store.setSelectedEntity(null, null);
        ui.setSelectedIds(store.nodes.map(n => n.id));
      } else if (key === 'c') {
        if (hasPanelTextSelected()) return;
        const ids = targetNodeIds();
        if (ids.length === 0) return;
        e.preventDefault();
        store.copyNodes(ids);
      } else if (key === 'v') {
        if (!store.clipboard) return;
        e.preventDefault();
        if (e.repeat) return;
        pasteCount = store.clipboard === lastClipboard ? pasteCount + 1 : 1;
        lastClipboard = store.clipboard;
        store.pasteClipboard({ x: PASTE_STEP * pasteCount, y: PASTE_STEP * pasteCount });
      } else if (key === 'd') {
        // Siempre, para que el navegador no abra «Añadir a marcadores»
        e.preventDefault();
        if (!e.repeat) store.duplicateNodes(targetNodeIds());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
