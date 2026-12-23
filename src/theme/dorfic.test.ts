import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';

const css = readFileSync('src/theme/styles/dorfic.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const root = css.slice(0, css.indexOf('}'));
const raw = Object.fromEntries([...root.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));

/** Valor #rrggbb de un token, siguiendo las referencias a otros. */
const color = (name: string): string => {
  const ref = raw[name]?.match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? color(ref) : raw[name];
};
const colorsIn = (name: string) => raw[name].match(/#[0-9a-f]{6}\b/g) ?? [];
const white = '#ffffff';

describe('estética dorfic', () => {
  it('cumple AA en texto y 3:1 en bordes de campos, aro y uniones', () => {
    const check = (fg: string, bgs: string[], min: number) => {
      for (const bg of bgs) expect(contrastRatio(color(fg), color(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
    };
    const surfaces = ['--canvas', '--panel', '--panel-raised', '--panel-tint', '--panel-strong', '--hover', '--hover-strong', '--selected'];
    for (const ink of ['--ink', '--muted-ink', '--accent-ink', '--danger-ink']) check(ink, surfaces, 4.5);
    check('--toast-accent', ['--toast-bg'], 4.5);
    for (const line of ['--field-line', '--ring-line', '--edge-rim']) check(line, ['--panel', '--canvas'], 3);
  });

  it('el texto blanco cae sobre un naranja en el que se lee', () => {
    expect(contrastRatio(white, color('--slot'))).toBeGreaterThanOrEqual(4.5);
    // Botón principal: la franja lisa central (paradas 3 y 4), con rótulo pequeño
    for (const name of ['--accent-bg', '--accent-bg-hover']) {
      for (const stop of colorsIn(name).slice(2, 4)) expect(contrastRatio(white, stop), name).toBeGreaterThanOrEqual(4.5);
    }
    // Cabeceras y títulos de grupo: solo rótulos grandes en negrita (3:1)
    for (const stop of colorsIn('--plastic').slice(2)) expect(contrastRatio(white, stop)).toBeGreaterThanOrEqual(3);
  });

  it('no usa cristal: es de aero', () => {
    expect(raw['--surface-blur']).toBe('none');
    expect(css).not.toContain('backdrop-filter');
  });
});
