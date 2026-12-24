# Estéticas de VisualPKm: hoja de ruta y tracker

Plan para que la app tenga **estéticas completas**, no "skins" de color. Escrito el 2026-12-23 leyendo el código en `05e155a`. Lo ya hecho está en la tabla de estado.

## Estado

| Bloque | Contenido | Depende de | Estado |
|---|---|---|---|
| 1A | Motor `data-style` / `data-palette`, persistencia y selector | — | Hecho |
| 1B | Tokens por función: quitar los colores y formas escritos a mano | 1A | Hecho (falta comparar en pantalla) |
| 2A | Anatomía `saas` con `light` y `dark` | 1B | Hecho |
| 2B | Las 8 paletas de IDE | 2A | Hecho |
| 3 | Anatomía `dorfic` | 1B | Hecho |
| 4 | Anatomía `aero` | 1B | Hecho |
| 5A | `win95`: barras, botones, campos y modales | 1B | Hecho |
| 5B | `win95`: personas, grupos, uniones y lienzo | 5A | Hecho |
| 6 | Repaso cruzado, rendimiento y documentación | todos | Hecho (falta probar en un móvil real) |
| 7 | Variantes de `dorfic`, `aero` y `win95` | 6 | Hecho (falta probar en un móvil real) |

Un bloque por sesión y `/clear` entre bloques. Los bloques 2A, 3, 4 y 5A no dependen entre sí: se pueden reordenar.

**Plan terminado.** Solo queda la prueba en un móvil o tableta real. El siguiente trabajo es el de la cola de `CLAUDE.md`.

## Punto de partida

**La base actual no es `saas`.** Desde `05e155a` la app es una mezcla de DORFIC y menú de Wii U: gel naranja, marcos blancos, reflejos y cristal. Consecuencias:

- El aspecto actual se conserva como `dorfic` provisional hasta el bloque 3, que lo lleva a DORFIC puro. Su parte de cristal pasa a `aero` en el bloque 4.
- `saas` se construye en el bloque 2A. El último diseño plano, azul y gris, está en `75991e9^`; sirve de referencia, no para restaurarlo: es anterior a las mejoras de foco, táctil y contraste.

**Nombres del encargo y archivos reales**

| Encargo | En el código |
|---|---|
| `TopBar` | Las dos `<header>` de `src/App.tsx` (táctil y escritorio), clase `.app-header` |
| `BottomDock` | `src/components/Toolbar.tsx` (ratón) y `src/components/touch/Dock.tsx` (táctil) |
| `PersonNode` | `src/components/nodes/IndividualNode.tsx` + `Silhouette.tsx` |
| `GroupNode` | `src/components/nodes/ClusterNode.tsx` |
| Uniones | `src/components/edges/ParallelEdge.tsx`; las flechas de punta se crean en `GraphCanvas.tsx` |
| Modales | `src/components/Modal.tsx` (marco común), `SearchModal.tsx`, `GoogleDriveModal.tsx` y el de cierre en `App.tsx` |

**Lo que ya ayuda**
- `src/theme/tokens.css` reúne las clases comunes y `src/theme/styles/dorfic.css`, los colores y el material.
- Las superficies ya usan pocas clases comunes: `bg-surface`, `app-header`, `modal-window`, `modal-header`, `console-tile`, `console-tile-accent`, `tile-pill`, `bg-accent`, `node-tile`, `node-label`.
- `src/theme/classes.ts` reúne campos y tarjetas.

**Lo que estorbaba** (resuelto en 1B)
- Los tokens tienen nombre de color (`--orange-100`, `--cream`), no de función. Muchos `.tsx` usan `bg-orange-50`, `bg-orange-100` o `border-orange-300` directamente.
- Las esquinas son utilidades de Tailwind (`rounded-2xl`...). Las de la escala se cambian con sus variables `--radius-*`, pero `rounded-full` y `rounded-[30px]` no dependen de ellas.
- Hay naranjas fijos en JavaScript: `miniMapNodeColor` y `maskColor` (`GraphCanvas.tsx`), guías y tiradores (`ParallelEdge.tsx`) y colores por defecto (`IndividualNode.tsx`, `ClusterNode.tsx`).
- El nombre de cada relación lleva un halo blanco fijo (`textShadow` en `ParallelEdge.tsx`): sobre un lienzo oscuro se vería como una mancha.

## Arquitectura

### Tres atributos en `<html>`

- **`data-style`** (`saas`, `dorfic`, `aero`, `win95`): la anatomía. Formas, bordes, material, sombras, tipografía y adornos.
- **`data-palette`**: solo los colores. **Solo actúa con `saas`**: las otras tres tienen colores propios, que son parte de su identidad. La paleta elegida se recuerda al cambiar de estética y volver.

- **`data-variant`**: una segunda versión de `dorfic` (`solid`, `floating`), `aero` (`solid`, `glass`) y `win95` (`classic`, `slate`). La primera es la de por defecto y no tiene reglas propias. Con `saas` el atributo no existe. Cada estética recuerda la suya.

Los selectores siempre van combinados: `[data-style="saas"][data-palette="nord"]`.

### Archivos previstos

```
src/theme/
  tokens.css        clases comunes, que solo usan nombres por función
  theme.ts          listas, validación, lectura/escritura y aplicación a <html>
  useTheme.ts       store pequeño de Zustand (estética y paleta)
  styles/           saas.css, dorfic.css, aero.css, win95.css
  palettes.css      colores de las paletas de saas
  variants.css      segunda versión de dorfic, aero y win95
  forced-colors.css contraste alto del sistema, para todas las estéticas
src/components/AppearanceModal.tsx   selector, sobre Modal.tsx
```

### Contrato de tokens

Los componentes solo usan estos nombres; cada estética les da valor. La lista completa es la de `styles/dorfic.css`; aquí van los principales.

| Grupo | Tokens |
|---|---|
| Superficies | `--canvas`, `--panel`, `--panel-raised`, `--panel-tint`, `--panel-strong`, `--hover`, `--hover-strong`, `--selected`, `--scrim`, `--toast-bg` |
| Texto | `--ink`, `--muted-ink`, `--accent-ink`, `--danger-ink` |
| Acento | `--accent`, `--on-accent` |
| Bordes | `--line`, `--field-line`, `--frame`, `--ring-color`, `--ring-line` |
| Forma | `--radius-*` de Tailwind, `--radius-pill`, `--radius-bar`, `--radius-toolbar`, `--radius-button`, `--radius-controls`, `--radius-header`, `--border-w` |
| Material | `--surface-bg`, `--surface-blur`, `--bar-bg`, `--modal-bg`, `--button-bg`, `--accent-bg`, `--header-bg`, sus sombras y sus variantes `-hover` y `-pressed` |
| Lienzo | `--canvas-bg`, `--canvas-dot`, `--selection-bg`, `--handle-bg`, `--minimap-node`, `--minimap-group`, `--minimap-mask` |
| Nodos y uniones | `--person-*`, `--label-*`, `--group-*`, `--edge-casing`, `--edge-label-halo`, `--edge-guide` |
| Fijos (en `tokens.css`) | `--swatch-ink`, `--studio-bg`, `--on-dark` |
| Letra | `--font-ui` |

### Reglas

1. **CSS primero.** La anatomía se cambia con clases, pseudoelementos y tokens. Un componente solo consulta `useTheme` si necesita elementos distintos en el DOM (por ejemplo, la barra de título de `win95`), con un selector que devuelva solo la estética.
2. **Misma geometría.** Ninguna estética cambia el tamaño de los nodos (persona: 80 × 80), su posición ni sus `Handle`. Los adornos van por dentro o por fuera sin ocupar espacio. Si no, el mapa se descolocaría al cambiar de estética.
3. **El contenido del usuario no se toca.** Se respetan la forma de personas y grupos, los colores elegidos y los de la taxonomía. "Esquinas cuadradas" se aplica a la interfaz, no convierte en cuadrado a una persona con forma de corazón.
4. **La elección no es parte del documento.** Va en `localStorage`, nunca en `state.json`, el ZIP ni el historial de deshacer. Cambiarla no marca el mapa como modificado.
5. **El PDF no cambia.** Ver el apartado siguiente.
6. **Siguen vigentes** el rendimiento y la accesibilidad de `docs/DISENO_DORFIC.md`: animar solo `transform` y `opacity`, una sola sombra exterior por nodo, sin `backdrop-filter` en nodos ni en táctil, 44px táctiles, foco visible y contraste AA. La dirección visual de ese documento pasa a regir solo para `dorfic`.
7. **Sin fuentes ni librerías nuevas.** Cada estética usa fuentes del sistema.

### Trampas conocidas

`src/lib/pdfExporter.ts` lee el DOM del lienzo. Para no romperlo:

- **Grupos:** lee el primer `svg g` del nodo (atributos `fill`, `stroke`, `stroke-width`, `stroke-dasharray`) y el `h3`. No poner otro `<g>` antes ni quitar el `h3`. Los cambios de aspecto van por CSS, que gana al atributo sin modificarlo, como ya hace `.group-shape.is-plain`.
- **Uniones:** clona el SVG con sus estilos en línea. Una `var(--...)` en línea llegaría al PDF sin resolver: ahí se deja el color real. Lo que sea solo de pantalla lleva `data-export-ignore`.
- **Nombres de relación:** lee `style.color` y el primer `translate(x, y)` de `style.transform`. No moverlos a una clase.
- **Personas:** toma la primera `<img>` del nodo como foto. Los adornos no pueden ser una `<img>` anterior.

Otras:

- **El trazo discontinuo de un grupo significa algo:** indica que el arrastre en cadena está desactivado. Si una estética lo quita, el estado queda en el botón del candado, que ya tiene icono e indicación accesible propios.
- **El trazo discontinuo de una unión también:** viene del tipo de relación o de que ha terminado. No se cambia.
- **`backdrop-filter` atrapa a los hijos con `position: fixed`:** la cabecera no puede llevarlo, por el menú móvil.
- **Prioridad en Tailwind 4:** las reglas de `tokens.css` van fuera de capas y ganan a las utilidades. Una regla de estética puede anular sin querer un `rounded-*` o un `border-*`.
- **Studio** (`touch/Studio.tsx`, `touch/TextStudio.tsx`) es un editor oscuro a pantalla completa, con blancos a propósito. Solo adapta botones y esquinas.

## Al cerrar cada bloque

- [ ] `npx tsc -b` y `npx vitest run` en verde.
- [ ] Revisión en 1280px y 360px: inicio, mapa, persona y grupo seleccionados, panel de propiedades, filtros, buscador y modal de cierre.
- [ ] Las estéticas ya terminadas siguen igual.
- [ ] El PDF del mismo mapa sale igual con la estética nueva y con la anterior.
- [ ] Contraste calculado con `contrastRatio` (`src/lib/contrast.ts`): 4,5 en texto; 3 en bordes de campos y aro de foco.
- [ ] `TEMAS.md` y `PROGRESO.md` actualizados, y commit local sin push.

---

## Bloque 1A: motor, persistencia y selector

**Estado:** Hecho (2026-12-23)
**Objetivo:** poder elegir y recordar una estética, sin que cambie todavía ningún píxel.
**Archivos:** `src/theme/theme.ts` y `useTheme.ts` (nuevos, con test), `src/components/AppearanceModal.tsx` (nuevo, con test), `index.html`, `src/main.tsx`, `src/App.tsx`, `src/store/useUI.ts`, `src/hooks/useKeyboardShortcuts.ts`.

- [x] Tipos y listas de estéticas y paletas. Cada estética indica si está disponible: al empezar, solo `dorfic`.
- [x] Claves `visual-pkm:style` y `visual-pkm:palette`, con el mismo prefijo que las existentes. Un valor desconocido o un `localStorage` bloqueado no puede dar error: se usa el valor por defecto.
- [x] Aplicar los atributos en un script corto en el `<head>` de `index.html`, para que no haya un destello al cargar. `theme.ts` los mantiene después.
- [x] Actualizar también `color-scheme` y `<meta name="theme-color">` (hoy no existe). El color de la app instalada (`vite.config.ts`) es fijo y se queda como está.
- [x] `AppearanceModal` sobre `Modal.tsx`: estéticas como grupo de opciones (`radiogroup`) con miniatura y nombre; paletas debajo, solo con `saas`. El cambio se ve al momento.
- [x] Accesos: pantalla de inicio, cabecera de escritorio y menú móvil.
- [x] Con el modal abierto solo responde `Escape`, igual que con el de Drive.

**Terminado cuando:** la elección sobrevive a recargar, no marca el mapa como modificado y la app se ve igual que antes.

**Para los bloques siguientes**
- Para que una estética se pueda elegir: `available: true` en `STYLES` (`theme.ts`) y su entrada en el script de `index.html`. Una paleta nueva también va en los dos sitios. `theme.test.ts` falla si no coinciden.
- Las estéticas sin hacer salen en el selector desactivadas, con "Próximamente".
- Los colores de lienzo de `aero` y `win95` son provisionales: se fijan en el bloque de cada una.

## Bloque 1B: tokens por función

**Estado:** Hecho (2026-12-24), salvo la comparación en pantalla
**Objetivo:** que una estética pueda cambiarlo todo desde su CSS. También sin cambios visibles.
**Archivos:** `tokens.css`, `index.css`, `classes.ts`, `styles/dorfic.css` (nuevo) y los `.tsx` con colores o formas fijos.

- [x] Definir el contrato de tokens y mover los valores actuales a `styles/dorfic.css`.
- [x] Sustituir en `.tsx` y `classes.ts` los `bg-orange-*`, `border-orange-*` y `text-orange-*` por tokens de función.
- [x] Revisar los `bg-white` y `text-white`: se quedan los de Studio y los que van sobre un color elegido por el usuario.
- [x] Esquinas: `rounded-full` y `rounded-[...]` de botones y barras pasan a `--radius-pill` o a clases comunes. Los círculos de color siguen redondos.
- [x] Clases con nombre para lo que cada estética redibuja: persona, grupo, título de grupo, botón de barra (`dockItem`, `BarButton`), cabecera y nombre de relación.
- [x] `ParallelEdge.tsx`: halo del nombre, guías y tiradores por token. Añadir el trazo de contraste bajo la línea (`--edge-casing`, con `data-export-ignore`), transparente por ahora.
- [x] Minimapa por token.
- [ ] Capturas de antes y después, a 1280px y 360px. **Sin hacer:** el script con Chrome se colgó y se canceló. Los valores se han trasladado uno a uno y pasan `tsc` y los tests, pero nadie ha visto el resultado en el navegador ni ha comparado el PDF.

**Terminado cuando:** las capturas coinciden y no quedan utilidades `*-orange-*` en `src/`. Si no cabe en una sesión, cortar por carpetas: primero interfaz, después nodos y uniones.

**Para los bloques siguientes**
- Una estética nueva es un archivo `styles/<nombre>.css` con todos los nombres de `styles/dorfic.css` (menos los "internos") bajo `[data-style="<nombre>"]`, más su `@import` en `index.css`. Un nombre sin valor no avisa: ese color o sombra desaparece.
- Los ajustes para táctil van en `[data-style="<nombre>"].touch-ui`. Los de `prefers-reduced-transparency` tienen que repetir ese selector o pierden en móvil.
- Clases para redibujar piezas: `app-header`, `app-toolbar`, `modal-header`, `bar-button` (con `is-active`), `person-node`, `person-frame`, `person-photo`, `node-label`, `group-shape` (con `is-plain` si no tiene color propio), `group-title`, `edge-casing`, `edge-label`, `edge-handle`.
- `--edge-casing` vale `none` en `dorfic`: el trazo ya está en cada unión, 4px más ancho que la línea, y no se pinta.
- Siguen a mano a propósito: las miniaturas del selector, el fondo blanco tras las fotos, la paleta que elige el usuario, Studio y los atributos del grupo que lee el PDF.
- `button.rounded-full` da los 44px táctiles a los círculos de color en `index.css`: no cambiar esa clase en ellos.

## Bloque 2A: anatomía `saas` (`light` y `dark`)

**Estado:** Hecho (2026-12-24)
**Objetivo:** un estilo plano, limpio y neutro, y la prueba de que el lienzo funciona en oscuro.
**Archivos:** `styles/saas.css`, `palettes.css` y `palettes.test.ts` (nuevos), `theme.ts`, `index.html`, `tokens.css`, `styles/dorfic.css` (solo tokens nuevos), `contrast.ts`, `ParallelEdge.tsx`, `TextBlock.tsx`, `TextAnnotationNode.tsx` y `ArrowAnnotationNode.tsx`.

| Pieza | Aspecto |
|---|---|
| Barras | Cabecera a todo el ancho, pegada arriba, con una línea inferior. Barra de herramientas flotante, compacta, con borde de 1px |
| Botones | Planos, esquinas de 8px, sin brillo. El principal, en color de acento liso |
| Persona | Foto sin marco de pegatina, borde de 2px y nombre en texto simple con fondo liso |
| Grupo | Relleno muy tenue, borde fino y título como etiqueta pequeña |
| Uniones | Línea limpia; nombre en una pastilla del color del lienzo |
| Modales y paneles | Fondo liso, título sin banda de color, una sombra suave |
| Selección | Aro de 2px en color de acento, con separación |

- [x] Anatomía completa según la tabla.
- [x] Paletas `light` y `dark`.
- [x] Lienzo oscuro: trazo de contraste claro bajo las uniones. La taxonomía tiene tanto `#000000` como `#F5F5F5`, así que hace falta en claro y en oscuro, con distinto tono.
- [x] Textos sin fondo y flechas del usuario: su color guardado (por defecto `#1e293b` y `#475569`) casi desaparece en oscuro. Darles un contorno solo de pantalla, sin cambiar el dato.
- [x] Nombres de relación oscuros legibles en `dark`, sin tocar `style.color`.

**Terminado cuando:** un mapa con todos los tipos de relación se lee entero en `light` y en `dark`.

**Comprobado** en Chrome sin ventana, con las 54 relaciones de la taxonomía: el nombre de relación con menos contraste da 5,19 en `light` y 5,99 en `dark`; el SVG del que sale el PDF es idéntico en `dorfic`, `light` y `dark`; quitar los contornos nuevos no cambia ningún píxel de `dorfic`. Sin probar: un móvil real y otros navegadores.

**Para los bloques siguientes**
- `colorTone` (`contrast.ts`) marca los colores muy claros (`is-pale`) u oscuros (`is-deep`). Cada estética decide su contorno con `--contour-pale` y `--contour-deep`: `transparent` si no hace falta, nunca `none` (se usan dentro de `text-shadow`). Los colores intermedios de las uniones usan `--edge-casing`.
- `--edge-label-fill` cambia en pantalla el color del nombre de relación sin tocar `style.color`. En `saas` fija una luminosidad con `oklch(from currentcolor ...)`; sin esa función, el nombre sale en `--ink`.
- `--header-ink` es nuevo: color del texto de `modal-header`.
- Una paleta nueva se añade en `palettes.css`, `theme.ts` e `index.html`. `palettes.test.ts` ya recorre todas: tokens que faltan y contraste (adelanta el test de 2B).
- El editor de texto táctil (`TextStudio`) no lleva contorno: con el color por defecto sobre su fondo oscuro el texto se lee mal, igual que antes de este bloque.

## Bloque 2B: paletas de IDE

**Estado:** Hecho (2026-12-24)
**Objetivo:** añadir 8 paletas a `saas` cambiando solo colores.
**Archivos:** `palettes.css`, `theme.ts`, `index.html`, `AppearanceModal.tsx`, `contrast.ts` y los tests de paletas, tema y selector.

Valores de partida, por comprobar con la fuente oficial de cada tema al implementarlos:

| Paleta | Tipo | Lienzo | Panel | Realce | Texto | Secundario | Acento | Peligro |
|---|---|---|---|---|---|---|---|---|
| `catppuccin-latte` | Clara | `#eff1f5` | `#e6e9ef` | `#ccd0da` | `#4c4f69` | `#6c6f85` | `#8839ef` | `#d20f39` |
| `catppuccin-mocha` | Oscura | `#1e1e2e` | `#181825` | `#313244` | `#cdd6f4` | `#a6adc8` | `#cba6f7` | `#f38ba8` |
| `dracula` | Oscura | `#282a36` | `#21222c` | `#44475a` | `#f8f8f2` | `#6272a4` | `#bd93f9` | `#ff5555` |
| `nord` | Oscura | `#2e3440` | `#3b4252` | `#434c5e` | `#eceff4` | `#d8dee9` | `#88c0d0` | `#bf616a` |
| `tokyo-night` | Oscura | `#1a1b26` | `#16161e` | `#292e42` | `#c0caf5` | `#565f89` | `#7aa2f7` | `#f7768e` |
| `gruvbox-dark` | Oscura | `#282828` | `#3c3836` | `#504945` | `#ebdbb2` | `#a89984` | `#fe8019` | `#fb4934` |
| `solarized-light` | Clara | `#fdf6e3` | `#eee8d5` | `#eee8d5` | `#073642` | `#586e75` | `#268bd2` | `#dc322f` |
| `monokai` | Oscura | `#272822` | `#3e3d32` | `#49483e` | `#f8f8f2` | `#75715e` | `#a6e22e` | `#f92672` |

El texto principal cumple AA en todas. **Estos colores no llegan a 4,5 como texto sobre su panel** y necesitan un tono ajustado:

| Uso | Paletas y ratio actual |
|---|---|
| Secundario | monokai 2,23 · tokyo-night 2,91 · dracula 3,36 · latte 4,06 · gruvbox 4,17 · solarized 4,39 |
| Peligro | nord 2,46 · monokai 2,89 · gruvbox 3,37 · solarized 3,77 · latte 4,46 |
| Acento | solarized 3,00 · latte 4,45 |

- [x] Añadir las 8 paletas con los tonos corregidos y anotar qué se ha cambiado.
- [x] Texto sobre el botón principal: blanco solo cumple en `latte` (5,41). En las seis oscuras, texto oscuro. En `solarized-light` el blanco da 3,68: oscurecer el acento del botón.
- [x] Test que recorra todas las paletas y compruebe los pares de texto.
- [x] Selector con muestra de colores y nombre, agrupado en claras y oscuras.

**Terminado cuando:** el test de contraste pasa en las 10 paletas de `saas`.

**Cambios respecto a la tabla de partida.** Los valores se comprobaron en el repositorio oficial de cada tema (Monokai, en el que trae VS Code). Donde no llegaban a 4,5 se ha movido la luminosidad lo justo, manteniendo el tono. El mínimo se exige sobre todas las superficies (panel, realce, selección...), no solo sobre el panel:

| Paleta | Secundario | Peligro | Acento como texto | Acento del botón |
|---|---|---|---|---|
| `catppuccin-latte` | `#56586d` | `#b6002d` | `#781fdb` | oficial |
| `solarized-light` | `#4b6067` | `#bc0614` | `#00619a` | `#077bc1` |
| `catppuccin-mocha` | oficial | oficial | oficial | oficial |
| `dracula` | `#97a9de` | `#fe8881` | `#c096fc` | oficial |
| `nord` | oficial | `#ffb6ba` | `#9ad2e2` | oficial |
| `tokyo-night` | `#8792bf` | oficial | oficial | oficial |
| `gruvbox-dark` | `#c5b6a0` | `#ff9f8f` | `#ffa166` | oficial |
| `monokai` | `#aeaa95` | `#ff829d` | oficial | oficial |

- Monokai: el panel es `#1e1f1c` (el de la barra lateral oficial), no `#3e3d32`, que en el tema es un color de realce.
- Solarized: realce propio `#ddd6c1`, porque el de la tabla era igual al panel.
- Bordes, fondos intermedios y minimapa son mezclas de los colores de cada tema.
- `colorTone` marca como oscuro hasta 5,1 (antes 5), para que ningún gris se pierda en `nord`. Los grises límite de `latte` ya cumplen.

**Comprobado** en Chrome sin ventana, con las 54 relaciones: el SVG del PDF es idéntico en las 10 paletas; el nombre de relación con menos contraste da 4,74 (`nord`). Las 8 nuevas se han visto a 1280px; a 360px, solo el selector. Sin probar: un móvil real.

## Bloque 3: anatomía `dorfic`

**Estado:** Hecho (2026-12-24)
**Objetivo:** DORFIC reconocible: naranja vitamina, plástico brillante y gráfica de los 2000.
**Archivos:** `styles/dorfic.css`, `dorfic.test.ts` (nuevo), `tokens.css`, `styles/saas.css` (solo un token), `docs/DISENO_DORFIC.md`; clases y capas en `ClusterNode.tsx`, `IndividualNode.tsx`, `Silhouette.tsx`, `ParallelEdge.tsx`, `App.tsx`, `EntityHeader.tsx`, `FilterPanel.tsx`, `SaveStatusBadge.tsx` y `AppearanceModal.tsx`.

| Pieza | Aspecto |
|---|---|
| Barras | Naranja intenso con marco blanco grueso y arcos concéntricos en un extremo |
| Botones | Físicos: canto inferior visible que se hunde 2-3px al pulsar |
| Persona | Ficha brillante con marco blanco de 4px, canto de color y un destello nítido |
| Grupo | Bandeja con marco blanco grueso, trama de puntos en una esquina y título en cápsula naranja |
| Uniones | Línea gruesa de puntas redondas con borde blanco; nombre en pegatina blanca |
| Modales y paneles | Cabecera naranja con trama de semitonos y arcos; cuerpo blanco |
| Selección | Doble aro, naranja y oscuro |
| Lienzo | Blanco cálido, con arcos grandes muy tenues en las esquinas |

- [x] Separar lo que es cristal de Wii U (transparencias, desenfoque) y reservarlo para `aero`.
- [x] Arcos y semitonos con gradientes de CSS, solo en superficies fijas: nunca repetidos en cada persona.
- [x] Botones con canto: al pulsar se mueve con `transform` y la sombra cambia de golpe.
- [x] Fichas, bandejas, uniones y modales según la tabla.
- [x] Contraste: el blanco sobre naranja actual no llega a AA (2,86 y 3,50), aunque se aceptó expresamente. Mantenerlo solo en rótulos grandes en negrita o usar un naranja más oscuro detrás del texto.
- [x] Reescribir la dirección visual de `docs/DISENO_DORFIC.md`: hoy mezcla las dos estéticas.

**Terminado cuando:** no queda nada translúcido y se distingue de `aero` de un vistazo.

**Decisiones**
- El interior del grupo sigue siendo translúcido: opaco, taparía al grupo de debajo cuando dos se solapan. Todo lo demás es opaco, salvo los velos y el minimapa.
- El título del grupo pasa al borde superior de la bandeja, solo en pantalla. En el PDF sigue en el centro.
- El blanco sobre naranja ya cumple AA en rótulos pequeños (4,53 o más) y 3:1 en los grandes.
- El grosor de las uniones no cambia, porque distingue tipos de relación: lo que engorda es el borde blanco.

**Comprobado** en Chrome sin ventana, a 1280, 1000 y 360px (móvil emulado): el SVG del PDF es idéntico al anterior; `saas` en claro y en oscuro no cambia ni un píxel; se leen las 54 relaciones. Con 200 personas y 250 uniones, mover el lienzo cuesta lo mismo que antes (unos 21 ms por fotograma, sin GPU). Sin probar: un móvil o una tableta real y otros navegadores.

**Para los bloques siguientes**
- `--piece` llega en línea en `.piece` (persona y grupo) con el color elegido por el usuario; sin color, no existe.
- Capas nuevas, sin pintar por defecto: `.cluster-side` (canto del grupo), `.group-halftone` (trama recortada a la forma) y `.edge-rim` (contorno exterior de la unión, token `--edge-rim`; `none` si no se usa). `.cluster-relief` y `.cluster-ring` llevan tres copias de la forma y la del medio está oculta.
- Clases nuevas para redibujar: `app-title`, `header-key`, `save-badge`, `panel-header`, `panel-kind`, `filter-panel`, `start-card`, `group-body`, `group-lock`, `silhouette-drop`.
- Para comparar capturas entre estéticas, ajustar la vista después de cambiar: el alto de la cabecera varía.

## Bloque 4: anatomía `aero`

**Estado:** Hecho (2026-12-24)
**Objetivo:** Frutiger Aero y menú de Wii U: cristal, luz y profundidad suave.
**Archivos:** `styles/aero.css`, `aero.test.ts` y `docs/DISENO_AERO.md` (nuevos); `theme.ts`, `index.html`, `index.css` y la miniatura de `AppearanceModal.tsx`. Ningún componente del mapa ha cambiado.

| Pieza | Aspecto |
|---|---|
| Barras | Cristal esmerilado con un reflejo curvo en la mitad superior |
| Botones | Cápsulas de cristal con brillo de cúpula; el principal, de gel azul o aguamarina |
| Persona | Burbuja: reflejo en cúpula sobre la foto y sombra suave debajo |
| Grupo | Bandeja translúcida **sin borde discontinuo**, con filo luminoso y sombra interior |
| Uniones | Línea con halo claro; nombre en cápsula translúcida |
| Modales y paneles | Ventana de cristal con cabecera brillante |
| Selección | Aro celeste con línea oscura fina |
| Lienzo | Cielo muy claro, de celeste a blanco verdoso, sin imágenes |

- [x] Desenfoque real solo en `bg-surface` y en escritorio. Cabecera, nodos y táctil usan un cristal simulado con gradientes.
- [x] Cúpula de la persona con un pseudoelemento recortado a su forma, sin tapar la cara: como mucho el 45% superior y con poca opacidad.
- [x] Grupo sin guiones mediante `stroke-dasharray: none` en CSS. Comprobar que el candado se entiende por sí solo.
- [x] Sombras suaves de una sola capa en los nodos; en táctil, sin difuminar.
- [x] `prefers-reduced-transparency`: todo opaco.
- [x] Medir con 200 personas y la CPU limitada. Referencia, de `PROGRESO.md`: unos 18 fps al hacer zoom y 18-20 al desplazar.

**Terminado cuando:** el rendimiento no baja de la referencia y el texto cumple AA también con nodos oscuros detrás del cristal.

**Decisiones**
- La persona conserva la forma elegida: es una ficha de cristal con cúpula, no siempre una burbuja redonda.
- El candado encendido (gel azul) o apagado (cristal claro) sustituye a los guiones del grupo.
- Los rótulos de la interfaz van sin mayúsculas forzadas, también el título de grupo y el nombre de relación. Solo en pantalla.
- El panel lateral y la portada no desenfocan: no tienen nada detrás.

**Comprobado** en Chrome sin ventana, a 1280 y 360px (móvil emulado): el SVG del PDF es idéntico; `dorfic` y `saas` (clara y oscura) no cambian ni un píxel; el nombre de relación con menos contraste da 5,00 en el peor caso, con negro detrás de la cápsula. Con 200 personas, 250 uniones y CPU ×4, sin GPU: desplazar a 20-22 fps y zoom a 26-28 (`dorfic`, en la misma prueba: 10 y 24). Sin probar: un móvil o tableta real y otros navegadores.

**Para los bloques siguientes**
- Chrome sin ventana hereda los «Efectos de transparencia» de Windows. Si están apagados, las capturas y mediciones salen sin cristal: hay que emular `prefers-reduced-transparency: no-preference`.
- `aero.test.ts` comprueba que la estética da valor a todos los tokens de `dorfic` que usan las clases comunes: sirve de modelo para `win95`.

## Bloque 5A: `win95`, la interfaz

**Estado:** Hecho (2026-12-24)
**Objetivo:** que todo lo que rodea al lienzo parezca Windows 95.
**Archivos:** `styles/win95.css` y `win95.test.ts` (nuevos); `theme.ts`, `index.html`, `index.css`, `tokens.css` (solo `.title-close`); `App.tsx` (botón de cerrar) y clases con nombre en `Toolbar.tsx`, `Dock.tsx`, `PropertiesSheet.tsx`, `FilterPanel.tsx`, `SearchModal.tsx` y `EdgeProperties.tsx`.

| Pieza | Aspecto |
|---|---|
| Colores | Gris `#c0c0c0`, azul marino `#000080`, blanco, `#808080` y negro |
| Biseles | Cuatro líneas de 1px con `box-shadow` interior: levantado, hundido y campo |
| Barra superior | Barra de título azul con texto blanco; los botones, en gris |
| Barra inferior | Barra de tareas pegada abajo, a todo el ancho, con "Persona" en el lugar del botón Inicio |
| Botones | Bisel que se invierte al pulsar; las opciones activas quedan hundidas |
| Modales y paneles | Ventana con barra de título y botón de cerrar cuadrado |
| Campos | Hundidos, fondo blanco; casillas cuadradas y desplazamiento clásico |
| Letra | `"MS Sans Serif", Tahoma, "Segoe UI", sans-serif` |

- [x] Esquinas a `0` con las variables `--radius-*` y `--radius-pill`.
- [x] Tres biseles como tokens, reutilizados en todo.
- [x] Botón de cerrar visible en los modales que no lo tengan, con `aria-label`.
- [x] Foco: el punteado clásico interior más una línea exterior. El punteado solo se ve poco.
- [x] Texto desactivado: `#808080` sobre gris da 2,17. Usar `#404040` (5,70) para el texto secundario y reservar el gris para lo desactivado.
- [x] En táctil, controles de 44px aunque el original fuera más pequeño.
- [x] Sin transiciones ni animación de entrada: los cambios son inmediatos.

**Terminado cuando:** no queda ninguna esquina redonda en la interfaz, salvo los círculos de color.

**Decisiones**
- Ya se puede elegir en el selector. Personas, grupos y uniones llevan colores provisionales, legibles sobre el verde azulado, hasta el 5B.
- Solo el modal de salida no tenía botón de cerrar. Está en el DOM con la clase `title-close`, oculto en las otras estéticas.
- Al pulsar, el contenido baja 1px y el botón no se mueve de su sitio. Las opciones encendidas quedan hundidas y con trama de píxeles.
- Los botones van sin negrita, salvo «Persona», como Inicio. La negrita usa Tahoma, porque MS Sans Serif no tiene propia y salía emborronada.
- La barra de tareas ocupa todo el ancho del lienzo: con el panel de propiedades abierto, acaba donde empieza el panel. «Persona» va primero por CSS (`order`), y el tabulador sigue ese orden en los navegadores con `reading-flow`.
- El fondo de los modales es la trama negra de «Apagar el sistema».
- En táctil, el desplazamiento es el del sistema.

**Comprobado** en Chrome sin ventana, a 1280 y 360px (móvil emulado): las capturas de `dorfic`, `saas` (clara y oscura) y `aero` son idénticas a las de antes del bloque; el SVG del PDF es el mismo en las cuatro estéticas; lo único redondo en la interfaz son los círculos de color y las miniaturas de otras estéticas; en táctil ningún botón ni campo baja de 44px. Sin probar: un móvil real, Firefox y Safari, y los editores táctiles (Studio).

**Para el bloque 5B**
- Biseles como tokens: `--bevel-raised`, `--bevel-sunken`, `--bevel-field` y `--bevel-window` (por fuera, si los hijos llegan al borde). Un control guarda el suyo en `--bevel` para que el foco lo conserve.
- `win95.test.ts` prohíbe por ahora los selectores de personas y grupos: hay que cambiar ese caso por otro que compruebe que la forma elegida se respeta.
- Siguen redondos los tiradores (`rz-dot`, `edge-handle`), el botón de giro y las esquinas del grupo cuadrado, que vienen de su trazado.
- Dentro de `.react-flow` el aro de foco ya es blanco con línea negra.

## Bloque 5B: `win95`, el lienzo

**Estado:** Hecho (2026-12-24)
**Objetivo:** personas, grupos y uniones con anatomía de escritorio clásico.
**Archivos:** `styles/win95.css`, `win95.test.ts`; en `IndividualNode.tsx` y `ClusterNode.tsx`, solo el atributo `data-shape` y, en el grupo, `--piece-ink`. Los tiradores y las uniones se han resuelto solo con CSS.

| Pieza | Aspecto |
|---|---|
| Persona | Placa gris biselada de 80 × 80 con la foto dentro, recortada a la forma elegida. Nombre debajo, como un icono de escritorio; azul marino con texto blanco al seleccionarla |
| Grupo cuadrado | Ventana: barra de título con el nombre, marco biselado e interior translúcido |
| Grupo con otra forma | Mantiene su forma, con borde de dos tonos y el nombre en una barra de título suelta |
| Uniones | Línea sin halo y nombre en un recuadro amarillo claro, como una ayuda emergente |
| Selección | Recuadro punteado clásico y línea exterior |
| Tiradores | Cuadrados pequeños azul marino, con la misma zona de agarre |
| Lienzo | Verde azulado `#008080`, sin puntos |

- [x] Barra de título del grupo reutilizando el `h3` y el botón de arrastre en cadena existentes. Solo se colorea: no añade botones falsos de minimizar o maximizar.
- [x] Color elegido por el usuario: en el grupo, tiñe la barra de título con texto de `readableInk`; en la persona, un filete interior.
- [x] Interior del grupo translúcido, para ver los nodos y las uniones de debajo. La zona que recibe clics no cambia.
- [x] Uniones sobre `#008080`: varios colores de la taxonomía son verdes o azulados. Usar el trazo de contraste claro del bloque 1B.
- [x] Aro de foco visible sobre `#008080`: el azul marino da 3,35 y el blanco 4,77.
- [x] Comprobar que redimensionar sigue sin parpadeo.

**Terminado cuando:** todas las formas de persona y de grupo se reconocen y el PDF sigue igual.

**Decisiones**
- La placa ocupa los 80px del nodo y la foto, 66px dentro, en un hueco hundido que sigue la forma elegida. El filete lleva el color del usuario; sin color, es gris.
- El nombre de la persona va en blanco sobre el verde del escritorio, también encima de un grupo. El color elegido ya no tiñe su borde.
- El interior del grupo es siempre gris translúcido: el color elegido solo está en la barra de título.
- Sin guiones en el borde del grupo: el arrastre en cadena lo dice el botón, levantado o hundido. Como en `aero`.
- El grupo cuadrado tiene las esquinas rectas, así que ahí la zona de clic gana el pico que antes era redondo. En las otras formas no cambia.
- Un título largo ocupa varias líneas en vez de cortarse.
- El nombre de la relación va en negro: el color de la relación queda en la línea.
- La punta de flecha lleva borde blanco; en verdes como el de «Alumno» no se distinguía del lienzo.

**Comprobado** en Chrome sin ventana, a 1280 y 360px (móvil emulado): las capturas de `dorfic`, `saas` (clara y oscura) y `aero` son idénticas a las de antes del bloque y el SVG del PDF es el mismo en todas; se distinguen las 10 formas de persona y las 10 de grupo; se ven las 53 relaciones; al redimensionar, el marco y la forma coinciden en todos los fotogramas (0,03px como mucho). Sin probar: un móvil real, Firefox y Safari, y el rendimiento con 200 personas, que se mide en el bloque 6.

**Para el bloque 6**
- Los tiradores de las flechas sueltas (`ArrowAnnotationNode.tsx`) siguen redondos: son círculos SVG y necesitan cambiar el componente.
- Las imágenes redondeadas y los textos con fondo conservan sus esquinas, que son elección del usuario y salen en el PDF.
- La punta de flecha de una unión entre personas queda tapada por la ficha en todas las estéticas; solo se ve si apunta a un grupo.

## Bloque 6: repaso final

**Estado:** Hecho (2026-12-24), salvo la prueba en un móvil o tableta real
**Archivos:** `forced-colors.css` y `contract.test.ts` (nuevos, en `src/theme/`); `index.css`, `styles/dorfic.css`, `styles/win95.css`, `win95.test.ts`, `ArrowAnnotationNode.tsx` y `GraphCanvas.tsx`.

- [x] Recorrer las 4 estéticas y las 10 paletas a 1280, 820 y 360px, en modo ratón y táctil.
- [x] Cambiar de estética con un mapa grande abierto, con un nodo en edición y con cada modal abierto.
- [x] Medir desplazamiento y zoom en las 4 estéticas con el mismo mapa de 200 personas.
- [x] Tamaño del CSS final y retirada de tokens y clases sin uso.
- [x] `prefers-reduced-motion`, `prefers-reduced-transparency` y modo de contraste alto de Windows (`forced-colors`).
- [x] Notas pendientes del 5B: tiradores de las flechas sueltas. Las otras dos (esquinas de imágenes y textos, y punta de flecha tapada) son comportamientos aceptados.
- [ ] Prueba en un móvil o tableta real. **Sin hacer:** hace falta el aparato.

**Corregido**
- **Flechas sueltas en `win95`:** tiradores cuadrados. Cada uno es ahora una zona de agarre transparente (`.arrow-grip`) y un dibujo (`.arrow-dot`) cuya forma pone el CSS. La zona de agarre mide lo mismo que antes en todas las estéticas.
- **Modales de `dorfic`:** los centrados salían pegados abajo, porque el `margin-bottom` del canto anulaba el centrado. El hueco va ahora en el velo.
- **Barra de herramientas:** el minimapa la pisaba en `saas`, `dorfic` y `aero` a 1280px, y los controles de zoom también a 820px con el panel abierto. Ahora suben según el ancho del lienzo, con consultas de contenedor sobre `.react-flow`.
- **Contraste alto:** las ventanas quedaban transparentes sobre el mapa y se perdían las muestras de color, los iconos y la opción elegida. `forced-colors.css` lo resuelve para todas las estéticas; el mapa conserva sus colores.
- **Cerrar en el modal de salida de `win95`:** medía 44 × 42 en táctil; ahora, 44 × 44.
- **CSS:** Tailwind solo busca clases en `src`; antes también generaba las que se nombran en los `.md`. Retirado `--orange-600`, el único token sin uso.

**Comprobado** en Chrome sin ventana, con ratón y táctil emulados
- Sin contar los arreglos de arriba, la portada y el mapa se ven igual que antes. El SVG del PDF es el mismo en todas las estéticas, también con una flecha suelta.
- Cambiar de estética no cambia el tamaño ni la posición de ningún nodo, no marca el mapa como modificado y no interrumpe un nombre a medio escribir ni cierra el modal abierto.
- Los tres tiradores de la flecha se arrastran y se deshacen con ratón en las 4 estéticas. En táctil solo se ha comprobado la zona de agarre.
- Con movimiento reducido no queda ninguna animación ni transición; con transparencia reducida, ningún desenfoque.
- CSS final: 114 KB, 22 KB comprimido. Casi igual que antes del bloque: lo retirado compensa en parte las reglas nuevas.

**Rendimiento:** compilación final, 200 personas, 8 grupos, 250 uniones, CPU ×4 y sin GPU, en fps:

| Estética | Desplazar | Zoom |
|---|---|---|
| `saas` | 12 | 39 |
| `dorfic` | 12 | 29 |
| `aero` | 10 | 25 |
| `win95` | 12 | 32 |

- Una medición por estética, y la media de cuatro en `aero`, que varía entre 20 y 34 al hacer zoom. Este bloque no ha cambiado el rendimiento: antes y después dan lo mismo, dentro de esa variación.
- Las cuatro son parecidas al desplazar, así que ahí no manda la estética. No llega a los 18-20 fps de referencia de `PROGRESO.md`, pero aquella medición es de otra sesión y no se puede comparar directamente.

**Para el futuro**
- `contract.test.ts` falla si queda un token sin uso o se usa uno sin valor.
- Una superficie nueva con degradado tiene que añadirse a la lista de `forced-colors.css`, o será transparente con contraste alto.
- Una regla `.touch-ui` de `index.css` gana a una de estética con la misma especificidad, porque va después.

## Bloque 7: variantes

**Estado:** Hecho (2026-12-24), salvo la prueba en un móvil o tableta real
**Objetivo:** dos versiones de `dorfic`, `aero` y `win95`, sin cambiar las que ya había.
**Archivos:** `variants.css` y `variants.test.ts` (nuevos, en `src/theme/`); `theme.ts`, `index.html`, `index.css`, `styles/win95.css`, `AppearanceModal.tsx`, `Toolbar.tsx`, `touch/Dock.tsx`, `NodeBar.tsx`, `nodeBarSlot.ts` y `viewport.ts`.

| Variante | Aspecto |
|---|---|
| `dorfic` / `floating` | Cabecera en dos islas con arcos y canto; entre ellas se ve y se toca el lienzo. Dock sin barra: iconos naranjas sueltos sobre el lienzo, con canto inferior y el rótulo debajo, sin cajas; detrás, una media luna naranja tenue |
| `aero` / `glass` | Barras, paneles y minimapa más transparentes, desenfoque de 20px (antes 12) y doble filo: luz blanca dentro y línea translúcida fuera |
| `win95` / `slate` | Escritorio `#3d4b5c`, grises fríos, barras en azul acero `#34597c` y cuadros de diálogo en burdeos `#6b2737` |

**Decisiones**
- Se guarda en una clave por estética: `visual-pkm:variant-dorfic`, `-aero` y `-win95`.
- En `floating` y `glass` la cabecera flota y el lienzo llega hasta arriba: si no, detrás no habría nada que ver. Lo que cuelga del borde superior baja `--header-space`; en JavaScript, `headerOverlap` mide ese alto y vale 0 en las demás.
- Al ajustar la vista, un nodo puede quedar bajo la cabecera flotante, igual que ya pasaba con la barra de abajo.
- En `glass`, el texto de las barras va siempre sobre una tecla o una placa, y las tintas son algo más oscuras. Cumple AA con un nodo negro detrás. Los modales siguen opacos y en táctil no hay desenfoque.
- En `slate` el contorno de todas las uniones es blanco: el negro de los colores claros se perdía sobre el fondo oscuro.
- `win95.css` usa ahora `--face-dark`, `--face-light` y `--field-bg` donde repetía `#808080`, `#dfdfdf` y `#ffffff`, con los mismos valores.

**Comprobado** en Chrome sin ventana, con ratón (1280, 1000 y 820px) y táctil emulado (360 y 1024px)
- 40 capturas de las versiones por defecto y de `saas` clara, antes y después: `win95`, idéntica. En las demás, 11 capturas varían 6 niveles de 255 como mucho, menos que dos pasadas del mismo código entre sí (hasta 45).
- Con 200 personas y sin GPU, desplazar da los mismos fps que la versión por defecto: `aero` 17 y 16; `dorfic` 31 y 34.
- Con transparencia reducida, `glass` es opaca. La exportación a PDF no se ha tocado; su SVG no se ha vuelto a comparar.
- Sin probar: un móvil real, Firefox y Safari, los editores táctiles (Studio) y el contraste alto en las variantes.

**Para el futuro**
- Una variante nueva va en `VARIANTS` (`theme.ts`), `index.html`, `variants.css` y la miniatura de `AppearanceModal.tsx`. `theme.test.ts` comprueba que las dos listas coinciden.
- `variants.test.ts` falla si una regla de `variants.css` no nombra su variante: es lo que protege las versiones por defecto.

---

## Decisiones pendientes

Cada una tiene una propuesta, que se aplicará si no se dice otra cosa.

| Decisión | Bloque | Propuesta |
|---|---|---|
| Estética al abrir por primera vez | 2A | **Aplicada.** Seguir en `dorfic` para no cambiar la app a quien ya la usa. La alternativa es pasar a `saas` cuando esté lista |
| ¿`light` o `dark` según el sistema? | 2A | **Aplicada.** Mientras no haya paleta guardada; al elegir algo en el selector queda fijada |
| ¿El PDF imita la estética? | — | No: el PDF sigue siendo único y neutro |
| ¿Paletas para `dorfic`, `aero` y `win95`? | 6 | **Resuelta en el bloque 7:** dos variantes por estética, no paletas |

## Registro

| Fecha | Bloque | Qué se hizo | Commit |
|---|---|---|---|
| 2026-12-23 | — | Plan inicial | `383eabd` |
| 2026-12-23 | 1A | Motor, persistencia en `localStorage`, script en `index.html` y selector con tres accesos. Sin cambios de aspecto, salvo los botones nuevos | el que añade esta línea |
| 2026-12-24 | 1B | Contrato de tokens, valores en `styles/dorfic.css` y clases con nombre para nodos, uniones y barras. Sin comparación visual | el que añade esta línea |
| 2026-12-24 | 2A | Estética `saas` con paletas clara y oscura, contornos solo de pantalla y test de paletas | el que añade esta línea |
| 2026-12-24 | 2B | 8 paletas de IDE con contraste corregido y selector agrupado en claras y oscuras | el que añade esta línea |
| 2026-12-24 | 3 | Anatomía `dorfic`: plástico opaco con marco blanco y canto, teclas que se hunden, fichas, bandejas y uniones en tubo. Test de contraste propio | el que añade esta línea |
| 2026-12-24 | 4 | Anatomía `aero`: cristal con cúpulas de luz, fichas y bandejas sin guiones, botones de gel y cielo de fondo. Test de contraste con nodos negros detrás | el que añade esta línea |
| 2026-12-24 | 5A | Interfaz `win95`: biseles, barras de título azul marino, barra de tareas, ventanas, campos y desplazamiento clásicos. Lienzo provisional | el que añade esta línea |
| 2026-12-24 | 5B | Lienzo `win95`: personas en placa biselada, grupos como ventanas, nombres de unión en ayuda emergente y tiradores cuadrados | el que añade esta línea |
| 2026-12-24 | 6 | Repaso cruzado: tiradores de flecha en `win95`, modales de `dorfic` centrados, minimapa y controles fuera de la barra, contraste alto y test de tokens | el que añade esta línea |
| 2026-12-24 | 7 | Variantes: `dorfic` flotante, `aero` transparente y `win95` pizarra, con selector propio y persistencia por estética | el que añade esta línea |
