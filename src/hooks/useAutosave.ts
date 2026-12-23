import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { currentFileHandle, saveDocument } from '../lib/fsManager';
import { saveRecoverySnapshot, discardRecoverySnapshot } from '../lib/recovery';

/**
 * Autoguardado centralizado con debounce y recuperación local de emergencia.
 */
export function useAutosaveDocument(debounceMs = 900) {
  const metadata = useStore(s => s.metadata);
  const nodes = useStore(s => s.nodes);
  const edges = useStore(s => s.edges);
  const hasUnsavedChanges = useStore(s => s.hasUnsavedChanges);
  const documentVersion = useStore(s => s.documentVersion);
  const setSaveStatus = useUI(s => s.setSaveStatus);

  useEffect(() => {
    if (!metadata) return;

    if (!hasUnsavedChanges) {
      return;
    }

    setSaveStatus('dirty');

    const timer = window.setTimeout(async () => {
      const doc = {
        documentVersion,
        metadata,
        nodes,
        edges,
      };

      // Copia de emergencia en localStorage por si el navegador se cierra de golpe
      saveRecoverySnapshot(doc);

      if (!currentFileHandle) {
        return;
      }

      setSaveStatus('saving');
      const res = await saveDocument(doc);
      if (res.ok) {
        useStore.getState().markSaved();
        setSaveStatus('saved');
        discardRecoverySnapshot();
      } else {
        setSaveStatus('error', res.error || 'No se pudo guardar');
      }
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [metadata, nodes, edges, hasUnsavedChanges, documentVersion, debounceMs, setSaveStatus]);
}
