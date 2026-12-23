import { describe, it, expect, beforeEach } from 'vitest';
import { escapeXml, computeRotatedBounds, buildExportSvg } from './pdfExporter';
import { useStore } from '../store/useStore';

describe('pdfExporter', () => {
  beforeEach(() => {
    useStore.getState().clearDocument();
    document.body.innerHTML = '';
  });

  it('escapa caracteres XML peligrosos en nombres y etiquetas', () => {
    expect(escapeXml('A & B <tag> "c" \'d\'')).toBe('A &amp; B &lt;tag&gt; &quot;c&quot; &apos;d&apos;');
  });

  it('calcula correctamente el bounding box de elementos rotados 45°', () => {
    const rb = computeRotatedBounds(0, 0, 100, 100, 45);
    expect(rb.minX).toBeLessThan(0);
    expect(rb.maxX).toBeGreaterThan(100);
    expect(rb.minY).toBeLessThan(0);
    expect(rb.maxY).toBeGreaterThan(100);
  });

  it('maneja un lienzo vacío sin producir NaN/Infinity en el viewBox', async () => {
    document.body.innerHTML = '<div class="react-flow__pane"></div>';
    const res = await buildExportSvg();
    expect(res).not.toBeNull();
    expect(res!.totalWidth).toBeGreaterThanOrEqual(800);
    expect(res!.totalHeight).toBeGreaterThanOrEqual(600);
    expect(res!.svgString).not.toContain('Infinity');
    expect(res!.svgString).not.toContain('NaN');
  });
});
