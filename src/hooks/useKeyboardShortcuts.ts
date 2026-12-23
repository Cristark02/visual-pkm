import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';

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

/** Escape cierra lo que esté más arriba; solo si no hay nada abierto quita la selección. */
function handleEscape() {
  const ui = useUI.getState();
  if (ui.searchOpen) return ui.setSearchOpen(false);
  if (ui.cloudModalOpen) return ui.setCloudModalOpen(false);
  if (ui.appearanceOpen) return ui.setAppearanceOpen(false);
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
 * Teclado global del mapa: Ctrl/Cmd + Z, Y, K, C, V, D y Escape.
 * Al escribir en un campo solo responde Ctrl/Cmd+K; el resto conserva su función normal.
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
      const modalOpen = ui.cloudModalOpen || ui.appearanceOpen;

      if (key === 'escape') {
        if (!typing) handleEscape();
        return;
      }
      // Ctrl+Alt es AltGr en teclados españoles: sirve para escribir símbolos
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;

      if (key === 'k' && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat && !modalOpen) ui.setSearchOpen(!ui.searchOpen);
        return;
      }
      if (typing || ui.searchOpen || modalOpen) return;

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

      if (key === 'c') {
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
