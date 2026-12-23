import type { EdgeModel } from '../types/store';

export type EdgeTemporalState = 'active' | 'expired' | 'future';

/**
 * Evalúa si una relación está activa, caducada o aún no comenzada en la fecha dada (YYYY-MM-DD).
 */
export function getEdgeTemporalState(edge: EdgeModel, refDateStr?: string): EdgeTemporalState {
  const bounds = edge.data?.temporalBounds;
  if (!bounds) return 'active';
  const ref = refDateStr || new Date().toISOString().slice(0, 10);
  if (bounds.startDate && bounds.startDate > ref) return 'future';
  if (bounds.endDate && bounds.endDate < ref) return 'expired';
  return 'active';
}

export function isEdgeActiveAt(edge: EdgeModel, refDateStr?: string): boolean {
  return getEdgeTemporalState(edge, refDateStr) === 'active';
}
