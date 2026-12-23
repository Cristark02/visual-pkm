import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { currentFileHandle, saveDocument } from '../lib/fsManager';
import { saveRecoverySnapshot, discardRecoverySnapshot } from '../lib/recovery';

let queue: Promise<void> = Promise.resolve();

async function runSave(): Promise<void> {
  const { documentVersion, metadata, nodes, edges, hasUnsavedChanges } = useStore.getState();
  if (!metadata || !hasUnsavedChanges || !currentFileHandle) return;

  const { setSaveStatus } = useUI.getState();
  setSaveStatus('saving');
  const res = await saveDocument({ documentVersion, metadata, nodes, edges });

  const now = useStore.getState();
  // El documento se cerró o se cambió por otro mientras se escribía: su estado ya no nos incumbe.
  if (now.metadata !== metadata) return;

  if (!res.ok) {
    setSaveStatus('error', res.error || 'No se pudo guardar');
  } else if (now.nodes === nodes && now.edges === edges) {
    now.markSaved();
    setSaveStatus('saved');
    discardRecoverySnapshot();
  } else {
    // Hubo ediciones durante la escritura: siguen pendientes y ya tienen su propio temporizador.
    setSaveStatus('dirty');
  }
}

/** Guarda el estado actual en el archivo abierto. Las escrituras van en cola, nunca solapadas. */
export function saveCurrentDocument(): Promise<void> {
  queue = queue.then(runSave).catch((err) => {
    console.error('Error inesperado durante el autoguardado:', err);
    useUI.getState().setSaveStatus('error', 'No se pudo guardar');
  });
  return queue;
}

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

  // Cada documento empieza sin estado de guardado heredado del anterior
  useEffect(() => {
    setSaveStatus('idle');
  }, [metadata, setSaveStatus]);

  useEffect(() => {
    if (!metadata || !hasUnsavedChanges) return;

    setSaveStatus('dirty');

    const timer = window.setTimeout(() => {
      // Copia de emergencia en localStorage por si el navegador se cierra de golpe
      const backedUp = saveRecoverySnapshot({ documentVersion, metadata, nodes, edges });

      if (currentFileHandle) {
        void saveCurrentDocument();
      } else if (!backedUp) {
        setSaveStatus('dirty', 'El mapa es demasiado grande para la copia de recuperación del navegador. Respáldalo en ZIP.');
      }
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [metadata, nodes, edges, hasUnsavedChanges, documentVersion, debounceMs, setSaveStatus]);
}
