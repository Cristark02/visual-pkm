/** Elementos cuyo tamaño compensa el zoom con `--rf-zoom` (sus hijos la heredan). */
const ZOOM_SIZED = '.rz-handle, .arrow-handle, .node-bar-gap, .node-bar-bridge';
const SETTLE_MS = 150;

/**
 * Mantiene `--rf-zoom` al día. Escribirla en el contenedor recalcula el estilo de todos los nodos,
 * así que durante el gesto solo se escribe en los elementos que la usan y, al parar, en el contenedor.
 */
export function createZoomVariable(root: HTMLElement) {
  let current: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const touched = new Set<HTMLElement | SVGElement>();

  const settle = () => {
    if (current !== null) root.style.setProperty('--rf-zoom', current);
    touched.forEach(el => el.style.removeProperty('--rf-zoom'));
    touched.clear();
  };

  return {
    update(zoom: number) {
      const value = String(Math.max(zoom, 0.05));
      if (value === current) return;
      const first = current === null;
      current = value;
      if (first) { settle(); return; }
      root.querySelectorAll<HTMLElement | SVGElement>(ZOOM_SIZED).forEach(el => {
        el.style.setProperty('--rf-zoom', value);
        touched.add(el);
      });
      clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_MS);
    },
    dispose() {
      clearTimeout(timer);
      settle();
    },
  };
}
