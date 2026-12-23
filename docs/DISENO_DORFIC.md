# Diseño DORFIC de VisualPKm

Reglas obligatorias para el bloque 3 y para cualquier cambio visual posterior. Las tres primeras secciones son las normas; después van las precisiones para aplicarlas, la auditoría del código actual y el plan.

# Vigente desde el 2026-12-23: DORFIC luminoso + menú de Wii U

Rediseño pedido por el usuario. **Donde choque con las secciones de abajo, manda esta**; el resto (animar solo `transform`/`opacity`, foco, teclado, 44px, no depender solo del color, contenido del usuario intacto) sigue en vigor. Los valores están en `src/theme/styles/dorfic.css`; no escribir colores a mano en los componentes.

- **Material:** marco blanco de 2px (`--frame`), anillo naranja fino por fuera (`--rim`), brillo interior (`--bevel`) y sombra cálida de hasta 12px. Reflejo curvo (`--gloss`) y gradiente de gel (`--gel`) en lo naranja.
- **Clases:** `bg-surface` (paneles y barras sobre el lienzo), `app-header` (cabecera, sin desenfoque), `modal-window` y `modal-header`, `console-tile` / `console-tile-accent`, `tile-pill` (cápsula). Ya traen su borde: no añadir `border border-soft`.
- **Texto:** marrón cálido `#3d2212`; el azul marino desaparece de la interfaz.
- **Blanco sobre naranja:** permitido a petición del usuario, siempre en negrita y con `--on-accent-shadow`. No llega a AA: 2,86 sobre `#ff6b00` y 3,50 sobre `#e85d04` (mínimo 4,5; 3 en texto grande). No usarlo para texto secundario.
- **Desenfoque:** `backdrop-filter: blur(12px)` solo en `bg-surface` y solo en escritorio. En `.touch-ui` y con `prefers-reduced-transparency` se anula y el fondo pasa a casi opaco. Atrapa a los hijos con `position: fixed`: por eso la cabecera no lo lleva.
- **Nodos:** marco blanco de 2,5px dibujado por fuera (`box-shadow` o `Silhouette.tsx`), sin cambiar su tamaño. En táctil, sombra sin difuminar.
- **Lienzo:** siempre luminoso; el naranja saturado nunca de fondo tras los nodos.

# Dirección visual — DORFIC auténtico (Wii U / Nintendo 3DS / macOS Aqua / Windows 7)
- Referencias: baldosas físicas redondeadas y limpias de Nintendo Wii U y 3DS, con el acabado tangible de macOS Aqua / Windows 7.
- Anti-slop / Anti-vaporwave (PROHIBIDO):
  - Nada de gradientes morado/rosa/cian, brillos neón ni `box-shadow` difuminados de color grande.
  - Nada de naranja flúor chillón en fondos grandes ni tarjetas planas tipo SaaS genérico.
  - Nada de `backdrop-filter: blur()` generalizado ni efectos pesados de agua/burbujas.
- Reglas físicas DORFIC (SÍ usar):
  - **Paleta cerrada:** naranja DORFIC vivo solo para acentos, selección, foco y botones principales; superficies crema / blanco lechoso / gris cálido claro para ventanas y paneles; azul marino/carbón oscuro para texto y bordes finos.
  - **Profundidad ligera:** gradiente vertical muy corto (arriba ligeramente más claro, abajo 5-8% más denso), bisel interior superior (`inset 0 1px 0` blanco semitransparente) y sombra inferior corta y nítida.
  - **Respuesta táctil:** en `:active`, bajar `1px` (`transform: translateY(1px)`) y comprimir la sombra inferior.
  - **Lienzo y nodos:** fondo radial cálido casi imperceptible + `canvas-dot-grid` ligero. Nodos como fichas físicas con aro de selección naranja brillante claro estilo cursor de Wii U / 3DS.

# Rendimiento obligatorio (tablets/móviles de 7-8 años)
- **Cero `backdrop-filter: blur()`** en barras, nodos, paneles o elementos que se muevan durante pan/zoom (ya detectado en `Sidebar.tsx` y `Toolbar.tsx`; usar fondos semitransparentes o sólidos ligeros).
- **Animaciones solo con `transform` y `opacity`**, nunca animar `box-shadow`, `filter`, `width`, `height` ni `top/left`.
- **Sombras baratas:** máximo 1-2 capas cortas por elemento en lugar de sombras difuminadas gigantes en cientos de nodos.
- **No añadir librerías CSS ni fuentes pesadas** innecesarias.

# Accesibilidad obligatoria
- **Contraste legible (mín. WCAG AA):** asegurar contraste claro entre texto y fondo (cuidado con texto blanco sobre naranja claro; usar azul marino/carbón oscuro cuando el fondo sea claro o crema).
- **Foco visible y teclado:** estados `:focus-visible` claros y nítidos en naranja/azul oscuro en todos los botones, inputs y modales (sin `outline: none` sin alternativa). Permitir cerrar modales/paneles con `Escape`.
- **Áreas táctiles cómodas:** mínimo `44x44px` en controles móviles y de tablet (en especial los botones de `SelectionToolbar.tsx`, que en el bloque 2 quedaron anotados como pequeños para el dedo).
- **Semántica y lectores de pantalla:** `aria-label` claro en todos los botones de solo icono, `role` adecuado en modales/alertas y respeto total a `@media (prefers-reduced-motion: reduce)`.
- **No depender solo del color** para indicar estado (guardar, error, selección o filtros activos deben acompañarse de icono, texto o borde distintivo).

# Precisiones para aplicar las normas

- **`:active`:** la sombra comprimida cambia de golpe, sin transición. Solo se anima `transform`.
- **Capas de sombra:** el bisel `inset` no difuminado no cuenta; las 1-2 capas son las exteriores. En nodos, una sola capa exterior.
- **Texto sobre naranja:** azul marino, no blanco (ratios medidos abajo). Blanco solo desde `#c2410c` o más oscuro.
- **Aro de selección y foco:** el naranja claro sobre crema no llega a 3:1 (`#fb923c`: 2,18), así que siempre va acompañado de una línea fina azul marino.
- **Puntos del lienzo:** los dibuja `<Background>` de React Flow, que sigue el pan/zoom. `.canvas-dot-grid` como fondo CSS se quedaría quieto al mover el lienzo; no se superponen dos tramas. La clase se aplica al propio `<Background>` y define solo el color de los puntos.
- **Contenido del usuario:** la paleta cerrada rige la interfaz. No se tocan los colores que el usuario elige para sus nodos (`NODE_ACCENT_COLORS`), los de la taxonomía de relaciones ni los efectos de texto y flecha: cambiarlos alteraría mapas ya guardados. Tampoco los selectores de color arcoíris.

# Auditoría del código actual (2026-12-23)

Hecha leyendo el código en `5fcf44d`, sin medir en un dispositivo real. Los ratios son cálculo WCAG 2 sobre los valores hexadecimales.

## Rendimiento

**`backdrop-blur`: 21 usos en 15 archivos. Hay que quitarlos todos.**

| Archivo | Líneas | Subtarea |
|---|---|---|
| `src/components/GraphCanvas.tsx` | 678 (`Controls`) | 3a |
| `src/App.tsx` | 348, 391 (cabeceras), 478 (modal de cierre) | 3b |
| `src/components/SearchModal.tsx` | 60 | 3b |
| `src/components/GoogleDriveModal.tsx` | 104 | 3b |
| `src/components/Toolbar.tsx` | 35 | 3c |
| `src/components/touch/Dock.tsx` | 221, 227 | 3c |
| `src/components/Sidebar.tsx` | 45 (`blur-xl`, el más caro) | 3c |
| `src/components/sidebar/EdgeProperties.tsx` | 175 | 3c |
| `src/components/FilterPanel.tsx` | 80 | 3c |
| `src/components/touch/Studio.tsx` | 218, 240 | 3c |
| `src/components/nodes/IndividualNode.tsx` | 132 (uno por persona) | 3d |
| `src/components/nodes/ClusterNode.tsx` | 57, 89 | 3d |
| `src/components/nodes/TextAnnotationNode.tsx` | 104 | 3d |
| `src/components/nodes/ImageAnnotationNode.tsx` | 113, 214 | 3d |
| `src/components/nodes/ArrowAnnotationNode.tsx` | 147 | 3d |

`.bg-surface` ya es opaco al 96%, así que quitar el blur apenas cambiará el aspecto.

**Sombras y filtros pesados**
- `IndividualNode.tsx:139-141`: `filter: drop-shadow` en cada persona (dos si está seleccionada, una de ellas resplandor naranja), dentro de un `transition-all`, que anima el filtro. Es el punto más caro del lienzo.
- `IndividualNode.tsx:174`: la etiqueta de cada persona usa `.bg-surface`, que arrastra una sombra de 20px de desenfoque pensada para ventanas.
- `ImageAnnotationNode.tsx:191`: `drop-shadow` de 10px por imagen.
- `tokens.css`: `--surface-shadow` (20px), `.bg-accent` (16px), `.console-tile-accent` (14px), `.person-node` (18-20px).
- `shadow-2xl` / `shadow-xl` en modales, `FilterPanel`, `Dock`, `Studio` y barras de los nodos; `PropertiesSheet.tsx:33` usa 40px de desenfoque.

**Animaciones no permitidas**
- `index.css:53-58`: `connect-pulse` anima `filter: drop-shadow` en bucle sobre todas las personas candidatas a la vez. Además es un brillo neón.
- `tokens.css`: `.console-tile` y `.console-tile-accent` animan `filter`; la primera también `box-shadow`.
- `transition-all` en 17 archivos: anima cualquier propiedad que cambie. En `PropertiesSheet.tsx:33` eso incluye `height`.
- `transition-colors` en 29 líneas: tampoco es `transform`/`opacity`; se retira al pasar por cada archivo.
- Las clases `animate-in`, `fade-in`, `zoom-in-95` y `slide-in-*` **no hacen nada**: su plugin no está instalado. Se sustituyen por un `@keyframes` propio o se borran, sin añadir la librería.

## Contraste

| Combinación actual | Ratio | AA texto (4,5) |
|---|---|---|
| Blanco sobre `#ffad63` (arriba en `.console-tile-accent` y `.bg-accent`) | 1,84 | No |
| Blanco sobre `#f97316` (abajo en `.console-tile-accent`; `EdgeProperties.tsx:65`) | 2,80 | No |
| `orange-600` `#ea580c` sobre crema (rótulos de `Dock`, `EntityHeader`, "Restablecer todo") | 3,43 | No |
| `--muted-ink` `#8b6f5c` sobre crema | 4,46 | No, por poco |
| `--muted-ink` sobre `orange-100` (contadores y pestañas de `FilterPanel`) | 4,05 | No |
| `#9ca3af` sobre crema (nombre secundario de persona, a 9px) | 2,44 | No |

Afecta a los botones principales. `#8b6f5c` aparece en 38 líneas de `.tsx` escrito a mano, no por token.

| Combinación propuesta | Ratio |
|---|---|
| `#1b2838` sobre `#fb923c` / `#f97316` | 6,59 / 5,32 |
| Blanco sobre `#c2410c` | 5,18 |
| `#c2410c` sobre crema (rótulos naranjas) | 4,98 |
| `#6b5344` sobre crema / `#f3e7d3` (texto secundario) | 6,86 / 5,83 |
| `#243447` sobre crema (texto principal) | 12,19 |

`--navy` actual (`#243447`) sobre `#f97316` da 4,52: cumple sin margen, por eso se propone `#1b2838` para texto sobre naranja.

Otros casos:
- `text-gray-400` en `App.tsx` (subtítulos de cabecera, separador, aviso de autoría) y texto de 9-11px en muchos puntos.
- `ClusterNode.tsx:90,97`: título y descripción con opacidad 0,55-0,85 sobre el color del grupo.
- `IndividualNode.tsx`: el nombre toma el color elegido por el usuario (un ámbar o celeste sobre crema se lee mal) y las iniciales van en blanco sobre un color generado al azar. Solución: texto siempre oscuro y el color solo en el borde; iniciales claras u oscuras según el fondo.

## Paleta y estilo
- `App.tsx` sigue entero en azul/índigo/verde/gris, con logotipo en gradiente azul-índigo (350, 393) y botón morado (417).
- `GraphCanvas.tsx:640,677`: fondo y puntos en gris frío. `.graph-canvas`, `.canvas-dot-grid`, `.person-node`, `.node-created` y `.text-ink` están definidas pero nadie las usa.
- `ImageAnnotationNode.tsx`: controles en índigo. Barras de edición de los nodos en gris casi negro.
- `src/App.css`: restos de la plantilla de Vite; ningún archivo lo importa.
- `vite.config.ts`: `theme_color` y `background_color` de la app instalada en gris frío y blanco.

## Foco y teclado
- No existe ninguna regla `:focus-visible` en uso. 22 `outline-none`: los 5 de `FilterPanel`, el de `SearchModal` y el de `IndividualNode` no tienen alternativa; el resto usa un anillo `orange-400` (2,18 sobre crema).
- React Flow quita el contorno a los nodos enfocados: al tabular por el lienzo no se ve dónde se está.
- `App.tsx:202`: el selector de ZIP es un `input` con `hidden`, así que **no se puede llegar a "Subir Social-Link" con teclado**. Lo mismo en el recuadro "Subir Imagen" (`ImageAnnotationNode.tsx:212`), que es un `div` con `onClick`.
- `Escape` no cierra el modal de cierre (los atajos se desactivan con él abierto), `FilterPanel` (estado local de `App.tsx`) ni `GoogleDriveModal`.
- Ningún modal atrapa el foco ni lo devuelve al cerrarse.

## Áreas táctiles (menos de 44px)
- `SelectionToolbar.tsx`: botones de unos 27px y colores de 16px. Se usa también en móvil y tablet.
- `FilterPanel.tsx`: cerrar (24px), pestañas, "Seleccionar todo", desplegables y casillas.
- `SearchModal.tsx:83` (28px), `GoogleDriveModal.tsx` (32px y menos).
- `index.css`: los botones dentro de nodos y los redondos del panel quedan en 40px.
- `Toolbar.tsx` (32px) solo aparece con ratón; se amplía a 40px por comodidad, no por norma.

## Semántica
- 19 botones de solo icono tienen `title` pero no `aria-label`: 9 en `SelectionToolbar`, 4 en `ArrowAnnotationNode`, 3 en `TextAnnotationNode`, 2 en `ImageAnnotationNode`, 1 en `GoogleDriveModal`. Los colores de `SelectionToolbar` anuncian el código hexadecimal.
- Ningún modal tiene `role="dialog"` ni `aria-modal`. El error de `App.tsx:270` no es `role="alert"` y el aviso de `Dock` no es `role="status"`.
- Falta `aria-pressed` / `aria-expanded` en filtros, "Varios", arrastre en cadena y menú móvil. Las etiquetas de los desplegables de `FilterPanel` no están asociadas a su campo.
- `index.html`: `lang="en"` en una aplicación en español.
- `prefers-reduced-motion`: la regla acorta la duración a 0,01ms pero no limita las repeticiones, así que las animaciones infinitas pueden parpadear. Tampoco cubre los movimientos de cámara hechos desde JavaScript (`Dock`, `SearchModal`, `Studio`, `placeNode.ts`, `viewport.ts`).

## Estados que dependen solo del color
- `Toolbar.tsx:148`: filtro activo = botón naranja y un punto ámbar sobre naranja.
- `Dock.tsx`: el botón "Filtros" no indica que hay filtros activos cuando el panel está cerrado.
- `SaveStatusBadge.tsx`: ya usa icono distinto por estado; en móvil solo falta el texto visible.
- Los errores de `App.tsx` ya llevan icono y texto.

# Plan por subtareas

Cada una termina con `npx tsc -b`, `npx vitest run`, revisión visual en escritorio y tamaño móvil, `PROGRESO.md` y commit local.

## 3a — Tokens y lienzo (Hecho, 2026-12-23)
Archivos: `tokens.css`, `index.css`, `GraphCanvas.tsx`, `index.html`, `vite.config.ts`, `src/lib/motion.ts` y las cinco llamadas de cámara.
- [x] Tokens: texto sobre naranja, texto secundario más oscuro, línea fina, sombras cortas (ventana, baldosa, nodo) y aro de selección/foco.
- [x] Rehacer `.bg-surface`, `.bg-accent`, `.console-tile` y `.console-tile-accent`: gradiente corto, bisel, `:active` de 1px y texto oscuro sobre naranja.
- [x] `:focus-visible` global, también en nodos y aristas de React Flow.
- [x] `prefers-reduced-motion` completo, con un ayudante único para las duraciones de cámara.
- [x] `connect-pulse` con `opacity`/`transform` sobre un aro, sin `filter`.
- [x] Aplicar `.graph-canvas` y `<Background>` cálido; `Controls` y `MiniMap` sin blur y con la paleta.
- [x] `lang="es"` y colores de la app instalada.

## 3b — `App.tsx`, cabeceras y modales (Hecho, 2026-12-23)
Archivos: `App.tsx`, `SaveStatusBadge.tsx`, `SearchModal.tsx`, `GoogleDriveModal.tsx` (solo estilo y accesibilidad; montarlo es el bloque 5), `useKeyboardShortcuts.ts`, `tokens.css` y el nuevo `Modal.tsx`.
- [x] Pantalla inicial, cabecera de escritorio y móvil y menú a la paleta DORFIC, sin blur.
- [x] Marco de modal compartido (`Modal.tsx`, sobre `<dialog>`): `role="dialog"`, `aria-modal`, `Escape`, foco atrapado y devuelto. Todo modal nuevo debe usarlo.
- [x] Subida de ZIP accesible con teclado; error con `role="alert"`.

## 3c — Toolbar, SelectionToolbar, Dock, Sidebar y filtros (Hecho, 2026-12-23)
Archivos: `Toolbar.tsx`, `SelectionToolbar.tsx`, `Dock.tsx`, `Sidebar.tsx` y `sidebar/*`, `FilterPanel.tsx`, `PropertiesSheet.tsx`, `Studio.tsx`, `TextStudio.tsx` y los nuevos `CanvasControls.tsx`, `ColorSwatch.tsx`, `sidebar/CollapsibleNote.tsx`, `src/theme/classes.ts` y `useActiveFilterCount.ts`.
- [x] Quitar blur, `transition-all` y sombras grandes.
- [x] `SelectionToolbar`: 44x44px en táctil, `aria-label` y nombres de color; a 360px de ancho cabe en dos filas.
- [x] `FilterPanel`: áreas táctiles, etiquetas asociadas, `Escape` (devuelve el foco al botón) y número de filtros en uso en `Toolbar` y `Dock`.
- [x] `PropertiesSheet`: abrir y cerrar solo con `transform`; el cambio de altura, sin animar. El tirador es un botón accesible con teclado.
- [x] Sustituir `#8b6f5c` y `orange-600` en texto por tokens.
- [x] `Dock` a 360px de ancho: las acciones llevan el icono sobre el rótulo y el nombre del elemento ya no queda tapado (los largos se recortan con puntos suspensivos).
- [x] Botones de zoom de React Flow en español (`CanvasControls.tsx`).

Para campos, tarjetas y rótulos de paneles nuevos, usar las clases de `src/theme/classes.ts`. Un contenedor con la clase `touch-area` da 44px de alto a sus botones y campos en táctil; `focus-inset` dibuja el foco hacia dentro donde el contenedor recorta.

## 3d — Nodos y limpieza (Hecho, 2026-12-23)
Archivos: `src/components/nodes/*` (nuevos `Silhouette.tsx` y `NodeBar.tsx`), `src/lib/contrast.ts`, `ParallelEdge.tsx`, `tokens.css`, `index.css`; borrado `src/App.css`.
- [x] `IndividualNode`: ficha física sin `filter`, aro de selección y etiqueta con sombra mínima. Las formas recortadas (estrella, corazón...) llevan el relieve y el aro en una segunda silueta (`Silhouette.tsx`).
- [x] Nombre siempre en texto oscuro, con el color elegido en el borde; iniciales claras u oscuras según el fondo (`readableInk`).
- [x] `ClusterNode`, `ImageAnnotationNode`, `TextAnnotationNode`, `ArrowAnnotationNode`: sin blur, barras de edición con la paleta (`NodeBar.tsx`), `aria-label`, `aria-pressed` y contraste.
- [x] Recuadro de subir imagen como botón real.
- [x] La exportación a PDF no cambia: el SVG intermedio es idéntico byte a byte antes y después (209 nodos).
- [x] Borrados `src/App.css` y las clases sin uso de `tokens.css` (`.person-node` pasa a `.node-tile`; `.node-created` eliminada).
- [x] `backdrop-blur` y `transition-all` a cero en `src/`.
- [x] Fluidez con 200 personas, 9 elementos más y unas 150 relaciones, medida en Chrome sin ventana (solo comparativa, no equivale a una tableta real):

| | Antes | Después |
|---|---|---|
| Desplazar, CPU 4 veces más lenta | 8 fps | 11 fps |
| Zoom, CPU 4 veces más lenta | 4 fps | 9 fps |

Sin limitar la CPU, antes de corregir las aristas: 117 fps al desplazar y 88 al hacer zoom. Con la CPU limitada **sigue habiendo tirones**: el resto del coste no se ha localizado.

Para barras de edición de nodos nuevas, usar `NodeBar.tsx` (posición fija en pantalla, nunca pegada al nodo); para fichas, `.node-tile` o `Silhouette.tsx`. En `ClusterNode`, el PDF lee el primer `svg g` del nodo: no poner otro `<g>` antes.
