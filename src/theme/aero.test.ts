import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';
import { STYLES } from './theme';

const read = (name: string) => readFileSync(`src/theme/styles/${name}.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read('aero');
const tokens = (block: string) =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const raw = tokens(css.slice(0, css.indexOf('}')));
const touchStart = css.indexOf('[data-style="aero"].touch-ui {');
const touch = tokens(css.slice(touchStart, css.indexOf('}', touchStart)));

const color = (name: string): string => {
  const ref = raw[name]?.match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? color(ref) : raw[name];
};
const hexIn = (value: string) => value.match(/#[0-9a-f]{6}\b/g) ?? [];
const hex = (rgb: number[]) => '#' + rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');

/** Cada color translúcido de un `linear-gradient`, tal como se ve sobre un fondo negro. */
const overBlack = (value: string) =>
  [...value.slice(value.indexOf('linear-gradient')).matchAll(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/g)]
    .map(m => hex([1, 2, 3].map(i => Number(m[i]) * Number(m[4]))));

const INKS = ['--ink', '--muted-ink', '--accent-ink', '--danger-ink'];

describe('estética aero', () => {
  it('da valor a todos los tokens del contrato', () => {
    const dorfic = read('dorfic');
    const used = new Set(['tokens', 'index'].flatMap(f =>
      [...readFileSync(f === 'index' ? 'src/index.css' : 'src/theme/tokens.css', 'utf8').matchAll(/var\((--[\w-]+)/g)].map(m => m[1])));
    const contract = Object.keys(tokens(dorfic.slice(0, dorfic.indexOf('}')))).filter(name => used.has(name));
    expect(contract.length).toBeGreaterThan(50);
    expect(contract.filter(name => !(name in raw))).toEqual([]);
    expect(raw['--canvas']).toBe(STYLES.find(s => s.id === 'aero')!.canvas);
  });

  it('cumple AA en texto y 3:1 en bordes de campos, aro y uniones claras', () => {
    const check = (fg: string, bgs: string[], min: number) => {
      for (const bg of bgs) expect(contrastRatio(color(fg), color(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
    };
    const surfaces = ['--canvas', '--panel', '--panel-raised', '--panel-tint', '--panel-strong', '--hover', '--hover-strong', '--selected'];
    for (const ink of INKS) check(ink, surfaces, 4.5);
    check('--toast-accent', ['--toast-bg'], 4.5);
    for (const line of ['--field-line', '--ring-line', '--contour-pale', '--edge-guide']) check(line, ['--panel', '--canvas'], 3);
  });

  it('el texto sobre cristal se lee aunque haya un nodo negro detrás', () => {
    for (const [name, value] of Object.entries({ escritorio: raw['--surface-bg'], táctil: touch['--surface-bg'] })) {
      const stops = overBlack(value);
      expect(stops).toHaveLength(2);
      for (const ink of INKS) for (const bg of stops) expect(contrastRatio(color(ink), bg), `${ink}, ${name}`).toBeGreaterThanOrEqual(4.5);
    }
    // Nombres de persona y de relación
    for (const ink of ['--ink', '--muted-ink']) for (const bg of overBlack(raw['--label-bg'])) expect(contrastRatio(color(ink), bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('los rótulos de barras, cabeceras y botones se leen en todo el gradiente', () => {
    for (const name of ['--bar-bg', '--header-bg', '--button-bg', '--button-bg-hover']) {
      for (const stop of hexIn(raw[name])) expect(contrastRatio(color('--ink'), stop), name).toBeGreaterThanOrEqual(4.5);
    }
    for (const stop of [...hexIn(raw['--button-bg']), ...hexIn(raw['--button-bg-hover'])]) expect(contrastRatio(color('--danger-ink'), stop)).toBeGreaterThanOrEqual(4.5);
    // Botón principal: la franja lisa central, donde cae el rótulo
    for (const name of ['--accent-bg', '--accent-bg-hover']) {
      const linear = hexIn(raw[name].slice(raw[name].indexOf('linear-gradient')));
      for (const stop of linear.slice(1, 3)) expect(contrastRatio('#ffffff', stop), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('desenfoca solo las superficies de escritorio y nunca pinta guiones en los grupos', () => {
    expect(raw['--surface-blur']).toMatch(/^blur\(/);
    expect(touch['--surface-blur']).toBe('none');
    // Fuera del token, `backdrop-filter` solo aparece para quitarlo
    for (const [, value] of css.matchAll(/backdrop-filter:\s*([^;]+);/g)) expect(value).toBe('none');
    expect(css).toMatch(/\.group-shape \{\s*stroke-dasharray: none;/);
  });
});
