import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createZoomVariable } from './zoomVariable';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it('durante el zoom solo escribe en los tiradores y al parar en el contenedor', () => {
  const root = document.createElement('div');
  root.innerHTML = '<div class="nodo"><div class="rz-handle"></div></div>';
  const handle = root.querySelector<HTMLElement>('.rz-handle')!;
  const read = (el: HTMLElement) => el.style.getPropertyValue('--rf-zoom');
  const variable = createZoomVariable(root);

  variable.update(1);
  expect(read(root)).toBe('1');

  variable.update(2);
  expect(read(root)).toBe('1');
  expect(read(handle)).toBe('2');

  vi.advanceTimersByTime(200);
  expect(read(root)).toBe('2');
  expect(read(handle)).toBe('');
});
