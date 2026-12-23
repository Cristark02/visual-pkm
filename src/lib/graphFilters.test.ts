import { describe, it, expect } from 'vitest';
import { computeGraphFilters, countActiveFilters, OTHER_CATEGORY } from './graphFilters';
import { DEFAULT_TAXONOMY } from '../config/taxonomy';
import { DEFAULT_ADVANCED_FILTERS, type AdvancedFilterCriteria } from '../store/useUI';
import type { EdgeModel, NodeModel } from '../types/store';

const nodes: NodeModel[] = [
  { id: 'ana', type: 'individual', data: { identity: { givenName: 'Ana', birthDate: '1990-01-01' }, biographicalAttributes: { gender: 'Mujer' }, clusterIds: ['g1'] } },
  { id: 'luis', type: 'individual', data: { identity: { givenName: 'Luis' }, biographicalAttributes: { gender: 'Hombre' }, mediaReferences: { primaryAvatarPath: 'x.png' } } },
  { id: 'eva', type: 'individual', data: { identity: { givenName: 'Eva' }, biographicalAttributes: { gender: 'Mujer' } } },
  { id: 'solo', type: 'individual', data: { identity: { givenName: 'Solo' } } },
  { id: 'g1', type: 'cluster', data: { semanticLabel: 'G1' } },
  { id: 'g2', type: 'cluster', data: { semanticLabel: 'G2' } },
  { id: 'txt', type: 'textAnnotation', data: { description: 'nota' } },
];
const edges: EdgeModel[] = [
  { id: 'amigos', sourceNodeId: 'ana', targetNodeId: 'luis', semanticRelationshipType: 'Amigo', data: { temporalBounds: { startDate: '2000-01-01', endDate: '2010-01-01' } } },
  { id: 'otra', sourceNodeId: 'ana', targetNodeId: 'eva', semanticRelationshipType: 'Conexión' },
];
const run = (adv: Partial<AdvancedFilterCriteria> = {}, cats: string[] | null = null) => {
  const r = computeGraphFilters(nodes, edges, cats, { ...DEFAULT_ADVANCED_FILTERS, ...adv });
  return { dimmed: [...r.dimmedNodes].sort(), edges: Object.fromEntries(r.edgeStates) };
};
const allCats = DEFAULT_TAXONOMY.map(c => c.name);

describe('computeGraphFilters', () => {
  it('sin filtros no cambia nada', () => {
    expect(run()).toEqual({ dimmed: [], edges: {} });
  });

  it('filtra por categoría, con «Otros» para lo que no está en la taxonomía', () => {
    expect(run({}, ['Nivel 4: Amistad y Vínculos Elegidos'])).toEqual({ dimmed: ['eva', 'solo'], edges: { amigos: 'highlight', otra: 'dim' } });
    expect(run({}, [OTHER_CATEGORY])).toEqual({ dimmed: ['luis', 'solo'], edges: { amigos: 'dim', otra: 'highlight' } });
    expect(run({}, [...allCats, OTHER_CATEGORY])).toEqual({ dimmed: [], edges: {} });
    expect(run({}, allCats).edges.otra).toBe('dim');
    expect(run({}, []).edges).toEqual({ amigos: 'dim', otra: 'dim' });
  });

  it('los criterios personales solo atenúan personas y se combinan', () => {
    expect(run({ gender: 'Mujer' })).toEqual({ dimmed: ['luis', 'solo'], edges: { amigos: 'dim' } });
    expect(run({ gender: 'Mujer', onlyWithBirthDate: true }).dimmed).toEqual(['eva', 'luis', 'solo']);
    expect(run({ onlyWithoutPhoto: true }).dimmed).toEqual(['luis']);
    expect(run({ onlyIsolated: true }).dimmed).toEqual(['ana', 'eva', 'luis']);
  });

  it('filtra por tipo y por grupo, e ignora un grupo que ya no existe', () => {
    expect(run({ nodeType: 'cluster' }).dimmed).toEqual(['ana', 'eva', 'luis', 'solo', 'txt']);
    expect(run({ clusterId: 'g1' }).dimmed).toEqual(['eva', 'g2', 'luis', 'solo']);
    expect(run({ clusterId: 'borrado' }).dimmed).toEqual([]);
  });

  it('filtra por vigencia', () => {
    expect(run({ temporalMode: 'active' }).edges).toEqual({ amigos: 'dim', otra: 'highlight' });
    expect(run({ temporalMode: 'historical' }).edges).toEqual({ amigos: 'highlight', otra: 'dim' });
    expect(run({ temporalMode: 'atDate', atDate: '2005-06-01' }).edges).toEqual({ amigos: 'highlight', otra: 'highlight' });
    expect(run({ temporalMode: 'atDate', atDate: '1999-06-01' }).edges.amigos).toBe('dim');
  });
});

describe('countActiveFilters', () => {
  const count = (adv: Partial<AdvancedFilterCriteria> = {}, cats: string[] | null = null) =>
    countActiveFilters(nodes, edges, cats, { ...DEFAULT_ADVANCED_FILTERS, ...adv });

  it('cuenta cada criterio avanzado y las categorías como uno', () => {
    expect(count()).toBe(0);
    expect(count({ gender: 'Mujer', onlyIsolated: true, temporalMode: 'active' }, [allCats[0]])).toBe(4);
    expect(count({}, [])).toBe(1);
  });

  it('no cuenta lo que no filtra: todas las categorías o un grupo borrado', () => {
    expect(count({}, [...allCats, OTHER_CATEGORY])).toBe(0);
    expect(count({ clusterId: 'borrado' })).toBe(0);
    expect(count({ clusterId: 'g1' })).toBe(1);
  });
});
