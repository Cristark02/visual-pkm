import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => /\.(css|tsx?)$/.test(f) && !f.includes('.test.'));
const read = (ext: RegExp) => files.filter(f => ext.test(f)).map(f => readFileSync(join('src', f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read(/\.css$/);
const code = read(/\.tsx?$/);

describe('tokens de las estéticas', () => {
  it('no hay tokens sin uso ni usos sin valor', () => {
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
    const used = new Set([...(css + code).matchAll(/(?:var\(|\()(--[\w-]*\w)(?![\w-]|\$)/g)].map(m => m[1]));
    // --radius-* los usa Tailwind en `rounded-*`
    expect([...defined].filter(name => !used.has(name) && !/^--radius-(xs|sm|md|lg|\dxl|xl)$/.test(name))).toEqual([]);
    // Los que faltan en el CSS llegan en línea desde un componente
    expect([...used].filter(name => !defined.has(name) && !code.includes(`'${name}'`) && !css.includes(`var(${name},`))).toEqual([]);
  });

  it('con contraste alto, las superficies con degradado reciben un fondo liso', () => {
    const forced = readFileSync('src/theme/forced-colors.css', 'utf8');
    for (const name of ['bg-surface', 'app-header', 'modal-window', 'modal-header', 'panel-header', 'console-tile', 'console-tile-accent', 'bg-accent']) {
      expect(forced).toContain(`.${name}`);
    }
    expect(forced).toContain('background: Canvas !important');
  });
});
