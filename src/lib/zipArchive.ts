import type { VisualPkmDocument } from '../types/store';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { AppError } from './errors';
import { currentFileHandle, parseDocument } from './fsManager';
import { discardRecoverySnapshot } from './recovery';

/** Copia de seguridad ZIP del mapa abierto (`state.json` + configuración). */
export async function buildZipBlob(): Promise<Blob> {
  const { documentVersion, metadata, nodes, edges } = useStore.getState();
  const JSZip = (await import('jszip')).default;
  const { DEFAULT_TAXONOMY } = await import('../config/taxonomy');
  const zip = new JSZip();
  zip.file('state.json', JSON.stringify({ documentVersion, metadata, nodes, edges }, null, 2));
  zip.folder('config')?.file('taxonomy.json', JSON.stringify(DEFAULT_TAXONOMY, null, 2));
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
}

/** Lee un ZIP de Social-Link. No toca el mapa abierto: si el archivo no es válido, lanza un error. */
export async function readZipBlob(blob: Blob): Promise<VisualPkmDocument> {
  const JSZip = (await import('jszip')).default;
  let zip;
  try {
    zip = await new JSZip().loadAsync(await blob.arrayBuffer());
  } catch {
    throw new AppError('INVALID_DOCUMENT', 'Error al leer el archivo ZIP');
  }
  // Buscar el state.json en cualquier nivel de carpeta dentro del zip
  const [stateFile] = zip.filter((path, entry) => !entry.dir && path.endsWith('state.json'));
  if (!stateFile) {
    throw new AppError('INVALID_DOCUMENT', 'El archivo ZIP no contiene un Social-Link válido (falta state.json)');
  }
  return parseDocument(await stateFile.async('string'));
}

/**
 * Marca como guardado lo que se acaba de respaldar, salvo que se haya editado mientras tanto.
 * Con un archivo local abierto, de eso se encarga el autoguardado.
 */
export function markBackedUp(saved: Pick<VisualPkmDocument, 'nodes' | 'edges'>): void {
  const current = useStore.getState();
  if (currentFileHandle || current.nodes !== saved.nodes || current.edges !== saved.edges) return;
  current.markSaved();
  useUI.getState().setSaveStatus('saved');
  discardRecoverySnapshot();
}
