import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';
import { DEFAULT_THEME, PALETTES, PALETTE_KEY, STYLES, STYLE_KEY, VARIANTS, applyTheme, readTheme, variantKey, type Theme, type VariantStyle } from './theme';
import { useTheme } from './useTheme';
import { useStore } from '../store/useStore';

const root = document.documentElement;
const inlineScript = indexHtml.match(/<script>([\s\S]*?)<\/script>/)![1];

const applied = () => ({
  style: root.dataset.style,
  palette: root.dataset.palette,
  variant: root.dataset.variant,
  scheme: root.style.colorScheme,
  color: document.querySelector('meta[name="theme-color"]')!.getAttribute('content'),
});
const reset = () => {
  delete root.dataset.style;
  delete root.dataset.palette;
  delete root.dataset.variant;
  root.removeAttribute('style');
  document.head.innerHTML = '<meta name="theme-color" content="">';
};
const runInline = () => { reset(); new Function(inlineScript)(); return applied(); };
const runModule = () => { reset(); applyTheme(readTheme()); return applied(); };

describe('tema', () => {
  beforeEach(() => { localStorage.clear(); reset(); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('sin nada guardado, con valores desconocidos o no disponibles usa los de por defecto', () => {
    expect(readTheme()).toEqual(DEFAULT_THEME);
    for (const bad of ['', 'nope', 'toString', '__proto__', ...STYLES.filter(s => !s.available).map(s => s.id)]) {
      localStorage.setItem(STYLE_KEY, bad);
      localStorage.setItem(PALETTE_KEY, bad);
      for (const s of Object.keys(VARIANTS)) localStorage.setItem(variantKey(s as VariantStyle), bad);
      expect(readTheme()).toEqual(DEFAULT_THEME);
    }
  });

  it('recuerda la elección y la aplica a <html> sin tocar el mapa', () => {
    const before = useStore.getState();
    useTheme.getState().setTheme({ palette: 'dark' });
    expect(readTheme()).toEqual({ ...DEFAULT_THEME, palette: 'dark' });
    // La paleta se recuerda, pero solo actúa con saas
    expect(applied()).toEqual({ style: 'dorfic', palette: 'dark', variant: 'solid', scheme: 'light', color: '#fff8ee' });
    useTheme.getState().setTheme({ style: 'saas' });
    expect(applied()).toMatchObject({ style: 'saas', palette: 'dark', variant: undefined, scheme: 'dark' });
    expect(useStore.getState()).toBe(before);
    useTheme.getState().setTheme(DEFAULT_THEME);
  });

  it('con localStorage bloqueado no falla y la elección dura la sesión', () => {
    const blocked = () => { throw new DOMException('bloqueado', 'SecurityError'); };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(readTheme()).toEqual(DEFAULT_THEME);
    expect(runInline()).toEqual(runModule());
    useTheme.getState().setTheme({ palette: 'dark' });
    expect(root.dataset.palette).toBe('dark');
    useTheme.getState().setTheme(DEFAULT_THEME);
  });

  it('el script de index.html aplica lo mismo que theme.ts', () => {
    const styles = [null, 'nope', 'toString', ...STYLES.map(s => s.id)];
    const palettes = [null, 'nope', 'toString', ...PALETTES.map(p => p.id)];
    for (const style of styles) {
      for (const palette of palettes) {
        localStorage.clear();
        if (style !== null) localStorage.setItem(STYLE_KEY, style);
        if (palette !== null) localStorage.setItem(PALETTE_KEY, palette);
        expect(runInline(), `${style} / ${palette}`).toEqual(runModule());
      }
    }
  });

  it('la variante también se aplica igual en index.html, y es propia de cada estética', () => {
    for (const style of Object.keys(VARIANTS) as VariantStyle[]) {
      expect(VARIANTS[style][0].id).toBe(DEFAULT_THEME.variants[style]);
      for (const variant of [null, 'nope', 'toString', ...VARIANTS[style].map(v => v.id)]) {
        localStorage.clear();
        localStorage.setItem(STYLE_KEY, style);
        if (variant !== null) localStorage.setItem(variantKey(style), variant);
        const known = VARIANTS[style].find(v => v.id === variant) ?? VARIANTS[style][0];
        expect(runInline(), `${style} / ${variant}`).toEqual(runModule());
        expect(applied()).toMatchObject({ variant: known.id, color: known.canvas });
      }
    }
  });

  it('sin paleta guardada sigue al sistema; después manda la elección', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(readTheme()).toEqual({ ...DEFAULT_THEME, palette: 'dark' });
    expect(runInline()).toEqual(runModule());
    localStorage.setItem(PALETTE_KEY, 'light');
    expect(readTheme().palette).toBe('light');
    expect(runInline()).toEqual(runModule());
  });

  it('el script de index.html conoce los colores de cada paleta', () => {
    for (const { id, scheme, canvas } of PALETTES) {
      expect(inlineScript).toContain(`'${id}': ['${scheme}', '${canvas}']`);
    }
    const theme: Theme = { ...DEFAULT_THEME, style: 'saas' };
    applyTheme(theme);
    expect(applied().color).toBe(PALETTES[0].canvas);
  });
});
