import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';
import { STYLES } from './theme';

const read = (path: string) => readFileSync(`src/${path}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read('theme/styles/win95.css');
const tokens = (source: string) =>
  Object.fromEntries([...source.slice(0, source.indexOf('}')).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const raw = tokens(css);

const color = (name: string): string => {
  const ref = raw[name].match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? color(ref) : raw[name];
};
const check = (fg: string, bgs: string[], min: number) => {
  for (const bg of bgs) expect(contrastRatio(color(fg), color(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(min);
};

describe('estética win95', () => {
  it('da valor a todos los tokens del contrato', () => {
    const used = new Set(['theme/tokens.css', 'index.css'].flatMap(f => [...read(f).matchAll(/var\((--[\w-]+)/g)].map(m => m[1])));
    const contract = Object.keys(tokens(read('theme/styles/dorfic.css'))).filter(name => used.has(name));
    expect(contract.length).toBeGreaterThan(50);
    expect(contract.filter(name => !(name in raw))).toEqual([]);
    expect(raw['--canvas']).toBe(STYLES.find(s => s.id === 'win95')!.canvas);
  });

  it('cumple AA en texto y 3:1 en bordes, aro y guías', () => {
    const surfaces = ['--face', '--panel', '--panel-raised', '--panel-tint', '--panel-strong', '--hover', '--hover-strong', '--selected'];
    for (const ink of ['--ink', '--muted-ink', '--accent-ink', '--danger-ink']) check(ink, surfaces, 4.5);
    check('--header-ink', ['--header-bg', '--bar-bg'], 4.5);
    check('--toast-accent', ['--toast-bg'], 4.5);
    check('--field-line', ['--panel'], 3);
    for (const line of ['--ring-line', '--ring-color', '--edge-guide', '--contour-pale']) check(line, ['--canvas', '--panel'], 3);
  });

  it('no deja esquinas redondas, desenfoques ni sombras difuminadas', () => {
    const radii = [...css.matchAll(/(?:--radius-[\w-]+|border-radius):\s*([^;]+);/g)].map(m => m[1]);
    expect(radii.length).toBeGreaterThan(14);
    for (const radius of radii) expect(radius).toMatch(/^0(px)?( !important)?$/);
    expect(raw['--surface-blur']).toBe('none');
    expect(css).not.toMatch(/blur\(/);
    // En cada sombra, el tercer valor es el difuminado: siempre 0
    const shadows = [...css.matchAll(/(?:box-shadow|--[\w-]*(?:shadow|bevel)[\w-]*):\s*([^;]+);/g)].flatMap(m => m[1].replace(/\([^)]*\)/g, '').split(','));
    const lengths = shadows.map(s => s.match(/-?\d+(?:px)?(?=\s|$)/g) ?? []).filter(l => l.length >= 3);
    expect(lengths.length).toBeGreaterThan(20);
    for (const l of lengths) expect(parseFloat(l[2]), l.join(' ')).toBe(0);
  });

  it('se leen los nombres y se ven los tiradores sobre el lienzo', () => {
    expect(raw['--label-bg']).toBe(raw['--canvas']);
    check('--label-ink', ['--label-bg', '--label-bg-selected'], 4.5);
    check('--edge-label-fill', ['--tip-bg'], 4.5);
    check('--navy', ['--canvas'], 3);
  });

  it('los tiradores de las flechas son cuadrados con ratón y en táctil', () => {
    const dots = [...css.matchAll(/([^{}]+\.arrow-dot) \{([^{}]*width:[^{}]*)\}/g)];
    expect(dots.map(([, selector]) => selector.includes('.touch-ui'))).toEqual([false, true]);
    for (const [, , body] of dots) expect(body).toMatch(/\brx: 0;/);
  });

  it('respeta la forma elegida: solo endereza las esquinas del cuadrado', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const shaped = rules.filter(([, selector, body]) =>
      /person-|node-tile|group-shape|cluster-|silhouette-|data-shape/.test(selector) && /(^|[\s;])(clip-path|border-radius|rx|d|points):/.test(body));
    expect(shaped).toHaveLength(2);
    for (const [, selector] of shaped) expect(selector).toContain('[data-shape="square"]');
    // La forma del grupo es su zona de clic
    for (const [, selector, body] of rules) if (selector.includes('.group-shape')) expect(body).not.toMatch(/pointer-events|display/);
  });
});
