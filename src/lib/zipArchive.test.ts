import { expect, it } from 'vitest';
import JSZip from 'jszip';
import { buildZipBlob, readZipBlob } from './zipArchive';
import { useStore } from '../store/useStore';

it('lo que se respalda se puede volver a leer', async () => {
  useStore.getState().loadDocument({
    documentVersion: '1.0.0',
    metadata: { creationTimestamp: '', lastModifiedTimestamp: '', vaultOwner: 'U', encryptionStatus: 'unencrypted' },
    nodes: [], edges: [],
  });
  useStore.getState().addNode('individual', { x: 10, y: 20 });
  const doc = await readZipBlob(await buildZipBlob());
  expect(doc.nodes.map(n => n.id)).toEqual(useStore.getState().nodes.map(n => n.id));
});

it('rechaza con un mensaje claro lo que no es un Social-Link', async () => {
  await expect(readZipBlob(new Blob(['hola']))).rejects.toThrow('Error al leer el archivo ZIP');
  const other = await new JSZip().file('a.txt', 'a').generateAsync({ type: 'blob' });
  await expect(readZipBlob(other)).rejects.toThrow('falta state.json');
});
