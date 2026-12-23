# Diseño AERO de VisualPKm

Normas de `data-style="aero"`: Frutiger Aero y menú de Wii U. Valores en `src/theme/styles/aero.css`; los comprueba `src/theme/aero.test.ts`. El rendimiento y la accesibilidad de `docs/DISENO_DORFIC.md` también rigen aquí.

**Idea:** cristal iluminado desde arriba. Lo que distingue a esta estética no es el celeste, sino la **cúpula**: un reflejo blanco que acaba en un borde curvo y nítido.

| Pieza | Anatomía |
|---|---|
| Barras | Cristal con cúpula y luz aguamarina abajo |
| Botones | Cápsula con cúpula y canto suave de 2px; al pulsar baja 2px y la sombra pasa dentro. El principal, de gel azul |
| Ventanas | Marco exterior translúcido de 6px y cabecera brillante, de celeste a verde |
| Persona | Marco de color con bisel, marco blanco de 4px, filo del color de la ficha y una sombra suave. Cúpula hasta el 42% de la foto |
| Grupo | Bandeja con filo blanco, dos halos tenues que hacen de sombra interior y reflejo recortado a su forma. Título en cápsula sobre el borde |
| Uniones | Línea sobre halo blanco y nombre en cápsula translúcida |
| Selección | Aro celeste con línea oscura fina |
| Lienzo | Cielo, colinas y burbujas, con gradientes |

## Reglas

- **Desenfoque:** solo en `bg-surface` y en escritorio (`--surface-blur`). Nunca en cabecera, nodos, táctil ni paneles sin nada detrás.
- **Opacidad del cristal:** 0,86 como mínimo si lleva texto encima, para que se lea con un nodo negro detrás. La barra de herramientas baja a 0,5 porque su texto va en botones opacos.
- **Blanco sobre azul:** el rótulo cae en la franja lisa (`#00669a`), por debajo de la cúpula. En botones con icono sobre texto, la cúpula es más tenue.
- **Grupos sin guiones:** que el arrastre en cadena esté activado lo dice el candado: gel azul con eslabón entero, o cristal claro con eslabón roto. También `aria-pressed` y `title`.
- **Uniones:** los guiones se conservan, porque significan algo.
- **Táctil:** sombras sin difuminar en barras, botones y nodos.
- **`prefers-reduced-transparency`:** superficies opacas y sin desenfoque. Windows lo activa al apagar «Efectos de transparencia»: con eso, Chrome no muestra el cristal.
