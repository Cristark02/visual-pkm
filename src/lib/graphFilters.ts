import { DEFAULT_TAXONOMY } from '../config/taxonomy';
import type { AdvancedFilterCriteria } from '../store/useUI';
import type { EdgeModel, NodeModel } from '../types/store';
import { getEdgeTemporalState } from './temporal';

/** Categoría del panel de filtros para las relaciones que no están en la taxonomía. */
export const OTHER_CATEGORY = 'Otros';

const CATEGORY_BY_REL = new Map(
  DEFAULT_TAXONOMY.flatMap(cat => cat.relationships.map(r => [r.id.toLowerCase(), cat.name] as const))
);

export interface GraphFilterResult {
  /** Nodos atenuados. */
  dimmedNodes: Set<string>;
  /** Estado de cada arista; sin entrada = aspecto normal. */
  edgeStates: Map<string, 'dim' | 'highlight'>;
}

/** Fecha con la que se evalúa la vigencia de las relaciones (undefined = hoy). */
export function filterRefDate(adv: AdvancedFilterCriteria): string | undefined {
  return adv.temporalMode === 'atDate' && adv.atDate ? adv.atDate : undefined;
}

const categoryOf = (e: EdgeModel) =>
  CATEGORY_BY_REL.get((e.semanticRelationshipType || '').toLowerCase()) ?? OTHER_CATEGORY;

/** Con todas las categorías marcadas no se filtra nada. */
function isCategoryFilterOn(edges: EdgeModel[], categories: string[] | null): categories is string[] {
  return categories !== null && !(
    DEFAULT_TAXONOMY.every(cat => categories.includes(cat.name)) &&
    (categories.includes(OTHER_CATEGORY) || !edges.some(e => categoryOf(e) === OTHER_CATEGORY))
  );
}

/** Grupo por el que se filtra; si se ha borrado, el criterio deja de aplicarse. */
function activeClusterId(nodes: NodeModel[], adv: AdvancedFilterCriteria): string {
  return adv.clusterId && nodes.some(n => n.id === adv.clusterId && n.type === 'cluster') ? adv.clusterId : '';
}

/** Número de criterios avanzados en uso. */
export function countAdvancedFilters(nodes: NodeModel[], adv: AdvancedFilterCriteria): number {
  return [
    adv.gender, activeClusterId(nodes, adv), adv.nodeType,
    adv.onlyWithoutPhoto, adv.onlyIsolated, adv.onlyWithBirthDate,
    adv.temporalMode !== 'all',
  ].filter(Boolean).length;
}

/** Número de filtros en uso; las categorías de relación cuentan como uno. */
export function countActiveFilters(
  nodes: NodeModel[],
  edges: EdgeModel[],
  categories: string[] | null,
  adv: AdvancedFilterCriteria
): number {
  return countAdvancedFilters(nodes, adv) + (isCategoryFilterOn(edges, categories) ? 1 : 0);
}

/**
 * Combina (Y lógico) el filtro por categorías con los filtros avanzados.
 * Los criterios personales (género, foto, fecha, relaciones) solo afectan a personas;
 * el de grupo, a personas y grupos; y el de tipo, a todos los elementos.
 */
export function computeGraphFilters(
  nodes: NodeModel[],
  edges: EdgeModel[],
  categories: string[] | null,
  adv: AdvancedFilterCriteria
): GraphFilterResult {
  const refDate = filterRefDate(adv);
  const categoryFilterOn = isCategoryFilterOn(edges, categories);
  const edgeFilterOn = categoryFilterOn || adv.temporalMode !== 'all';

  const edgeMatches = (e: EdgeModel) => {
    if (categoryFilterOn && !categories!.includes(categoryOf(e))) return false;
    if (adv.temporalMode === 'all') return true;
    const state = getEdgeTemporalState(e, refDate);
    return adv.temporalMode === 'historical' ? state === 'expired' : state === 'active';
  };

  const matchingEdges = new Set<string>();
  const connected = new Set<string>();
  for (const e of edges) {
    if (!edgeMatches(e)) continue;
    matchingEdges.add(e.id);
    connected.add(e.sourceNodeId);
    connected.add(e.targetNodeId);
  }

  const clusterId = activeClusterId(nodes, adv);

  const nodeMatches = (n: NodeModel) => {
    if (adv.nodeType && n.type !== adv.nodeType) return false;
    if (n.type === 'cluster') return !clusterId || n.id === clusterId;
    if (n.type !== 'individual') return true;
    if (clusterId && !n.data.clusterIds?.includes(clusterId)) return false;
    if (adv.gender && n.data.biographicalAttributes?.gender !== adv.gender) return false;
    if (adv.onlyWithoutPhoto && n.data.mediaReferences?.primaryAvatarPath) return false;
    if (adv.onlyWithBirthDate && !n.data.identity?.birthDate) return false;
    if (adv.onlyIsolated) return !connected.has(n.id);
    return !edgeFilterOn || connected.has(n.id);
  };

  const dimmedNodes = new Set(nodes.filter(n => !nodeMatches(n)).map(n => n.id));

  const edgeStates = new Map<string, 'dim' | 'highlight'>();
  for (const e of edges) {
    if (!matchingEdges.has(e.id) || dimmedNodes.has(e.sourceNodeId) || dimmedNodes.has(e.targetNodeId)) {
      edgeStates.set(e.id, 'dim');
    } else if (edgeFilterOn) {
      edgeStates.set(e.id, 'highlight');
    }
  }
  return { dimmedNodes, edgeStates };
}
