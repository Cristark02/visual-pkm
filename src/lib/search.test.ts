import { describe, it, expect } from 'vitest';
import { searchEntities } from './search';
import type { NodeModel, EdgeModel } from '../types/store';

describe('searchEntities', () => {
  const nodes: NodeModel[] = [
    {
      id: 'p1',
      type: 'individual',
      data: {
        identity: { givenName: 'Lucía', familyName: 'Gómez', alias: 'Lu' },
        personalContext: 'Trabaja en diseño gráfico en Valencia',
      },
    },
    {
      id: 'c1',
      type: 'cluster',
      data: { semanticLabel: 'Universidad', description: 'Compañeros de carrera' },
    },
    {
      id: 't1',
      type: 'textAnnotation',
      data: { description: 'Recordar aniversario en octubre' },
    },
  ];
  const edges: EdgeModel[] = [
    {
      id: 'e1',
      sourceNodeId: 'p1',
      targetNodeId: 'c1',
      semanticRelationshipType: 'Mentor',
      data: { contextualNotes: 'Proyecto final de máster' },
    },
  ];

  it('encuentra personas por nombre, alias o contexto personal', () => {
    expect(searchEntities('lucía', nodes, edges).map(r => r.id)).toContain('p1');
    expect(searchEntities('valencia', nodes, edges).map(r => r.id)).toContain('p1');
  });

  it('encuentra grupos, textos y relaciones', () => {
    expect(searchEntities('universidad', nodes, edges).map(r => r.id)).toContain('c1');
    expect(searchEntities('aniversario', nodes, edges).map(r => r.id)).toContain('t1');
    expect(searchEntities('máster', nodes, edges).map(r => r.id)).toContain('e1');
  });
});
