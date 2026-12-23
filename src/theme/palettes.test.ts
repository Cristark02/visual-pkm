import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';
import { PALETTES } from './theme';

const css = (file: string) => readFileSync(`src/theme/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Tokens del primer bloque con ese selector exacto. */
const tokens = (source: string, selector: string): Record<string, string> => {
  const start = source.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  const body = source.slice(start, source.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
};

const saas = tokens(css('styles/saas.css'), '[data-style="saas"]');
const palettes = PALETTES.map(p => ({ ...p, colors: tokens(css('palettes.css'), `[data-style="saas"][data-palette="${p.id}"]`) }));

describe.each(palettes)('paleta $id', ({ canvas, colors }) => {
  it('da valor, junto a saas.css, a todos los tokens comunes', () => {
    // Los primeros de dorfic.css, hasta "Superficies", son internos de esa estética
    const names = Object.keys(tokens(css('styles/dorfic.css'), '[data-style="dorfic"]'));
    const common = names.slice(names.indexOf('--canvas'));
    expect(common.length).toBeGreaterThan(50);
    expect(common.filter(name => !(name in saas) && !(name in colors))).toEqual([]);
    expect(Object.keys(colors).sort()).toEqual(Object.keys(palettes[0].colors).sort());
    expect(colors['--canvas']).toBe(canvas);
  });

  it('cumple AA en texto y 3:1 en bordes de campos y aros', () => {
    const check = (fg: string, bgs: string[], min: number) => {
      for (const bg of bgs) {
        expect(contrastRatio(colors[fg], colors[bg]), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
      }
    };
    const surfaces = ['--canvas', '--panel', '--panel-raised', '--panel-tint', '--panel-strong', '--hover', '--hover-strong', '--selected'];
    for (const ink of ['--ink', '--muted-ink', '--accent-ink', '--danger-ink']) check(ink, surfaces, 4.5);
    check('--on-accent', ['--accent', '--accent-hover', '--accent-ink'], 4.5);
    check('--toast-accent', ['--toast-bg'], 4.5);
    check('--field-line', ['--panel', '--canvas'], 3);
    check('--ring-color', ['--panel', '--canvas'], 3);
    check('--ring-line', ['--panel', '--canvas'], 3);
  });
});
