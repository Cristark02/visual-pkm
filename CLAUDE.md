# Reglas de VisualPKm (piloto automático)

- Rama local de trabajo: `experimental` (antes `feature/issue-1-improvements`). NUNCA ejecutes `git push` sin mi permiso explícito.
- Al empezar cada sesión, lee `CLAUDE.md`, `PROGRESO.md` y `docs/ISSUES_GITHUB.md` y coge únicamente el siguiente bloque pendiente de la cola de prioridad.
- Al terminar CADA bloque o cambio importante:
  1. Ejecuta `npx tsc -b` y `npx vitest run`. Si algo falla, arréglalo antes de seguir.
  2. Ejecuta `git status` y actualiza `PROGRESO.md` marcando el estado real (Hecho / Parcial / Pendiente) y qué archivos se tocaron.
  3. Haz un `git commit` local descriptivo.
  4. Indícame brevemente qué has terminado y si conviene ejecutar `/clear` antes del siguiente bloque.

# Cola de prioridad (en este orden exacto)

1. Conectar en `src/App.tsx`: `useAutosaveDocument()`, `useUI.saveStatus` en cabecera, `lastSelfSaveAt` en polling de hot reload y restauración con `loadRecoverySnapshot()`.
2. Conectar en `src/App.tsx` y `src/components/GraphCanvas.tsx`: montar `<SearchModal />`, `<SelectionToolbar />`, atajos de teclado (`Ctrl/Cmd+K/C/V/D`, `Escape`), `useUI.advancedFilters` y `getEdgeTemporalState`.
3. Cerrar Fase 4 visual siguiendo `docs/DISENO_DORFIC.md` (lectura obligatoria antes de tocar estilos: dirección visual, rendimiento y accesibilidad). Una subtarea cada vez, en este orden:
   - 3a: tokens y lienzo (`src/theme/tokens.css`, `src/index.css`, `.graph-canvas` / `.canvas-dot-grid` y `<Background>` en `src/components/GraphCanvas.tsx`).
   - 3b: `src/App.tsx`, cabeceras y modales.
   - 3c: `Toolbar.tsx`, `SelectionToolbar.tsx`, `Dock.tsx`, `Sidebar.tsx` y filtros.
   - 3d: nodos de `src/components/nodes/` y limpieza de `src/App.css`.
4. Fase 2 pendiente (una subtarea cada vez): `ClusterNode` / `ImageAnnotationNode` con `useInteraction`, quitar `storeNodes.find` lineales en `GraphCanvas.tsx` y eliminar `@reactflow/node-resizer` sin uso.
5. Fase 5.1 (solo al final): montar `<GoogleDriveModal />` en `src/App.tsx`.
6. Fase 6: Modo Cronología (pendiente, sin implementar aún; no empezar hasta cerrar los bloques anteriores). Lectura obligatoria: `docs/IDEA_CRONOLOGIA.md`.
