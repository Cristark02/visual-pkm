/** Ids de los dos huecos fijos de la barra de edición: arriba del lienzo y sobre la barra de herramientas. */
export const NODE_BAR_SLOTS = { top: 'node-bar-top', bottom: 'node-bar-bottom' } as const;

/** Alto que se reserva arriba para la barra, y abajo para la barra más la de herramientas. */
const TOP_ZONE = 140;
const BOTTOM_ZONE = 240;

/**
 * Hueco que no tapa el nodo (coordenadas verticales en px dentro del lienzo).
 * `headerOverlap`: alto que tapa la cabecera cuando flota sobre el lienzo, que baja el hueco de arriba.
 * Importa al hacer clic: una barra que apareciera bajo el puntero se quedaría con el clic o el doble clic.
 */
export function pickNodeBarSlot(nodeTop: number, nodeBottom: number, canvasHeight: number, headerOverlap = 0): keyof typeof NODE_BAR_SLOTS {
  const coversTop = nodeTop < TOP_ZONE + headerOverlap && nodeBottom > headerOverlap;
  const coversBottom = nodeBottom > canvasHeight - BOTTOM_ZONE;
  return coversTop && !coversBottom ? 'bottom' : 'top';
}
