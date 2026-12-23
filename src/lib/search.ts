import type { EdgeModel, NodeModel } from '../types/store';

export interface SearchResult {
  id: string;
  kind: 'node' | 'edge';
  title: string;
  subtitle: string;
  matchSnippet?: string;
}

export function getNodeDisplayName(n: NodeModel): string {
  if (n.type === 'individual') {
    const full = [n.data.identity?.givenName, n.data.identity?.familyName].filter(Boolean).join(' ').trim();
    return n.data.identity?.alias || full || n.data.semanticLabel || 'Persona';
  }
  if (n.type === 'cluster') return n.data.semanticLabel || 'Grupo';
  if (n.type === 'textAnnotation') return (n.data.description || 'Texto').split('\n')[0];
  if (n.type === 'imageAnnotation') return 'Imagen / Sticker';
  if (n.type === 'arrowAnnotation') return 'Flecha libre';
  return 'Elemento';
}

export function searchEntities(
  rawQuery: string,
  nodes: NodeModel[],
  edges: EdgeModel[]
): SearchResult[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResult[] = [];
  const nodeById = new Map(nodes.map(n => [n.id, n]));

  for (const n of nodes) {
    const title = getNodeDisplayName(n);
    const candidates: [string, string][] = [
      ['Nombre', title],
      ['Nombre completo', [n.data.identity?.givenName, n.data.identity?.familyName].filter(Boolean).join(' ')],
      ['Alias', n.data.identity?.alias || ''],
      ['Etiqueta', n.data.semanticLabel || ''],
      ['Texto', n.data.description || ''],
      ['Contexto personal', n.data.personalContext || ''],
      ['Contexto relacional', n.data.relationalContext || ''],
      ['Notas', n.data.historicalNotes || ''],
    ];

    let matchedLabel = '';
    let matchedVal = '';
    for (const [label, val] of candidates) {
      if (val && val.toLowerCase().includes(q)) {
        matchedLabel = label;
        matchedVal = val;
        break;
      }
    }

    if (matchedLabel) {
      const kindMap: Record<string, string> = {
        individual: 'Persona',
        cluster: 'Grupo',
        textAnnotation: 'Texto',
        imageAnnotation: 'Imagen',
        arrowAnnotation: 'Flecha',
      };
      results.push({
        id: n.id,
        kind: 'node',
        title,
        subtitle: kindMap[n.type] || 'Nodo',
        matchSnippet: matchedLabel !== 'Nombre' ? `${matchedLabel}: ${matchedVal.slice(0, 70)}` : undefined,
      });
    }
  }

  for (const e of edges) {
    const src = nodeById.get(e.sourceNodeId);
    const tgt = nodeById.get(e.targetNodeId);
    const srcName = src ? getNodeDisplayName(src) : 'Origen';
    const tgtName = tgt ? getNodeDisplayName(tgt) : 'Destino';
    const rel = e.semanticRelationshipType || 'Conexión';
    const notes = e.data?.contextualNotes || '';

    if (rel.toLowerCase().includes(q) || notes.toLowerCase().includes(q)) {
      results.push({
        id: e.id,
        kind: 'edge',
        title: `${rel}: ${srcName} ↔ ${tgtName}`,
        subtitle: 'Vínculo',
        matchSnippet: notes.toLowerCase().includes(q) ? `Notas: ${notes.slice(0, 70)}` : undefined,
      });
    }
  }

  return results.slice(0, 40);
}
