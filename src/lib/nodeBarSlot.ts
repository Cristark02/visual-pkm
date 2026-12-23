/** Ids de los dos huecos fijos de la barra de edición: arriba del lienzo y sobre la barra de herramientas. */
export const NODE_BAR_SLOTS = { top: 'node-bar-top', bottom: 'node-bar-bottom' } as const;

/** Alto que se reserva arriba para la barra, y abajo para la barra más la de herramientas. */
const TOP_ZONE = 140;
const BOTTOM_ZONE = 240;

/**
 * Hueco que no tapa el nodo (coordenadas verticales en px dentro del lienzo).
 * Importa al hacer clic: una barra que apareciera bajo el puntero se quedaría con el clic o el doble clic.
 */
export function pickNodeBarSlot(nodeTop: number, nodeBottom: number, canvasHeight: number): keyof typeof NODE_BAR_SLOTS {
  const coversTop = nodeTop < TOP_ZONE && nodeBottom > 0;
  const coversBottom = nodeBottom > canvasHeight - BOTTOM_ZONE;
  return coversTop && !coversBottom ? 'bottom' : 'top';
}
