import { afterEach, describe, expect, it, vi } from 'vitest';
import { cameraDuration } from './motion';

const stubReducedMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('prefers-reduced-motion: reduce') }));

describe('cameraDuration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('conserva la duración si no se pide reducir el movimiento', () => {
    stubReducedMotion(false);
    expect(cameraDuration(350)).toBe(350);
  });

  it('salta sin animación con movimiento reducido', () => {
    stubReducedMotion(true);
    expect(cameraDuration(350)).toBe(0);
  });
});
