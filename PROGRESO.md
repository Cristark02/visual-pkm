# Progreso de VisualPKm (`experimental`, antes `feature/issue-1-improvements`)

Estado real verificado en local sobre el commit `75991e9` (`wip: progreso parcial de VisualPKm antes de pasar a claude code`).

> **Nota de compilación actual (`npx tsc -b`):** exit code 0. Corregidos los 2 errores de TypeScript que bloqueaban la compilación:
> - `src/App.tsx`: `TS18047` corregido (el handle se captura en la constante `fileHandle` dentro del efecto de hot reload).
> - `src/components/SearchModal.tsx`: `TS2339` corregido (`results` tipado como `SearchResult[]`).

---

## Fase 1: Seguridad de Datos y Estabilización Crítica

### Fase 1.1 (CI/CD): `.github/workflows/deploy.yml`
- **Estado:** Hecho
- **Lo que ya está hecho:** Modificado `.github/workflows/deploy.yml` (líneas 4-5) para limitar el disparador `push` únicamente a `branches: [ main, master ]`, evitando que las ramas `feature/**` sobrescriban el entorno público `github-pages`.
- **Cambio (2026-12-23):** a petición del usuario, `feature/issue-1-improvements` se añade a `on.push.branches` y también despliega en `github-pages`; comparte sitio con `main`, así que queda publicado el último push de cualquiera de las dos.
- **Lo que falta o quedó a medias:** Nada para el flujo de producción; si se quisieran previews en ramas `feature/**`, haría falta un workflow independiente en otro entorno.

### Fase 1.2 (Migración y validación): `normalizeDocument` en `src/store/useStore.ts` / `src/lib/fsManager.ts` / `src/types/store.ts`
- **Estado:** Parcial
- **Lo que ya está hecho:** Creado `src/lib/documentMigration.ts` con `normalizeDocument(raw)` (y tests en `src/lib/documentMigration.test.ts`). Migra `dateOfBirth`, `birthDate` raíz y `biographicalAttributes.birthDate` a la propiedad canónica `identity.birthDate`, inyecta `visualPosition` y `visualDimensions` ausentes, inicializa `arrowStyle.headThickness` en flechas heredadas y filtra aristas huérfanas o sin origen/destino. Se invocó en `parseDocument` (`src/lib/fsManager.ts`), en `loadDocument` (`src/store/useStore.ts`) y en `loadRecoverySnapshot` (`src/lib/recovery.ts`). En `src/types/store.ts` se eliminó `birthDate` de `biographicalAttributes` para dejar `IdentityData.birthDate` como única fuente.
- **Lo que falta o quedó a medias:** En `src/App.tsx` (líneas 193-195), la carga de `.zip` sigue haciendo `JSON.parse(stateText)` y pasando el objeto a `loadDocument(stateData)` (que sí llama a `normalizeDocument`, aunque falta integrar el manejo de errores tipados de `src/lib/errors.ts` y tests de integración para importación de ZIP antiguos). Tampoco migra rutas locales de imágenes (`media/...`) cuando se abre un JSON sin carpeta workspace asociada.

### Fase 1.3 (Autoguardado): `currentFileHandle` y `hasUnsavedChanges` en `src/lib/fsManager.ts`, `src/store/useStore.ts` y `src/App.tsx`
- **Estado:** Hecho (bloque 1 de la cola, 2026-12-23)
- **Lo que ya está hecho:**
  - En `src/lib/fsManager.ts`: asignados `currentFileHandle` y `currentDirHandle` al abrir JSON (`openDocument`) o carpeta (`openWorkspace`), añadida función `resetFileHandles()`, tipados `FileHandle` y `DirectoryHandle`, comprobación de permisos (`ensureWritePermission` con `queryPermission`/`requestPermission`), actualización automática de `metadata.lastModifiedTimestamp`, retorno tipado `SaveResult` (`{ ok, error, code }`) y marca temporal `lastSelfSaveAt`.
  - En `src/store/useStore.ts`: añadidos `hasUnsavedChanges` y `markSaved()`.
  - En `src/App.tsx`: `beforeunload` ahora comprueba `hasUnsavedChanges`, `handleCreateNew` y `forceClose` llaman a `resetFileHandles()`, `handleExportZIP` llama a `markSaved()`, y el hot reload usa `setTimeout` recursivo comprobando `hasUnsavedChanges` antes de recargar.
  - Creados `src/hooks/useAutosave.ts` (`useAutosaveDocument`) y `src/lib/recovery.ts` (`saveRecoverySnapshot`, `loadRecoverySnapshot`, `discardRecoverySnapshot`).
  - Conectado en `src/App.tsx`: `useAutosaveDocument()`, estado de guardado en ambas cabeceras (`src/components/SaveStatusBadge.tsx`, con reintento en caso de error), aviso para restaurar o descartar `loadRecoverySnapshot()` en la pantalla inicial y `lastSelfSaveAt` en el hot reload para no recargar por guardados propios.
  - Corregido en `src/hooks/useAutosave.ts`: lo editado durante una escritura ya no se marca como guardado, y las escrituras van en cola.
  - Corregido en `src/lib/fsManager.ts`: cada guardado fija su archivo de destino al empezar, y un archivo inválido ya no queda como destino.
  - Corregido en `src/store/useStore.ts`: mover, redimensionar o rotar (`{ history: false }`) ahora marca el documento como modificado. Los ajustes automáticos usan `{ dirty: false }` (`TextAnnotationNode.tsx`).
  - Tests en `src/hooks/useAutosave.test.ts`. Comprobado también en Chrome de escritorio: guardado al arrastrar, hot reload externo y recuperación.
- **Lo que falta o quedó a medias:** Probar en móvil. Si el archivo cambia por fuera mientras hay cambios locales, se conserva la versión local y el autoguardado sobrescribe la externa, sin avisar. La copia de recuperación no se crea por encima de 3,5 millones de caracteres (la cabecera lo indica en el aviso de "Sin guardar").

### Fase 1.4 (Memoria Blobs): `clearMediaCache` / `URL.createObjectURL` en `src/lib/mediaResolver.ts` y `src/lib/useMedia.ts`
- **Estado:** Hecho
- **Lo que ya está hecho:** Implementada `clearMediaCache()` en `src/lib/mediaResolver.ts` revocando con `URL.revokeObjectURL` todas las URLs de `blobCache` y limpiando el mapa. Se llama en `openDocument`, `openWorkspace` y `resetFileHandles` (`src/lib/fsManager.ts`), así como en `loadDocument` y `clearDocument` (`src/store/useStore.ts`). Verificado `src/lib/useMedia.ts` (solo gestiona media queries `matchMedia`, no crea Blob URLs).
- **Lo que falta o quedó a medias:** Añadir tests unitarios específicos para `clearMediaCache()` que verifiquen la llamada a `URL.revokeObjectURL`.

---

## Fase 2: Arquitectura y Rendimiento

### Fase 2.1 (Store en GraphCanvas): selectores Zustand y separación de estado React Flow en `src/components/GraphCanvas.tsx`
- **Estado:** Parcial
- **Lo que ya está hecho:** Sustituida la desestructuración global `useStore()` por selectores individuales (`s => s.nodes`, `s => s.edges`, `s => s.setSelectedEntity`, `s => s.addEdge`, `s => s.updateNodeData`, `s => s.activeFilterCategories`) en `src/components/GraphCanvas.tsx` (líneas 77-82).
- **Lo que falta o quedó a medias:** Se mantienen los dos estados paralelos (`useStore` y `useState<RFNode[]>` / `useState<RFEdge[]>` en `GraphCanvas.tsx`) con `useEffect` que reconstruyen todas las listas `rfNodes` y `rfEdges` en cada cambio del store.

### Fase 2.2 (Historial Undo/Redo): `HistoryCommand`/patches y `lastCoalesceKey` en `src/store/useStore.ts`
- **Estado:** Parcial
- **Lo que ya está hecho:** En `src/store/useStore.ts` se movió el estado de coalescencia dentro del store (`_coalesceKey`, `_coalesceAt`), reiniciándolo en `loadDocument`, `clearDocument`, `undo` y `redo`. Se reemplazó `JSON.parse(JSON.stringify(...))` por `createSnapshot` (`cloneNodeForSnapshot` / `cloneEdgeForSnapshot`), compartiendo por referencia las cadenas Base64 de medios, y se añadieron `shallowChanged` y `snapshotsEqual` para evitar snapshots repetidos o sin cambios (`MAX_HISTORY = 40`).
- **Lo que falta o quedó a medias:** El historial sigue guardando snapshots del grafo completo (aunque compartan cadenas Base64) en lugar de comandos/patches incrementales (`HistoryCommand`), y `snapshotsEqual` sigue usando `JSON.stringify` al comparar si dos snapshots son iguales.

### Fase 2.3 (Transacciones continuas): commit en `pointerup` en `src/components/nodes/ResizeHandles.tsx` y nodos de `src/components/nodes/`
- **Estado:** Hecho
- **Lo que ya está hecho:** Creado `src/store/useInteraction.ts` (`beginInteraction`, `previewInteraction`, `commitOrClear`, `cancelInteraction`). En `src/components/nodes/ResizeHandles.tsx` (resize libre, uniforme, fuente y rotación) el arrastre usa `requestAnimationFrame` + actualización DOM/transitoria durante `pointermove` y ejecuta un único `pushSnapshot()` + `updateNodeData` en `pointerup`. Aplicado también en `src/components/nodes/ArrowAnnotationNode.tsx` (extremos y punto de curvatura) y en `src/components/edges/ParallelEdge.tsx` (manejadores Bézier con estado local `previewCtrl` y commit en `pointerup`). `TextAnnotationNode.tsx` e `ImageAnnotationNode.tsx` consumen `useInteraction` para previsualización en vivo.
- **Bloque 4 (2026-12-23):**
  - `ClusterNode.tsx` dibuja su tamaño y posición desde `useInteraction`; `ResizeHandles.tsx` tiene la opción `selfPreview` para no tocar el DOM de `.react-flow__node` en ese caso (imagen y texto lo siguen usando).
  - `ImageAnnotationNode.tsx`: el encuadre se previsualiza una vez por fotograma en `useInteraction` y se guarda al soltar, con un solo paso de deshacer. Un clic sin mover ya no guarda nada.
  - Comprobado en Chrome sin ventana con ratón: 0 escrituras en el store durante el gesto, 1 al soltar, sin parpadeo, y deshacer correcto en el encuadre.
- **Lo que falta o quedó a medias:** probar con el dedo en un dispositivo real. Si un grupo tuviera relaciones propias, sus líneas se recolocan al soltar, no durante el redimensionado.

### Fase 2.4 (Refactor God Objects): división de `src/components/Sidebar.tsx`, limpieza de texto muerto en `src/components/touch/Studio.tsx` (respecto a `TextStudio.tsx`), optimización de `determineShape` / colisiones
- **Estado:** Parcial
- **Lo que ya está hecho:**
  - Dividido `src/components/Sidebar.tsx` en `src/components/sidebar/` (`EntityHeader.tsx`, `PersonProperties.tsx`, `ClusterProperties.tsx`, `EdgeProperties.tsx`, `AppearanceSection.tsx`, `ContextSections.tsx`, `NotesSection.tsx`, `DeleteEntityButton.tsx`).
  - Limpiado todo el código muerto de texto en `src/components/touch/Studio.tsx` (delegado en `TextStudio.tsx`) y extraídas las constantes compartidas en `src/components/editor/constants.ts`.
  - Creado `src/lib/imageCompression.ts` (`compressImageFile`) conectado en `PersonProperties.tsx`, `ImageAnnotationNode.tsx` y `Studio.tsx`.
  - Eliminada `determineShape` en `src/components/GraphCanvas.tsx`, reemplazada por un índice `Map<string, Set<string>>` (`edgeTypesByNode` + `getComputedShape`).
- **Bloque 4 (2026-12-23):**
  - `GraphCanvas.tsx`: `storeNodes.find` y las búsquedas repetidas en `nodesRef` pasan a un `Map` por id (`byId`).
  - Eliminado `@reactflow/node-resizer` de `package.json` (sin imports). Sigue en `package-lock.json` porque `reactflow` depende de él.
  - Zoom: escribir `--rf-zoom` en el contenedor recalculaba el estilo de todos los nodos en cada fotograma. Nuevo `src/lib/zoomVariable.ts` (con test): durante el gesto solo se escribe en los tiradores y barras, y en el contenedor al parar.
  - Medido en producción con 200 personas, 8 grupos, 250 relaciones y CPU ×4: zoom de unos 4,5 a unos 18 fps (el valor anterior, emulando la escritura antigua). Desplazar ronda los 18-20 fps y no cambia.
- **Lo que falta o quedó a medias:** `occupiedSpaces.find(...)` sigue siendo lineal y `onNodeDragStop` recalcula la pertenencia a grupos de todos los individuos. El coste restante de zoom y desplazamiento se reparte entre la composición de capas del navegador (unos 20 ms por fotograma) y el JavaScript, sobre todo React Flow (unos 20 ms). Candidato sin probar: `onlyRenderVisibleElements`; ojo, la exportación a PDF lee los nodos del DOM.

---

## Fase 3: Exportación PDF y Correcciones Visuales

### Fase 3.1 (Exportación PDF): `escapeXml`, bounding boxes rotados e imágenes locales a Base64 en `src/lib/pdfExporter.ts`
- **Estado:** Hecho
- **Lo que ya está hecho:** En `src/lib/pdfExporter.ts` se implementaron `escapeXml()` (aplicada a etiquetas, nombres, iniciales, grupos y textos), `computeRotatedBounds()` para nodos rotados, protección contra documentos vacíos (`Number.isFinite` evita `Infinity`/`NaN`), precarga paralela en caché `getCachedBase64()` resolviendo rutas locales con `resolveLocalMedia()`, renderizado de todas las formas de `IndividualNode`, soporte `onlySelected` y separación en `buildExportSvg()` + `renderSvgToPdf()`. Creados tests en `src/lib/pdfExporter.test.ts`.
- **Tests (2026-12-23):** `pdfExporter.test.ts` no cargaba (`svg2pdf.js` no encontraba `jsPDF`); corregido en `vitest.config.ts`.
- **Lo que falta o quedó a medias:** `buildExportSvg()` sigue extrayendo posiciones y cajas desde el DOM renderizado de React Flow (`.react-flow__node`, `.react-flow__edges`) en lugar de construir todo puramente desde el store sin depender del DOM.

### Fase 3.2 (UI y selección): limpieza de `useUI.selectedIds` en `src/store/useUI.ts` y dimensiones/rotación en `src/lib/placement.ts`
- **Estado:** Hecho
- **Lo que ya está hecho:** Añadida `removeSelectedIds(ids)` en `src/store/useUI.ts`, conectada en `removeNode` y `removeNodes` de `src/store/useStore.ts`, además de limpiar `selectedIds` en `undo`, `redo`, `loadDocument` y `clearDocument`. En `src/lib/placement.ts` se añadió `nodeCenter(n)` usando `visualDimensions`, geometría de flechas y `nodeRect()` con soporte de rotación para `findFreeSpot()`, con test añadido en `src/lib/placement.test.ts`.
- **Lo que falta o quedó a medias:** Verificación manual en móvil/escritorio del borrado múltiple con teclado (`onNodesDelete`).

---

## Fase 4: Rediseño Visual "Orange Console Desktop"

> Bloque 3 de la cola: **Hecho** (2026-12-23). Normas, auditoría y plan en `docs/DISENO_DORFIC.md`.
> - **3a (tokens y lienzo): Hecho** (2026-12-23). `src/theme/tokens.css` y `src/index.css` rehechos (sombras cortas, texto marino sobre naranja, `:focus-visible` global, aro del modo Conectar sin `filter`, 44px táctiles en botones de nodos y panel). `src/components/GraphCanvas.tsx` aplica `.graph-canvas`, `.canvas-dot-grid`, `Controls` y `MiniMap` con la paleta. Nuevo `src/lib/motion.ts` (`cameraDuration`, con test) usado en `placeNode.ts`, `viewport.ts`, `Studio.tsx`, `Dock.tsx` y `SearchModal.tsx`. `index.html` en español y colores de la app instalada en `vite.config.ts`. Comprobado en Chrome sin ventana (1280px, 390px y movimiento reducido); falta un dispositivo real.
> - **3b (`App.tsx`, cabeceras y modales): Hecho** (2026-12-23).
>   - Nuevo `src/components/Modal.tsx` (con test), sobre `<dialog>`: foco atrapado y devuelto, `Escape` y cierre al pulsar el velo. Lo usan el modal de cierre, `SearchModal.tsx` y `GoogleDriveModal.tsx` (este sigue sin montar: bloque 5).
>   - `src/App.tsx`: pantalla inicial, cabeceras y menú móvil con la paleta y sin blur; "Subir Social-Link" accesible con teclado; errores con `role="alert"`; la pantalla inicial ya se puede desplazar en pantallas bajas; tocar fuera cierra el menú móvil. Retirados los botones "Persona" y "Grupo" de la cabecera de escritorio, que no llegaban a mostrarse a ningún ancho.
>   - `SaveStatusBadge.tsx`: texto visible también en móvil. `useKeyboardShortcuts.ts`: con el modal de Drive abierto solo responde `Escape`. `tokens.css`: `--danger-ink`, `--scrim` y clases de texto.
>   - Comprobado en Chrome sin ventana (1280, 820, 390 y 360px); falta un dispositivo real y un lector de pantalla.
> - **3c (barras, panel y filtros): Hecho** (2026-12-23).
>   - `Toolbar.tsx`, `SelectionToolbar.tsx`, `touch/Dock.tsx`, `Sidebar.tsx` y `sidebar/*`, `FilterPanel.tsx`, `touch/PropertiesSheet.tsx`, `touch/Studio.tsx` y `touch/TextStudio.tsx` con la paleta, sin blur ni `transition-all`, con 44px en táctil y controles etiquetados.
>   - Nuevos: `CanvasControls.tsx` (zoom en español), `ColorSwatch.tsx`, `sidebar/CollapsibleNote.tsx`, `src/theme/classes.ts` (clases comunes de campos y tarjetas) y `src/hooks/useActiveFilterCount.ts`.
>   - Filtros: abrir y cerrar pasa de `App.tsx` a `useUI.filterOpen`; `Escape` cierra el panel; `countActiveFilters` (`graphFilters.ts`) da el número que muestran `Toolbar` y `Dock`. En táctil, abrir "Añadir" cierra los filtros y al revés.
>   - `useKeyboardShortcuts.ts`: casillas, deslizadores y selectores de color ya no bloquean los atajos.
>   - `Toolbar` muestra solo iconos cuando el lienzo es estrecho (por ejemplo, con el panel abierto a 1280px), para no tapar el minimapa.
>   - Tests nuevos: `FilterPanel.test.tsx` y casos en `graphFilters.test.ts` y `useKeyboardShortcuts.test.ts`. Comprobado en Chrome sin ventana (1280, 820 y 360px); falta un dispositivo real y un lector de pantalla.
> - **3d (nodos y limpieza): Hecho** (2026-12-23).
>   - Los seis archivos de `src/components/nodes/` con la paleta, sin blur, `drop-shadow` ni `transition-all`. Nuevos `Silhouette.tsx` (relieve y aro de las formas recortadas) y `NodeBar.tsx` (barras de edición). Los colores guardados del usuario no cambian; en personas y grupos el color va en el borde y el texto es siempre oscuro.
>   - Nuevo `src/lib/contrast.ts` (con test): iniciales claras u oscuras según el fondo. Borrado `src/App.css`; ajustes en `tokens.css` e `index.css`.
>   - Rendimiento: los nodos ya no se suscriben a todo el store, y en `ParallelEdge.tsx` solo la relación seleccionada sigue el zoom. Con 200 personas y la CPU 4 veces más lenta: desplazar de 8 a 11 fps, zoom de 4 a 9 fps. Sin limitar va fluido; **limitada sigue a tirones**. (Zoom mejorado después en el bloque 4: ver Fase 2.4.)
>   - Comprobado en Chrome sin ventana (1280px): formas, selección, barras y exportación a PDF idéntica. Falta el modo táctil de estos nodos, un dispositivo real y un lector de pantalla.
>   - Fallo anterior sin corregir: con el zoom muy alejado, los tiradores de tamaño cubren los grupos pequeños al pasar el ratón y el clic no los selecciona.

### Fase 4.1 (Tokens y superficies): creación de `src/theme/tokens.css` y migración desde `src/index.css` / `src/App.css`
- **Estado:** Hecho
- **Lo que ya está hecho:** Creado `src/theme/tokens.css` con la paleta naranja/crema/azul oscuro, sombras, radios y clases `.bg-surface`, `.bg-accent`, `.console-tile`, `.console-tile-accent`, `.graph-canvas`, `.canvas-dot-grid`, `.person-node`, `@keyframes pop-in` y `@media (prefers-reduced-motion: reduce)`. Importado en `src/index.css` migrando handles y halos a naranja y eliminando reglas contradictorias.
- **Lo que falta o quedó a medias:** nada; `src/App.css` eliminado en 3d.

### Fase 4.2 (Ventanas y paneles): rediseño de `src/components/Toolbar.tsx`, `src/components/touch/Dock.tsx` y `src/components/Sidebar.tsx`
- **Estado:** Hecho
- **Lo que ya está hecho:** Rediseñados con estética Orange Console `src/components/Toolbar.tsx`, `src/components/touch/Dock.tsx`, `src/components/touch/PropertiesSheet.tsx`, `src/components/FilterPanel.tsx`, `src/components/Sidebar.tsx` y sus subcomponentes en `src/components/sidebar/`.
- **Lo que falta o quedó a medias:** nada en el código (3b y 3c hechas); falta probar en un dispositivo real.

### Fase 4.3 (Lienzo y nodos): `canvas-dot-grid` y estilo de nodos en `src/components/GraphCanvas.tsx` y `src/components/nodes/`
- **Estado:** Hecho
- **Lo que ya está hecho:** Actualizados `IndividualNode.tsx`, `ClusterNode.tsx`, `TextAnnotationNode.tsx`, `ArrowAnnotationNode.tsx` y `ResizeHandles.tsx` a tonos cálidos y estados seleccionados naranjas, y definidas `.graph-canvas` y `.canvas-dot-grid` en `src/theme/tokens.css`.
- **Lo que falta o quedó a medias:** nada en el código (3a y 3d hechas); falta probar en un dispositivo real.

---

## Fase 5: Integración Cloud y Nuevas Features

### Fase 5.1 (Google Drive): `StorageProvider`, Picker + OAuth
- **Estado:** Parcial
- **Lo que ya está hecho:** Creados `src/lib/storage/types.ts`, `src/lib/storage/localStorageProvider.ts`, `src/lib/storage/googleDriveProvider.ts` (OAuth GIS con alcance `drive.file`, Google Picker y Drive API v3) y `src/components/GoogleDriveModal.tsx`. Añadido `cloudSync` y `cloudModalOpen` en `src/store/useUI.ts`.
- **Bloque 5 (2026-12-23):**
  - `<GoogleDriveModal />` montado en `src/App.tsx`, en la pantalla inicial y con un mapa abierto. Accesos: "Abrir desde Google Drive" (inicio), "Drive" (cabecera de escritorio) y "Google Drive" (menú móvil).
  - Nuevo `src/lib/zipArchive.ts` (con test): `buildZipBlob`, `readZipBlob` y `markBackedUp`, comunes al ZIP local y a Drive.
  - `GoogleDriveModal.tsx` (con test): se retira mientras está abierto el selector de Google, que bajo un `<dialog>` queda inerte; pide confirmación antes de importar sobre cambios sin guardar; lo editado durante la subida sigue pendiente; cerrar el modal durante la descarga cancela la importación.
  - Al cambiar de mapa se suelta el archivo de Drive (`unlinkFiles` en `App.tsx`), para no sobrescribir el del mapa anterior.
  - `googleDriveProvider.ts`: cerrar o bloquear la ventana de Google da un error en vez de esperar sin fin; se puede reintentar tras un fallo de red; `setAppId` con el número de proyecto, sacado del Client ID; el selector solo ofrece ZIP.
  - Atajos: con `cloudModalOpen` solo responde `Escape`. `useKeyboardShortcuts.ts` no cambia; el test cubre ahora también `C`, `V`, `Z` e `Y`.
  - Comprobado en Chrome sin ventana (1280 y 360px) con los servicios de Google **simulados**.
  - Credenciales (2026-12-23): `VITE_GOOGLE_CLIENT_ID` y `VITE_GOOGLE_API_KEY` son los valores por defecto y `.github/workflows/deploy.yml` las pasa al build desde las variables del repositorio. Lo introducido en el modal tiene prioridad campo a campo (antes el entorno lo anulaba); solo se guarda lo que difiere, y vaciar un campo recupera el valor por defecto. Archivos: `googleDriveProvider.ts` (con test nuevo), `GoogleDriveModal.tsx`, `deploy.yml`.
- **Lo que falta o quedó a medias:** probar con un Client ID y una API Key reales de Google Cloud (autorización, selector, descarga y subida) y en un dispositivo real. Guardar en Drive es manual y no detecta si el archivo cambió allí desde otro sitio.

### Fase 5.2 (Herramientas avanzadas): búsqueda, filtros, temporalidad, multi-selección
- **Estado:** Hecho (bloque 2 de la cola, 2026-12-23)
- **Lo que ya está hecho:**
  - Búsqueda global: `src/lib/search.ts`, `src/components/SearchModal.tsx` montado en `src/App.tsx`, con botones en `Toolbar.tsx` y `Dock.tsx`. El resultado elegido pasa a ser la selección del lienzo.
  - Selección: `GraphCanvas.tsx` publica la selección en `useUI.selectedIds` también en escritorio, y los cambios hechos fuera del lienzo (pegar, buscar, Escape, deshacer) se aplican en él. Durante la caja se publica al soltar.
  - `src/components/SelectionToolbar.tsx` montado en `src/App.tsx` (escritorio y táctil). Corregidos los iconos de alinear, que estaban cruzados.
  - Atajos en `src/hooks/useKeyboardShortcuts.ts`: `Ctrl/Cmd+K/C/V/D`, `Escape` y los anteriores `Z`/`Y`. Al escribir en un campo solo responde `Ctrl/Cmd+K`.
  - Filtros: `src/lib/graphFilters.ts` (`computeGraphFilters`) combina categorías, `advancedFilters` y vigencia (`getEdgeTemporalState`), y `GraphCanvas.tsx` calcula `isExpired`. La categoría "Otros" del panel, que no tenía efecto, ahora filtra.
  - Criterio de filtrado: género, foto, fecha y relaciones solo atenúan personas; el grupo, personas y grupos; el tipo, todo.
  - `src/store/useStore.ts`: los filtros avanzados se reinician al cargar o cerrar un documento, y las copias pegadas ya no apuntan a grupos inexistentes.
  - Tests en `graphFilters.test.ts`, `useKeyboardShortcuts.test.ts` y `useStore.test.ts`. Comprobado en Chrome de escritorio sin ventana: caja, Ctrl+clic, atajos, búsqueda y filtros.
- **Lo que falta o quedó a medias:**
  - Probar en un móvil real (solo se han visto capturas a tamaño móvil).
  - El aviso "Grupo creado" (`showToast`) solo se dibuja en `Dock.tsx`, así que en escritorio no aparece.
  - `Ctrl+D` usa el mismo portapapeles que `Ctrl+C` y sustituye lo copiado.
  - El filtro por grupo usa `clusterIds`, que se recalcula al soltar un arrastre: una persona creada dentro de un grupo no cuenta hasta moverla.

---

## Arreglo adicional realizado (flechas libres — comentario Copilot/usuario)
- En `src/lib/arrowGeometry.ts` (y tests en `src/lib/arrowGeometry.test.ts`): generados `dashedBodyPath` y `dottedBodyPath` con grosor lineal variable entre cola (`thickness`) y cabeza (`headThickness`), eliminando el grosor uniforme `avgThickness` y fijando fallback de `headThickness` independiente de `thickness`.
- En `src/components/nodes/ArrowAnnotationNode.tsx`, `src/components/touch/Studio.tsx` y `src/store/useStore.ts`: inicializado `headThickness: 4` por defecto y fijados los sliders de Cola/Cabeza para preservar el grosor contrario sin arrastrar ambos.

## Arreglo adicional realizado (barras de edición que saltaban, 2026-12-23)
- **Estado:** Hecho
- La barra de texto, imagen y flecha (`src/components/nodes/NodeBar.tsx`) ya no cuelga del nodo: se dibuja con un portal en un hueco fijo, arriba del lienzo (`GraphCanvas.tsx`) o sobre la barra de herramientas (`Toolbar.tsx`) si el nodo está arriba. El hueco se elige al abrirla (`src/lib/nodeBarSlot.ts`) y no cambia mientras siga abierta.
- Sus eventos de puntero y las flechas del teclado no llegan al nodo ni a React Flow.
- Parpadeo: `GraphCanvas.tsx` conserva el tamaño medido de todos los nodos al reconstruir la lista (antes solo el de los textos); sin él, React Flow ocultaba el nodo en cada paso del slider.
- `TextAnnotationNode.tsx`: la barra aparece al seleccionar el texto, ya no al pasar el ratón. Con varios nodos seleccionados solo sale `SelectionToolbar`.
- También: `ArrowAnnotationNode.tsx`, `ImageAnnotationNode.tsx` y `tokens.css` (clases `node-bar-*` eliminadas).
- Tests en `NodeBar.test.tsx`. Comprobado en Chrome sin ventana con los sliders de tamaño, cola, cabeza, curva y largo: barra quieta y ninguna ocultación del nodo.
- **Lo que falta:** si se arrastra el nodo bajo la barra ya abierta, esta lo tapa hasta volver a seleccionarlo.

---

## Rediseño visual DORFIC luminoso + Wii U (fuera de la cola, a petición del usuario)
- **Estado:** Hecho (2026-12-23)
- **Lo que está hecho:** solo estilos. Paleta naranja vitamina, cristal lechoso, botones de gel en cápsula, marco blanco en nodos y grupos, cabecera y barra inferior flotantes, y cabecera naranja en los modales. Normas en la primera sección de `docs/DISENO_DORFIC.md`.
- **Archivos:** `src/theme/tokens.css`, `src/index.css`, `src/App.tsx`, `Modal.tsx`, `SearchModal.tsx`, `GoogleDriveModal.tsx`, `Toolbar.tsx`, `SelectionToolbar.tsx`, `FilterPanel.tsx`, `Sidebar.tsx`, `ColorSwatch.tsx`, `GraphCanvas.tsx` (color del minimapa), `nodes/ClusterNode.tsx`, `nodes/NodeBar.tsx`, `nodes/Silhouette.tsx`, `touch/Dock.tsx`, `touch/PropertiesSheet.tsx`, `touch/Studio.tsx` y un comentario de `src/lib/contrast.ts`.
- **Pendiente o sin comprobar:** el texto blanco sobre naranja no llega a contraste AA (decisión del usuario). No se ha medido la fluidez del desenfoque con mapas grandes.

---

## Estéticas y paletas (fuera de la cola, plan en `TEMAS.md`)
- **Estado:** Hecho (los 6 bloques), salvo la prueba en un móvil o tableta real
- **Lo que ya está hecho:** atributos `data-style` / `data-palette` en `<html>`, elección guardada en `localStorage` y modal "Estética" desde la pantalla de inicio, la cabecera de escritorio y el menú móvil. Se puede elegir `dorfic` (por defecto), `aero`, `win95` y `saas`, esta con 10 paletas.
- **Archivos:** nuevos `src/theme/theme.ts`, `src/theme/useTheme.ts`, `src/components/AppearanceModal.tsx` y sus tests (`theme.test.ts`, `AppearanceModal.test.tsx`); modificados `index.html`, `src/main.tsx`, `src/App.tsx`, `src/store/useUI.ts`, `src/hooks/useKeyboardShortcuts.ts` y su test.
- **Comprobado:** Chrome a 1280, 800 y 360px (este último, móvil emulado): la elección sobrevive a recargar, `Escape` cierra y devuelve el foco, y no marca el mapa como modificado.
- **Bloque 1B (2026-12-24):** los componentes usan tokens por función y los valores están en `src/theme/styles/dorfic.css` (nuevo). Tocados: `tokens.css`, `index.css`, `classes.ts`, `App.tsx`, `GraphCanvas.tsx`, `ParallelEdge.tsx`, `Toolbar.tsx`, `SelectionToolbar.tsx`, `FilterPanel.tsx`, los tres modales, nodos, `sidebar/` y `touch/`. `tsc` y 91 tests en verde; falta comprobar en el navegador que el aspecto y el PDF no cambian.
- **Bloque 2A (2026-12-24):** estética `saas` en `src/theme/styles/saas.css` y `src/theme/palettes.css` (nuevos, con `palettes.test.ts`). Contorno solo de pantalla para uniones, textos sin fondo y flechas que no destacan sobre el lienzo (`contrast.ts`, `ParallelEdge.tsx`, `TextBlock.tsx`, `TextAnnotationNode.tsx`, `ArrowAnnotationNode.tsx`). También `theme.ts`, `index.html`, `index.css`, `tokens.css` y `dorfic.css`. Comprobado en Chrome a 1280 y 360px; el PDF no cambia.
- **Bloque 2B (2026-12-24):** 8 paletas de IDE para `saas` (Catppuccin Latte y Mocha, Dracula, Nord, Tokyo Night, Gruvbox Dark, Solarized Light, Monokai) y selector agrupado en claras y oscuras. Tocados: `palettes.css`, `theme.ts`, `index.html`, `AppearanceModal.tsx`, `contrast.ts` y sus tests. El PDF no cambia.
- **Bloque 3 (2026-12-24):** anatomía `dorfic` completa: barras y cabeceras de plástico naranja, botones con canto que se hunden, personas con marco de 4px y nombre en píldora, grupos como bandejas y uniones en tubo blanco. Nuevo `src/theme/dorfic.test.ts`; tocados `dorfic.css`, `tokens.css`, `saas.css`, `App.tsx`, `AppearanceModal.tsx`, `FilterPanel.tsx`, `SaveStatusBadge.tsx`, `EntityHeader.tsx`, `ParallelEdge.tsx`, `ClusterNode.tsx`, `IndividualNode.tsx`, `Silhouette.tsx` y `docs/DISENO_DORFIC.md`. El PDF y `saas` no cambian. Sin probar en un móvil real.
- **Bloque 4 (2026-12-24):** anatomía `aero` completa: cristal con reflejo en cúpula, ventanas con marco translúcido, botones de gel, personas como fichas de cristal y grupos sin guiones. Nuevos `src/theme/styles/aero.css`, `src/theme/aero.test.ts` y `docs/DISENO_AERO.md`; tocados `theme.ts`, `index.html`, `index.css` y `AppearanceModal.tsx`. El PDF, `dorfic` y `saas` no cambian. Sin probar en un móvil real.
- **Bloque 5A (2026-12-24):** interfaz `win95`: biseles, esquinas rectas, barras de título azul marino, barra de tareas, botones que se hunden, campos y desplazamiento clásicos. Nuevos `src/theme/styles/win95.css` y `src/theme/win95.test.ts`; tocados `theme.ts`, `index.html`, `index.css`, `tokens.css`, `App.tsx`, `Toolbar.tsx`, `FilterPanel.tsx`, `SearchModal.tsx`, `EdgeProperties.tsx`, `Dock.tsx` y `PropertiesSheet.tsx`. El PDF y las otras estéticas no cambian. Sin probar en un móvil real.
- **Bloque 5B (2026-12-24):** lienzo `win95`: personas en placa biselada con la foto en su forma, grupos cuadrados como ventanas, el resto con borde de dos tonos y título suelto, nombres de unión en recuadro amarillo y tiradores cuadrados. Tocados `src/theme/styles/win95.css`, `src/theme/win95.test.ts`, `IndividualNode.tsx` y `ClusterNode.tsx`. El PDF y las otras estéticas no cambian. Sin probar en un móvil real.
- **Bloque 6 (2026-12-24):** repaso cruzado de las 4 estéticas y las 10 paletas. Tiradores cuadrados en las flechas sueltas de `win95`, modales de `dorfic` centrados, minimapa y controles que ya no pisan la barra de herramientas, y contraste alto de Windows. Nuevos `src/theme/forced-colors.css` y `src/theme/contract.test.ts`; tocados `src/index.css`, `src/theme/styles/dorfic.css`, `src/theme/styles/win95.css`, `src/theme/win95.test.ts`, `ArrowAnnotationNode.tsx` y `GraphCanvas.tsx`. Mediciones en `TEMAS.md`.
- **Bloque 7 (2026-12-24):** Hecho. Variantes con `data-variant`: `dorfic` flotante, `aero` transparente y `win95` pizarra, elegibles en `src/components/AppearanceModal.tsx`; las versiones por defecto no cambian. Nuevos `src/theme/variants.css` y `variants.test.ts`; tocados `theme.ts`, `index.html`, `index.css`, `styles/win95.css`, `Toolbar.tsx`, `touch/Dock.tsx`, `NodeBar.tsx`, `nodeBarSlot.ts` y `viewport.ts`. Falta probar en un móvil real.
- **Ajuste del dock `dorfic` flotante (2026-12-24):** Hecho. Iconos sueltos con canto inferior y rótulo sin cápsula, en lugar de fichas. Tocados `src/theme/variants.css`, `src/theme/variants.test.ts` y `TEMAS.md`. Sin probar en un móvil real.
- **Media luna del dock `dorfic` flotante (2026-12-24):** Hecho. Degradado naranja tenue tras los iconos, bajo los nodos. Tocados `src/theme/variants.css`, `src/theme/variants.test.ts` y `TEMAS.md`.
- **Pendiente:** probar en un móvil o tableta real.

---

## Atajos de teclado y pistas (fuera de la cola, a petición del usuario)
- **Estado:** Hecho (2026-12-24)
- **Atajos nuevos** en `src/hooks/useKeyboardShortcuts.ts`: `Supr` / `Retroceso`, `Intro`, `Ctrl/Cmd+A`, `/` y `?`. No actúan en `input`, `textarea`, `select` ni `contenteditable`. Los de antes no cambian, salvo que ahora también se ignoran dentro de un `select`.
- **Borrado:** lo hacía React Flow, solo con `Retroceso` y con un paso de deshacer por elemento. Ahora `GraphCanvas.tsx` lleva `deleteKeyCode={null}` y el hook borra todo en un paso (`removeNodes` admite uniones). No pide confirmación.
- **Pistas:** `src/components/ShortcutsModal.tsx` (nuevo), con teclas `.key-cap` hechas con tokens; botón `Atajos (?)` en los controles del lienzo, que en táctil están ocultos; atajo en `title` y `aria-label` de los botones.
- **Archivos:** además, `CanvasControls.tsx`, `Toolbar.tsx`, `SelectionToolbar.tsx`, `DeleteEntityButton.tsx`, `App.tsx`, `placeNode.ts`, `useStore.ts`, `useUI.ts`, `tokens.css`, `win95.css` y `useKeyboardShortcuts.test.ts`.
- **Comprobado:** `tsc`, 162 tests y Chrome sin ventana a 1280px (atajos y chuleta). Sin probar en Mac ni en tableta con teclado.

---

## V2 en `main` y rama `experimental` (a petición del usuario)
- **Estado:** Hecho (2026-12-24): publicado en GitHub y desplegado desde `main`.
- **Lo que está hecho:** `main` avanza hasta la rama de trabajo, que pasa a llamarse `experimental`. `README.md` conserva todo su texto y añade la sección "Novedades de la V2". `deploy.yml` y `CLAUDE.md` usan el nombre nuevo.
- **Archivos:** `README.md`, `CLAUDE.md`, `PROGRESO.md` y `.github/workflows/deploy.yml`.
- **Ramas en GitHub:** subidas `main` y `experimental`, y borrada `feature/issue-1-improvements`. `experimental` sigue desplegando en el mismo sitio que `main`: queda publicado el último push de cualquiera de las dos.

---

## Logo nuevo (a petición del usuario)
- **Estado:** Hecho (2026-12-24).
- **Lo que está hecho:** logo de cuatro nodos conectados en la pantalla inicial, las dos cabeceras, la pestaña del navegador y la app instalada. La idea de la cronología está en `README.md`, como posible función futura, y `docs/IDEA_CRONOLOGIA.md` combina la idea original con la nueva. El README acredita a SVG Repo por el logo.
- **Archivos:** `src/components/Logo.tsx` (nuevo), `src/App.tsx`, `public/favicon.svg`, `vite.config.ts`, `README.md` y `docs/IDEA_CRONOLOGIA.md`.

---

## Resumen de archivos modificados

Cambios incluidos en el commit anterior (`75991e9` — `wip: progreso parcial de VisualPKm antes de pasar a claude code`):

### Modificados
- `.github/workflows/deploy.yml`: restringido el despliegue de GitHub Pages únicamente a `main` y `master`.
- `src/App.tsx`: uso de `hasUnsavedChanges` en `beforeunload`, `resetFileHandles()` en crear/cerrar, `markSaved()` al exportar ZIP y polling de hot reload con `setTimeout` recursivo (pendiente error TS en línea 132 y montaje de nuevos componentes/hooks).
- `src/components/FilterPanel.tsx`: rediseño naranja consola, categoría `"Otros"` para relaciones fuera de taxonomía y pestaña de filtros avanzados combinables y modo temporal.
- `src/components/GraphCanvas.tsx`: selectores específicos de Zustand en lugar de `useStore()` global y cálculo `O(n + e)` de formas con `edgeTypesByNode` Map.
- `src/components/Sidebar.tsx`: refactorizado a orquestador ligero (~65 líneas) que delega en `src/components/sidebar/*`.
- `src/components/Toolbar.tsx`: rediseño a baldosas naranja consola y botón de búsqueda global.
- `src/components/edges/ParallelEdge.tsx`: arrastre transaccional de curvatura con estado local + RAF y commit en `pointerup`, estilo naranja y soporte visual `isExpired`.
- `src/components/nodes/ArrowAnnotationNode.tsx`: fix de sliders Cola/Cabeza independientes, arrastre transaccional con `useInteraction`, uso de `constants.ts` y estilo naranja.
- `src/components/nodes/ClusterNode.tsx`: paleta/bordes naranja consola.
- `src/components/nodes/ImageAnnotationNode.tsx`: compresión de imágenes con `compressImageFile`, soporte `useInteraction` y constantes compartidas.
- `src/components/nodes/IndividualNode.tsx`: estilo tarjeta física y aro de selección naranja consola.
- `src/components/nodes/ResizeHandles.tsx`: transacciones con `useInteraction` + RAF + commit único en `pointerup` y color naranja.
- `src/components/nodes/TextAnnotationNode.tsx`: integración con `useInteraction`, constantes compartidas y acentos naranja.
- `src/components/touch/Dock.tsx`: rediseño naranja consola y botón de búsqueda.
- `src/components/touch/PropertiesSheet.tsx`: superficie crema cálida y tirador naranja.
- `src/components/touch/Studio.tsx`: eliminado código muerto de texto, compresión de imágenes, fix de sliders de flecha y uso de `constants.ts`.
- `src/components/touch/TextStudio.tsx`: importación de `EDITOR_PALETTE` desde `constants.ts`.
- `src/index.css`: importación de `src/theme/tokens.css`, migración de acentos a naranja y limpieza de reglas conflictivas de controles/resizer.
- `src/lib/arrowGeometry.ts`: `dashedBodyPath` y `dottedBodyPath` con grosor variable cola → cabeza e independencia de `thickness`/`headThickness`.
- `src/lib/fsManager.ts`: guardado correcto de `currentFileHandle`, tipado de handles, comprobación de permisos, `SaveResult`, `lastModifiedTimestamp`, `normalizeDocument` en `parseDocument` y `clearMediaCache`.
- `src/lib/mediaResolver.ts`: añadida `clearMediaCache()` para revocar Blob URLs.
- `src/lib/pdfExporter.ts`: `escapeXml()`, `computeRotatedBounds()`, protección contra lienzo vacío, precarga paralela en `getCachedBase64()`, soporte `onlySelected` y formas completas de nodos.
- `src/lib/placement.ts`: añadida `nodeCenter()` con dimensiones reales y bounding boxes rotados en `nodeRect()`.
- `src/lib/placement.test.ts`: test de colocación evitando aristas entre nodos grandes.
- `src/store/useStore.ts`: `_coalesceKey`/`_coalesceAt` dentro del store, `createSnapshot` compartiendo medios Base64, `snapshotsEqual`/`shallowChanged`, `hasUnsavedChanges`/`markSaved`, llamada a `normalizeDocument`/`clearMediaCache` y acciones de portapapeles, duplicación, alineación, distribución y agrupación.
- `src/store/useUI.ts`: añadidas `removeSelectedIds`, `searchOpen`, `cloudModalOpen`, `saveStatus`, `cloudSync` y `advancedFilters`.
- `src/types/store.ts`: eliminada propiedad duplicada `biographicalAttributes.birthDate`.

### Creados (nuevos en el commit `75991e9`)
- `actualizar_estado.ps1`, `estado.ps1`: scripts locales PowerShell no rastreados previamente en el directorio de trabajo.
- `src/components/GoogleDriveModal.tsx`: modal de importación/guardado en Google Drive.
- `src/components/SearchModal.tsx`: modal de búsqueda global (pendiente corregir `TS2339` en línea 113 y montar en `App.tsx`).
- `src/components/SelectionToolbar.tsx`: barra flotante de acciones para selección múltiple.
- `src/components/editor/constants.ts`: paletas y constantes compartidas de edición.
- `src/components/sidebar/AppearanceSection.tsx`, `ClusterProperties.tsx`, `ContextSections.tsx`, `DeleteEntityButton.tsx`, `EdgeProperties.tsx`, `EntityHeader.tsx`, `NotesSection.tsx`, `PersonProperties.tsx`: subcomponentes modulares de `Sidebar.tsx`.
- `src/hooks/useAutosave.ts`: hook centralizado de autoguardado y snapshot de recuperación.
- `src/lib/arrowGeometry.test.ts`: tests de grosor independiente en flechas con rayas/puntos.
- `src/lib/documentMigration.ts`, `src/lib/documentMigration.test.ts`: normalización/migración de documentos y sus tests.
- `src/lib/errors.ts`: códigos de error `AppErrorCode` y clase `AppError`.
- `src/lib/imageCompression.ts`: validación y compresión de imágenes subidas (`compressImageFile`).
- `src/lib/pdfExporter.test.ts`: tests de escape XML, bounding box rotado y lienzo vacío en SVG exportado.
- `src/lib/recovery.ts`: persistencia local de recuperación de emergencia en `localStorage`.
- `src/lib/search.ts`, `src/lib/search.test.ts`: buscador de nodos/aristas y sus tests.
- `src/lib/storage/types.ts`, `localStorageProvider.ts`, `googleDriveProvider.ts`: abstracción `StorageProvider` y proveedor Google Drive (`drive.file`).
- `src/lib/temporal.ts`: helpers `getEdgeTemporalState` e `isEdgeActiveAt`.
- `src/store/useInteraction.ts`: store transitorio para previsualizaciones a 60fps.
- `src/theme/tokens.css`: tokens CSS y clases de superficie del diseño "Orange Console Desktop".

*(Commit previo en la rama antes de `75991e9`: `16f74b1` — paridad de escritorio con editor táctil en `ArrowAnnotationNode.tsx`, `ImageAnnotationNode.tsx`, `TextAnnotationNode.tsx`, `TextStudio.tsx` y `textFonts.ts`.)*

---

## Fase 6: Modo Cronología
- **Estado:** Pendiente (bloque 6 de la cola). Solo está guardada la idea en `docs/IDEA_CRONOLOGIA.md`; no hay código.
