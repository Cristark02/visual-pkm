import { describe, it, expect } from 'vitest';
import { normalizeDocument } from './documentMigration';

describe('normalizeDocument', () => {
  it('genera un documento válido a partir de datos nulos o vacíos', () => {
    const doc = normalizeDocument(null);
    expect(doc.documentVersion).toBe('1.0.0');
    expect(doc.nodes).toEqual([]);
    expect(doc.edges).toEqual([]);
    expect(doc.metadata.vaultOwner).toBe('Usuario');
  });

  it('migra dateOfBirth y biographicalAttributes.birthDate a la propiedad canónica identity.birthDate', () => {
    const legacy = {
      nodes: [
        {
          id: 'p1',
          type: 'individual',
          position: { x: 50, y: 50 },
          data: {
            identity: { givenName: 'Carlos' },
            dateOfBirth: '1990-05-15',
            biographicalAttributes: { gender: 'Hombre', birthDate: '1990-05-15' },
          },
        },
      ],
      edges: [],
    };
    const doc = normalizeDocument(legacy);
    const n = doc.nodes[0];
    expect(n.data.identity?.birthDate).toBe('1990-05-15');
    expect((n.data as any).dateOfBirth).toBeUndefined();
    expect((n.data as any).birthDate).toBeUndefined();
    expect(n.data.biographicalAttributes?.birthDate).toBeUndefined();
    expect(n.data.biographicalAttributes?.gender).toBe('Hombre');
  });

  it('inyecta visualPosition y visualDimensions ausentes', () => {
    const raw = {
      nodes: [
        { id: 'c1', type: 'cluster', position: { x: 100, y: 200 }, data: {} },
        { id: 'i1', type: 'individual', position: { x: 10, y: 20 }, data: {} },
      ],
      edges: [],
    };
    const doc = normalizeDocument(raw);
    expect(doc.nodes[0].data.visualPosition).toEqual({ x: 100, y: 200 });
    expect(doc.nodes[0].data.visualDimensions).toEqual({ width: 800, height: 800 });
    expect(doc.nodes[1].data.visualPosition).toEqual({ x: 10, y: 20 });
    expect(doc.nodes[1].data.visualDimensions).toEqual({ width: 80, height: 80 });
  });

  it('inicializa headThickness en flechas heredadas sin headThickness', () => {
    const raw = {
      nodes: [
        { id: 'a1', type: 'arrowAnnotation', data: { arrowStyle: { thickness: 12, dash: 'dashed' } } },
      ],
      edges: [],
    };
    const doc = normalizeDocument(raw);
    expect(doc.nodes[0].data.arrowStyle?.thickness).toBe(12);
    expect(doc.nodes[0].data.arrowStyle?.headThickness).toBe(12);
  });

  it('filtra aristas sin origen o destino o huérfanas', () => {
    const raw = {
      nodes: [
        { id: 'n1', type: 'individual', data: {} },
        { id: 'n2', type: 'individual', data: {} },
      ],
      edges: [
        { id: 'e1', sourceNodeId: 'n1', targetNodeId: 'n2' },
        { id: 'e2', sourceNodeId: '', targetNodeId: 'n2' },
        { id: 'e3', sourceNodeId: 'n1', targetNodeId: 'ghost' },
      ],
    };
    const doc = normalizeDocument(raw);
    expect(doc.edges.length).toBe(1);
    expect(doc.edges[0].id).toBe('e1');
  });
});
