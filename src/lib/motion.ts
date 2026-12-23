/** Duración de un movimiento de cámara: 0 (salto directo) si el sistema pide reducir el movimiento. */
export function cameraDuration(ms: number): number {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}
