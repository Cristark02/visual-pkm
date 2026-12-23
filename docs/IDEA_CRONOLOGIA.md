# Fase 6: Modo Cronología (idea, sin implementar)

Estado: **Pendiente**. Es el bloque 6 de la cola de `CLAUDE.md`. Este documento guarda la idea; no hay código todavía.

## Concepto
Una recta numérica de números enteros que cuenta la vida del usuario:

| Posición | Qué representa |
|---|---|
| `0` | Nodo principal: el usuario |
| Negativos | Padres, abuelos y eventos previos al nacimiento |
| Positivos | Amigos, conocidos y eventos canónicos posteriores |

## Una sola línea adaptativa
- **PC:** horizontal, con scroll y zoom lateral.
- **Móvil y tablet:** vertical, con scroll hacia abajo.
- Sin React Flow en móvil y tablet: tiene que ir ligera en tablets de 7-8 años.

## Precisión de fecha flexible
- **Exacta:** `YYYY-MM-DD`.
- **Aproximada ("época"):** un año o una etapa, como "verano 2019" o "instituto".

## Contenido de cada hito o evento
- Emoji.
- Título.
- Nota o relato libre.
- Dos listas de personas vinculadas:
  1. **Llegadas / conocidos:** a quién conociste en ese momento.
  2. **Cierres / despedidas:** rupturas, distanciamientos, pérdida de contacto o fallecimientos.

## Integración con el grafo
La cronología no añade líneas al grafo actual. Al pulsar una persona en ella, se ofrece ver la ruta más corta desde el nodo `0`, por ejemplo: `Tú → Carlos → Diego → Lola`.

## Por decidir antes de implementar
- Cómo se elige el nodo `0`: la primera persona de un mapa se crea con el nombre "Tú", pero es solo un nombre editable; el documento no guarda quién es la principal.
- Qué mide cada entero: el orden de los hitos, los años respecto al nacimiento u otra escala.
- Cómo se ordena una época sin año ("instituto") entre fechas exactas.
- Dónde se guardan los hitos en `state.json` y cómo los trata `normalizeDocument` en mapas antiguos.
- Qué se muestra si no hay ninguna ruta entre el nodo `0` y la persona.
