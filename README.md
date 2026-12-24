# Social-Link

Social-Link es un proyecto estrictamente personal concebido como un "mapa mental" privado para registrar, visualizar y recordar a las personas de mi entorno a lo largo del tiempo. No es una herramienta comercial, profesional ni de productividad, sino un archivo interactivo para preservar mis contactos, grupos y recuerdos. Funciona de manera totalmente offline (como aplicación PWA) para garantizar la privacidad, sin servidores ni bases de datos en la nube.

👉 **[Prueba Social-Link en vivo haciendo clic aquí](https://cristark02.github.io/visual-pkm)**

## 🚀 Funcionalidades Principales

*   **Lienzo Visual Interactivo:** Entorno de navegación infinito (panorámica y zoom) fluido y adaptado tanto para ratón como para pantallas táctiles.
*   **Gestión de Entidades (Nodos y Grupos):**
    *   **Personas:** Nodos individuales personalizables con nombres, alias (que prevalece visualmente), avatares de color, formas geométricas y pronombres/género.
    *   **Grupos (Clusters):** Agrupaciones visuales para categorizar nodos. Se pueden solapar, redimensionar, y configurar con "arrastre encadenado" (candado) para mover múltiples grupos superpuestos al unísono.
*   **Sistema de Vínculos Semánticos:** 10 niveles de relaciones preconfiguradas con códigos de color estrictos, grosores adaptativos, líneas continuas o punteadas, y flechas direccionales exclusivas para vínculos jerárquicos (nivel 10). Las conexiones múltiples entre dos mismas personas se separan matemáticamente en curvas Bèzier paralelas.
*   **Edición y Notas en Tiempo Real:** Panel de propiedades lateral (que en móviles se convierte en un elegante panel inferior deslizante) para actualizar datos al vuelo. Incluye soporte para anotar contexto histórico extenso sobre cada vínculo o persona.
*   **100% Privado y Offline:** Todo se procesa en el navegador. La aplicación actúa como un motor de lectura/escritura de archivos `.zip` locales.
*   **Exportación de Datos Avanzada:**
    *   **ZIP Empaquetado:** Respaldos automáticos que generan archivos ZIP titulados inteligentemente (ej. `Social-Link de [Alias] [Fecha].zip`).
    *   **Exportación a PDF:** Conversión del mapa relacional a documento vectorial PDF.
*   **Diseño 100% Responsivo:** Interfaces modulares, gestos táctiles perfeccionados y prevención de pérdida de datos al cerrar pestañas por accidente.

---

## ✨ Novedades de la V2

La V2 mantiene todo lo descrito arriba y añade lo siguiente:

### 🎨 Estéticas y paletas

El botón **Estética** cambia el aspecto completo de la aplicación, no solo los colores. La elección se recuerda en el navegador y no modifica el mapa ni el PDF.

| Estética | Aspecto | Opciones |
|---|---|---|
| **DORFIC** (por defecto) | Plástico naranja y marcos blancos | Sólido o Flotante |
| **Aero** | Cristal con reflejos y botones de gel | Sólido o Transparente |
| **Windows 95** | Biseles, barras de título y barra de tareas | Clásico o Pizarra |
| **SaaS** | Plano y sobrio | 10 paletas |

Paletas de SaaS: Clara, Oscura, Catppuccin Latte, Catppuccin Mocha, Dracula, Nord, Tokyo Night, Gruvbox Dark, Solarized Light y Monokai.

### 🖍️ Textos, imágenes y flechas en el lienzo

*   **Textos** al estilo de las historias de Instagram, con cinco tipos de letra y efectos de sombra, contorno y brillo.
*   **Imágenes** flotantes con encuadre ajustable, que se comprimen al añadirlas.
*   **Flechas libres** curvables, con varios tipos de punta y grosor distinto en la cola y en la cabeza.
*   **Relaciones con curva libre:** la curvatura de cada vínculo se ajusta arrastrando sus tiradores.

### 🔎 Búsqueda, filtros y vigencia

*   **Búsqueda global** de personas, grupos, textos y relaciones.
*   **Filtros combinables:** tipo de relación, grupo, género, personas sin foto, sin relaciones o con fecha de nacimiento.
*   **Vigencia de las relaciones:** el mapa se puede ver en una fecha concreta, según el inicio y el fin de cada vínculo.

### ⚡ Edición más rápida

*   **Selección múltiple** para alinear, distribuir, colorear, agrupar, duplicar, eliminar o exportar a PDF solo lo seleccionado.
*   **Deshacer y rehacer**, con hasta 40 pasos.
*   **Atajos de teclado** (en Mac, `⌘` en lugar de `Ctrl`):

| Atajo | Acción |
|---|---|
| `Ctrl+K` o `/` | Buscar |
| `Ctrl+A` | Seleccionar todo |
| `Ctrl+C` / `Ctrl+V` / `Ctrl+D` | Copiar / Pegar / Duplicar |
| `Ctrl+Z` / `Ctrl+Y` | Deshacer / Rehacer |
| `Intro` | Editar en el panel |
| `Supr` o `Retroceso` | Eliminar |
| `Esc` | Cerrar o quitar la selección |
| `?` | Ver todos los atajos |

### 📱 Interfaz táctil propia

*   Barra inferior y editor a pantalla completa para textos, imágenes y flechas en móvil y tableta.
*   Botón para centrar el mapa, zoom más amplio y tiradores de tamaño pensados para el dedo.

### 💾 Datos más seguros

*   **Autoguardado** en el archivo o la carpeta abiertos, con el estado del guardado siempre visible.
*   **Copia de recuperación** en el navegador, que se puede restaurar si la aplicación se cierra con cambios sin guardar. No se crea en mapas muy grandes.
*   **Compatibilidad con mapas anteriores:** los archivos de la V1 se adaptan al abrirlos.
*   **Google Drive (opcional y experimental):** abre y guarda el ZIP en tu propio Drive. Es manual, requiere credenciales de Google Cloud y aún no se ha probado con una cuenta real. Si no lo usas, tus mapas no salen de tu dispositivo.

### ♿ Accesibilidad y rendimiento

*   Foco visible, ventanas manejables con teclado y respeto por el movimiento reducido y el contraste alto del sistema.
*   Zoom y redimensionado más fluidos en mapas grandes.
*   PDF más fiable, con elementos rotados, todas las formas de persona e imágenes locales.

### 🔮 Idea para el futuro: Cronología

Me gustaría añadir una cronología, pero **todavía no tengo claro cómo hacerla**. No está implementada ni tiene fecha, y la idea puede cambiar. Por ahora la imagino así:

*   **Ubicación y formato:** una pestaña separada (Mapa | Cronología) con una única línea temporal vertical, sin carriles paralelos ni vista de Gantt, y sin tocar el lienzo ni el PDF del mapa.
*   **Tú como punto de partida:** antes de ti, padres, abuelos y lo ocurrido antes de tu nacimiento; después, amigos, conocidos y el resto de tu vida.
*   **Fechas exactas o aproximadas:** tanto un día concreto (14/05/2025) como solo un año (2022) o una etapa ("Verano 2023").
*   **Contenido de cada evento:** título, fecha, descripción breve, emoji o icono opcional para identificarlo de un vistazo, y etiquetas de las personas o grupos vinculados.
*   **Llegadas y despedidas:** señalar a quién conociste en cada momento y a quién dejaste de tener cerca.
*   **Conexión en los dos sentidos con el mapa:** filtrar la cronología por persona o grupo, saltar desde un evento a su nodo en el mapa y ver en el panel de una persona en qué eventos aparece.
*   **Camino hasta cada persona:** ver la ruta más corta desde ti, por ejemplo `Tú → Carlos → Diego → Lola`.
*   **Estética y compatibilidad:** los mismos estilos actuales (DORFIC, Aero, Windows 95 y SaaS, con sus variantes). Los mapas antiguos se abrirían con la cronología vacía.

### 🙌 Créditos

*   **Logo:** adaptado del icono "node-3-connections" de [SVG Repo](https://www.svgrepo.com).

### 🌿 Ramas

*   **`main`:** versión estable.
*   **`experimental`:** donde se prueban las novedades antes de pasarlas a `main`.

---

## Aviso Legal de No-Autoría y Responsabilidad (Disclaimer)

**Por favor, lee esto detenidamente antes de evaluar o interactuar con este repositorio:**

1. **No-Autoría Experimental:** Yo soy un **no-autor** de esta aplicación. No reclamo el crédito por la arquitectura técnica, la escritura del código, ni el diseño visual o estructural de Social-Link. 
2. **Naturaleza del Experimento:** Todo el contenido de este repositorio ha sido generado como un experimento utilizando herramientas de Inteligencia Artificial altamente automatizadas (agentes autónomos de codificación).
3. **Desvinculación Profesional:** El desarrollo web frontend/backend ni es mi campo de especialización, ni me interesa. Este código **no refleja mi experiencia, mi nivel de habilidades técnicas, ni indica ninguna falta de profesionalidad** por mi parte. Es el resultado crudo de delegar una tarea a una IA.
4. **Licenciamiento y Uso:** Este proyecto se proporciona única y exclusivamente con fines de registro experimental. **No tiene licencia de uso oficial, ni otorga ningún derecho de uso, distribución o modificación comercial.** Se distribuye "tal cual" (AS IS). No ofrezco ningún tipo de soporte, mantenimiento ni garantías de que el código sea seguro, eficiente o libre de errores. Declino absolutamente cualquier responsabilidad sobre pérdida de datos, corrupción de archivos o cualquier otro daño derivado del uso (o intento de uso) de este software.

---

## Características Técnicas de la IA (Para referencia histórica)

*   **Offline-First & PWA:** No utiliza base de datos en la nube. La persistencia se logra conectando directamente el navegador con el sistema de archivos del usuario (File System Access API).
*   **JSON Semántico:** El almacenamiento se hace en un archivo JSON puramente semántico, calculando las coordenadas geométricas al vuelo (React Flow).
*   **Paralelismo Matemático:** Algoritmos de separación mediante curvas de Bézier para aristas múltiples entre los mismos nodos.
*   **Exportación Vectorial:** Reescritura del DOM HTML a un string monolítico de SVG puro para la exportación a PDF usando `jsPDF`.
