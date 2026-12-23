import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_TAXONOMY } from '../config/taxonomy';
import { colorTone, contrastRatio } from '../lib/contrast';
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

const relationColors = DEFAULT_TAXONOMY.flatMap(level => level.relationships.map(r => r.color));

describe.each(palettes)('paleta $id', ({ scheme, canvas, panel, accent, colors }) => {
  it('da valor, junto a saas.css, a todos los tokens comunes', () => {
    // Los primeros de dorfic.css, hasta "Superficies", son internos de esa estética
    const names = Object.keys(tokens(css('styles/dorfic.css'), '[data-style="dorfic"]'));
    const common = names.slice(names.indexOf('--canvas'));
    expect(common.length).toBeGreaterThan(50);
    expect(common.filter(name => !(name in saas) && !(name in colors))).toEqual([]);
    expect(Object.keys(colors).sort()).toEqual(Object.keys(palettes[0].colors).sort());
    expect([colors['--canvas'], colors['--panel'], colors['--accent']]).toEqual([canvas, panel, accent]);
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
    expect(contrastRatio('#ffffff', colors['--toast-bg'])).toBeGreaterThanOrEqual(4.5); // --on-dark
    check('--field-line', ['--panel', '--canvas'], 3);
    check('--ring-color', ['--panel', '--canvas'], 3);
    check('--ring-line', ['--panel', '--canvas'], 3);
  });

  it('todo color de relación o gris destaca sobre el lienzo, por sí solo o por su contorno', () => {
    const lost = scheme === 'dark' ? 'deep' : 'pale';
    expect(contrastRatio(colors[`--contour-${lost}`], canvas)).toBeGreaterThanOrEqual(3);
    const grays = Array.from({ length: 256 }, (_, i) => '#' + i.toString(16).padStart(2, '0').repeat(3));
    const failing = [...relationColors, ...grays].filter(c => colorTone(c) !== lost && contrastRatio(c, canvas) < 3);
    expect(failing).toEqual([]);
  });
});
