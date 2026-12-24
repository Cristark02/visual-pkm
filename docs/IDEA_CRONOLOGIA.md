# Fase 6: Modo Cronología (idea, sin implementar)

Estado: **Pendiente**. Es el bloque 6 de la cola de `CLAUDE.md`. Este documento guarda la idea; no hay código todavía y el usuario aún no tiene claro cómo hacerla. Combina la idea original y la del 2026-12-24; donde chocaban, manda la segunda.

## Concepto
Una pestaña separada (**Mapa | Cronología**) con una única línea temporal que cuenta la vida del usuario. El origen es el propio usuario:

| Posición | Qué representa |
|---|---|
| `0` | Nodo principal: el usuario |
| Antes del `0` | Padres, abuelos y eventos previos al nacimiento |
| Después del `0` | Amigos, conocidos y eventos posteriores |

## Formato
- Una sola línea **vertical**, con scroll hacia abajo, en todos los dispositivos. La idea original la ponía horizontal en PC; queda descartada salvo que el usuario diga lo contrario.
- Sin carriles paralelos ni vista de Gantt.
- No toca el lienzo ni el PDF del mapa.
- Sin React Flow: tiene que ir ligera en tablets de 7-8 años.

## Fechas exactas o aproximadas
- **Exacta:** un día concreto. Se guarda como `YYYY-MM-DD` y se muestra como `14/05/2025`.
- **Aproximada ("época"):** solo un año (`2022`) o una etapa ("Verano 2023", "instituto").

## Contenido de cada evento
- Título.
- Fecha.
- Descripción breve o relato libre.
- Emoji o icono opcional, para identificarlo de un vistazo.
- Personas o grupos vinculados, como etiquetas. En las personas se puede indicar, además:
  1. **Llegada:** a quién conociste en ese momento.
  2. **Cierre o despedida:** rupturas, distanciamientos, pérdida de contacto o fallecimientos.

## Conexión con el mapa
- Filtrar la cronología por persona o grupo.
- Saltar desde un evento al nodo correspondiente en el mapa.
- Ver en el panel de una persona en qué eventos aparece.
- Al pulsar una persona, ofrecer la ruta más corta desde el nodo `0`, por ejemplo: `Tú → Carlos → Diego → Lola`.
- La cronología no añade líneas al grafo.

## Estética y compatibilidad
- Reutiliza los tokens actuales, para heredar `dorfic`, `aero`, `win95` y `saas` con sus variantes.
- Los mapas antiguos se cargan con la cronología vacía.

## Por decidir antes de implementar
- Cómo se elige el nodo `0`: la primera persona de un mapa se crea con el nombre "Tú", pero es solo un nombre editable; el documento no guarda quién es la principal.
- Si el `0` es solo el punto de origen o si se muestran números en la línea y qué miden: el orden de los eventos, los años respecto al nacimiento u otra escala.
- Cómo se ordena una época sin año ("instituto") entre fechas exactas.
- Dónde se guardan los eventos en `state.json` y cómo los trata `normalizeDocument`.
- Qué se muestra si no hay ninguna ruta entre el nodo `0` y la persona.
