# Issues de GitHub (#19 a #27)

Resumen de `Cristark02/visual-pkm`, leído con `gh` (solo lectura) el 2026-12-23. Incluye los comentarios.
Todos conservan la etiqueta `needs-testing`, también los cerrados.

"En el código" sale de leer el código local, no de probar la app a mano.

| # | Título | Estado en GitHub |
|---|---|---|
| 19 | Filtrador: botones rápidos y atenuación de aristas | Cerrado |
| 20 | Curvatura manual de conexiones mediante manejadores | Cerrado |
| 21 | Selección múltiple: ignorar grupos en drag y Ctrl+Clic | **Abierto** |
| 22 | Nodos de texto e imagen (geometrías y bug de hover) | Cerrado |
| 23 | Flechas libres y condicional de flechas taxonómicas | **Abierto** |
| 24 | Posición inicial de nodos en el visor | Cerrado |
| 25 | Historial de acciones y atajos (Ctrl+Z / Ctrl+Y) | Cerrado |
| 26 | Colisiones de grupos, hitbox estricta y cursor | Cerrado |
| 27 | Adaptar interfaz y acciones a móvil | **Abierto** |

## Abiertos

### #21 Selección múltiple
**Requisitos**
- La caja de selección debe atrapar únicamente nodos, no grupos ni aristas.
- Ctrl+Clic suma o resta nodos de la selección.
- Comentario posterior: ha desaparecido el tirador para redimensionar grupos. Hay que restaurarlo para comprobar los saltos al cambiar de tamaño.

**En el código**
- `GraphCanvas.tsx` descarta grupos y aristas durante la caja (`boxSelecting`) y define `multiSelectionKeyCode={['Control', 'Meta']}`.
- `ClusterNode.tsx` monta `<ResizeHandles />` al seleccionar o pasar el ratón.
- **Falta:** probar a mano los tres puntos, sobre todo que el grupo no salte al redimensionar.

### #23 Flechas libres y flechas taxonómicas
**Requisitos**
- Flechas libres como stickers independientes, sin conectarse a nodos.
- Personalizables: longitud, anchura y trazo (continuo, punteado).
- Cambiar el sentido solo en conexiones que ya llevan flecha por defecto (mentor, profesor...).
- Comentario posterior: al curvar conexiones se forma una elipse cada vez más fina. Se pide libertad total, como una Bézier clásica.

**En el código**
- Existe `ArrowAnnotationNode.tsx`, con trazos y grosor de cola y cabeza independientes.
- `EdgeProperties.tsx` solo muestra "Sentido de la Flecha" si `taxRule.arrow`.
- `ParallelEdge.tsx` usa una Bézier cúbica con dos manejadores libres.
- **Falta:** probar a mano la curvatura y las flechas.

### #27 Interfaz y acciones en móvil
**Requisitos**
- "Muchas funciones no están preparadas para móvil o tablets". El issue no concreta cuáles ni tiene comentarios.

**En el código**
- Hay interfaz táctil en `src/components/touch/` (`Dock`, `PropertiesSheet`, `Studio`, `TextStudio`).
- **Falta:** acordar una lista de funciones que comprobar para poder cerrarlo, y probar en dispositivos reales.

## Cerrados (requisitos que no deben romperse)

- **#19 Filtrador:** botones "Seleccionar todo" y "Deseleccionar todo". Las aristas no seleccionadas se atenúan y las seleccionadas se enfatizan.
- **#20 Curvatura:** sin slider numérico. Se curva arrastrando manejadores sobre la conexión, también en táctil.
- **#22 Imágenes:** recorte, y clic para alternar la geometría (cuadrado, cuadrado redondeado, círculo, estrella, corazón).
- **#22 Texto:** fondo opcional, alineación, tipografías, color libre y botón de borrar. Las opciones no deben desaparecer antes de alcanzarlas con el ratón.
- **#24 Posición inicial:** crear en el centro del viewport actual. Si está ocupado por nodos, aristas o grupos, buscar un hueco, llevar la vista al nodo y animarlo.
- **#25 Historial:** snapshots discretos en Zustand, con Ctrl+Z y Ctrl+Y.
- **#26 Grupos:** sin reborde azul al seleccionar, hitbox ajustada a la forma (clicar la esquina vacía de un círculo no selecciona ni mueve) y cursor estándar siempre.

## Relación con la cola de prioridad de `CLAUDE.md`

- **Bloque 2** toca selección (#21), filtros (#19) y atajos (#25).
- **Bloque 3** toca el estilo del lienzo y `App.tsx`: vigilar #26 y #27.
- **Bloque 4** toca el redimensionado de grupos (#21) y el recorte de imágenes (#22).
- Ningún bloque incluye las pruebas manuales que faltan para cerrar #21, #23 y #27.

## Avisos encontrados al revisar el código (2026-12-23)

- **Tests:** `npx vitest run` falla. `src/lib/pdfExporter.test.ts` no llega a cargar (`svg2pdf.js` en UMD no encuentra `jsPDF`). Los otros 6 archivos pasan (30 tests). `npx tsc -b` pasa.
- **Bloque 1:** en `useAutosave.ts`, `markSaved()` se ejecuta al acabar `saveDocument()` sin comprobar si hubo ediciones durante el guardado. Esas ediciones quedarían marcadas como guardadas sin estarlo. Corregir antes de conectar el hook.
- **Bloque 1:** `saveRecoverySnapshot()` devuelve `false` sin avisar si el documento supera 3,5 millones de caracteres, algo posible con fotos en Base64.
- **Bloque 2:** `GraphCanvas.tsx` solo pasa `onSelectionChange` en táctil. En escritorio la selección del lienzo no llega a `useUI.selectedIds`, así que `<SelectionToolbar />` no aparecería aunque se monte.
- **Scripts:** `estado.ps1` y `actualizar_estado.ps1` publican comentarios y cierran en GitHub todos los issues abiertos salvo los dos que se indiquen. No ejecutarlos en piloto automático.
