import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';
import { VARIANTS } from './theme';

const read = (name: string) => readFileSync(`src/theme/${name}.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read('variants');
const parse = (block: string) => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
/** Valores de un bloque de variants.css sobre los de su estética. */
const tokens = (style: string, ...selectors: string[]) => {
  const base = read(`styles/${style}`);
  return selectors.reduce((all, selector) => {
    const start = css.indexOf(`${selector} {`);
    expect(start, selector).toBeGreaterThan(-1);
    return { ...all, ...parse(css.slice(start, css.indexOf('}', start))) };
  }, parse(base.slice(0, base.indexOf('}'))));
};
const color = (raw: Record<string, string>, name: string): string => {
  const ref = raw[name].match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? color(raw, ref) : raw[name];
};
const INKS = ['--ink', '--muted-ink', '--accent-ink', '--danger-ink'];

describe('variantes', () => {
  it('ninguna regla puede alcanzar a la versión por defecto ni a saas', () => {
    const extra = Object.values(VARIANTS).map(([, second]) => second.id);
    const rules = [...css.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => !s.startsWith('@'));
    expect(rules.length).toBeGreaterThan(40);
    for (const rule of rules) {
      // Los :is(...) sin variante dentro llevan comas que no separan selectores
      const flat = rule.replace(/:(?:is|not|has)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, m => (m.includes('data-variant') ? m.replaceAll(',', ' ') : ''));
      for (const selector of flat.split(',')) {
        const named = [...selector.matchAll(/\[data-variant="([\w-]+)"\]/g)].map(m => m[1]);
        expect(named.length, selector).toBeGreaterThan(0);
        for (const id of named) expect(extra).toContain(id);
      }
    }
  });

  describe('win95 pizarra', () => {
    const raw = tokens('win95', '[data-style="win95"][data-variant="slate"]');
    const check = (fg: string, bgs: string[], min: number) => {
      for (const bg of bgs) expect(contrastRatio(color(raw, fg), color(raw, bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
    };

    it('cumple AA en texto y 3:1 en bordes y aro', () => {
      expect(raw['--canvas']).toBe(VARIANTS.win95[1].canvas);
      for (const name of ['--canvas-bg', '--label-bg']) expect(raw[name]).toBe(raw['--canvas']);
      const surfaces = ['--face', '--panel', '--panel-raised', '--panel-tint', '--panel-strong', '--hover', '--hover-strong', '--selected', '--field-bg'];
      for (const ink of INKS) check(ink, surfaces, 4.5);
      check('--header-ink', ['--navy'], 4.5);
      check('--toast-accent', ['--toast-bg'], 4.5);
      check('--label-ink', ['--label-bg', '--navy'], 4.5);
      check('--edge-label-fill', ['--tip-bg'], 4.5);
      check('--field-line', ['--panel'], 3);
      check('--ring-color', ['--panel'], 3);
      // Sobre el lienzo, el aro, los tiradores y el contorno de las uniones son blancos
      for (const line of ['--frame', '--edge-casing', '--contour-pale', '--edge-guide']) check(line, ['--canvas'], 3);
      // Barra de título de los diálogos
      expect(contrastRatio('#ffffff', css.match(/\.modal-window \{\s*--navy: (#\w{6})/)![1])).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('dorfic flotante', () => {
    const raw = tokens('dorfic', '[data-style="dorfic"][data-variant="floating"]');

    it('el icono y el rótulo del dock se ven sueltos sobre el lienzo', () => {
      expect(contrastRatio(raw['--icon-ink'], raw['--canvas'])).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(raw['--ink'], raw['--canvas'])).toBeGreaterThanOrEqual(4.5);
      // Canto del icono y rótulo sobre lo más intenso de la media luna: rgba(255, 140, 26, 0.34) en #fff8ee
      expect(css).toContain('100%, rgba(255, 140, 26, 0.34)');
      expect(contrastRatio('#c2410c', '#ffd3a6')).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(raw['--ink'], '#ffd3a6')).toBeGreaterThanOrEqual(4.5);
      // Encendido
      expect(contrastRatio(color(raw, '--accent-ink'), raw['--canvas'])).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('aero transparente', () => {
    const glass = '[data-style="aero"][data-variant="glass"]';
    type RGBA = [number, number, number, number];
    /** Colores del último degradado, o del color suelto: el resto son brillos, que solo aclaran. */
    const layers = (value: string) =>
      [...value.slice(Math.max(0, value.lastIndexOf('linear-gradient'))).matchAll(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/g)].map(m => m.slice(1).map(Number) as RGBA);
    const over = (back: number[], [r, g, b, a]: RGBA) => [r, g, b].map((c, i) => c * a + back[i] * (1 - a));
    const hex = (rgb: number[]) => '#' + rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
    const BLACK = [0, 0, 0];

    it('el texto se lee con un nodo negro detrás, con ratón y en táctil', () => {
      for (const raw of [tokens('aero', glass), tokens('aero', glass, `${glass}.touch-ui`)]) {
        const check = (backs: number[][], where: string) => {
          expect(backs.length).toBeGreaterThan(0);
          for (const back of backs) for (const ink of INKS) expect(contrastRatio(raw[ink], hex(back)), `${ink} en ${where}`).toBeGreaterThanOrEqual(4.5);
        };
        const surface = layers(raw['--surface-bg']).map(c => over(BLACK, c));
        check(surface, 'paneles');
        const bar = layers(raw['--glass-bar']).map(c => over(BLACK, c));
        check(bar.flatMap(b => layers(raw['--glass-plate']).map(c => over(b, c))), 'placas de la barra');
        for (const name of ['--button-bg', '--button-bg-hover']) check(bar.flatMap(b => layers(raw[name]).map(c => over(b, c))), name);
        // Cabecera de los filtros: solo lleva el título
        for (const b of surface) for (const c of layers(raw['--header-bg'])) expect(contrastRatio(raw['--ink'], hex(over(b, c)))).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('es más transparente y más desenfocado que el sólido', () => {
      const [solid, clear] = [tokens('aero'), tokens('aero', glass)];
      const alpha = (raw: Record<string, string>) => Math.max(...layers(raw['--surface-bg']).map(c => c[3]));
      const blur = (raw: Record<string, string>) => parseFloat(raw['--surface-blur'].match(/blur\((\d+)px/)![1]);
      expect(alpha(clear)).toBeLessThan(alpha(solid));
      expect(blur(clear)).toBeGreaterThan(blur(solid));
    });

    it('sin desenfoque en táctil y opaco con transparencia reducida', () => {
      expect(tokens('aero', `${glass}.touch-ui`)['--surface-blur']).toBe('none');
      const reduced = parse(css.slice(css.indexOf('@media (prefers-reduced-transparency: reduce)'), css.indexOf('[data-style="win95"]')));
      expect(reduced['--surface-blur']).toBe('none');
      expect(Object.values(reduced).join()).not.toMatch(/rgba\(/);
      // Todo lo translúcido de la variante tiene su valor opaco. La sombra puede seguir siéndolo
      const own = css.slice(css.indexOf(`${glass} {`));
      const translucent = Object.entries(parse(own.slice(0, own.indexOf('}')))).filter(([, v]) => v.includes('rgba(')).map(([k]) => k);
      expect(translucent.filter(name => !(name in reduced) && !name.endsWith('-shadow'))).toEqual([]);
    });
  });
});
