import { describe, it, expect } from 'vitest';
import { arrowGeometry, arrowLayers } from './arrowGeometry';

describe('arrowGeometry', () => {
  it('mantiene grosor independiente entre cola y cabeza en rayas (dashed) y puntos (dotted)', () => {
    const thinTail = arrowGeometry({ length: 200, thickness: 2, headThickness: 24, dash: 'dashed' }, 12);
    const thickTail = arrowGeometry({ length: 200, thickness: 24, headThickness: 2, dash: 'dashed' }, 12);

    expect(thinTail.dashedBodyPath).not.toBe('');
    expect(thickTail.dashedBodyPath).not.toBe('');
    expect(thinTail.dashedBodyPath).not.toEqual(thickTail.dashedBodyPath);

    const dottedThinTail = arrowGeometry({ length: 200, thickness: 2, headThickness: 20, dash: 'dotted' }, 12);
    const dottedThickTail = arrowGeometry({ length: 200, thickness: 20, headThickness: 2, dash: 'dotted' }, 12);

    expect(dottedThinTail.dottedBodyPath).not.toBe('');
    expect(dottedThinTail.dottedBodyPath).not.toEqual(dottedThickTail.dottedBodyPath);
  });

  it('usa headThickness sin copiarlo de thickness cuando se modifica thickness después', () => {
    const a = arrowLayers({ length: 180, thickness: 4, headThickness: 4, dash: 'dashed' }, 12);
    const b = arrowLayers({ length: 180, thickness: 20, headThickness: 4, dash: 'dashed' }, 12);
    // La cabeza en el extremo final debe conservar el mismo tamaño si solo cambia thickness (cola)
    expect(a.geo.heads[0].d).toBe(b.geo.heads[0].d);
  });
});
