import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { countActiveFilters } from '../lib/graphFilters';

export const FILTER_PANEL_ID = 'panel-filtros';
/** Botón que abre el panel (en Toolbar o Dock, nunca los dos a la vez): recibe el foco al cerrarlo. */
export const FILTER_TOGGLE_ID = 'boton-filtros';

/** Número de filtros en uso, para indicarlo en el botón que abre el panel. */
export function useActiveFilterCount(): number {
  const adv = useUI(s => s.advancedFilters);
  return useStore(s => countActiveFilters(s.nodes, s.edges, s.activeFilterCategories, adv));
}
