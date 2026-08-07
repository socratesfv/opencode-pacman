# SPEC 02 — Arreglar salida de fantasmas de su pen

> **Status:** Approved
> **Depends on:** SPEC 01
> **Date:** 2026-08-06
> **Objective:** Corregir que los fantasmas liberados no puedan salir de la casa porque `moveGhostInHouse()` los atrapa rebotando entre filas 13-14 sin pasar por la puerta.

## Por qué este spec

Cuando un fantasma es liberado (su `released` se pone en `true`), permanece dentro de la casa porque `moveGhostInHouse()` detecta la puerta (tile 3) en la fila 12 y revierte la dirección a 'down'. El fantasma nunca alcanza la puerta para salir. Esto rompe la mecánica central de liberación de fantasmas definida en SPEC 01.

## Alcance

**Incluye:**

- Modificar `moveGhostInHouse()` para que fantasmas liberados suban a través de la puerta.
- Transición de movimiento dentro de la casa a movimiento normal del laberinto al pasar la fila 12.
- Mantener la velocidad normal (0.1 celdas/frame) durante todo el proceso.

**Fuera de alcance:**

- Retorno de fantasmas comidos a la casa (ya funciona correctamente).
- Cambios en la lógica de liberación por puntos comidos.
- Modificaciones al renderizado o colores.

## Modelo de datos

Este fix no introduce nuevos datos. Reutiliza la estructura de SPEC 01:

```javascript
// fantasmas tienen:
// g.released: Boolean  — ¿ha sido liberado?
// g.x, g.y: Number     — posición actual
// g.dir: String         — dirección actual
// g.state: String       — 'scatter', 'chase', 'frightened', 'eaten'
```

## Plan de implementación

1. **Modificar `moveGhostInHouse()` en `game.js`** (líneas 238-255):
   - Cuando `g.released === true` y el fantasma está en fila 13 (justo debajo de la puerta), permitir que suba a través de la puerta (tile 3) en lugar de revertir.
   - Condición: `if ( g.released && g.y === 13 && ( g.x === 13 || g.x === 14 ) )` → mantener dirección 'up'.
   - El fantasma pasa a la fila 12 (puerta) y luego a fila 11 (fuera del pen).

2. **Modificar `moveGhost()` en `game.js`** (líneas 257-287):
   - Añadir condición: si `g.released` y `g.y <= 11` (fuera del pen), desactivar `moveGhostInHouse` y usar movimiento normal del laberinto.
   - El fantasma ya está en una posición transitable fuera de la casa, puede decidir dirección en el cruce más cercano.

3. **Prueba manual**:
   - Iniciar juego, comer 3 puntos para liberar a Pinky.
   - Verificar que Pinky sube por la puerta y sale al laberinto.
   - Verificar que los demás fantasmas (Inky, Clyde) también salen al alcanzar sus umbrales.
   - Confirmar que Blinky (liberado desde el inicio) sigue funcionando correctamente.

## Criterios de aceptación

- [ ] El juego carga sin errores en la consola.
- [ ] Blinky (liberado desde el inicio) se mueve normalmente fuera de la casa.
- [ ] Pinky sale de la casa al comer 3 puntos.
- [ ] Inky sale de la casa al comer 30 puntos.
- [ ] Clyde sale de la casa al comer 60 puntos.
- [ ] Los fantasmas suben a través de la puerta (fila 12) sin quedarse atrapados.
- [ ] Al pasar la fila 11, los fantasmas se mueven normalmente por el laberinto.
- [ ] La velocidad de los fantasmas se mantiene en 0.1 celdas/frame durante la salida.
- [ ] El juego mantiene toda la funcionalidad existente.

## Decisiones tomadas

- **Solo fix de salida inicial**: El retorno de fantasmas comidos ya funciona con `moveGhostInHouse()` existente. No necesita cambios.
- **Misma velocidad**: Simplifica el fix, la dificultad viene de los algoritmos de targeting.
- **Umbral fila 11**: Punto de transición claro fuera del área del pen (fila 12 = puerta, fila 11 = laberinto).

## Decisiones descartadas

- **Retorno de fantasmas comidos**: Ya funciona, no necesita fix.
- **Velocidad reducida en transición**: Complejidad innecesaria para este fix.
- **Nuevo estado 'exiting'**: Overengineering, la condición `g.released && g.y <= 11` es suficiente.

## Riesgos identificados

| Riesgo | Mitigación |
|--------|------------|
| Fantasma puede atascarse en la puerta si velocidad es muy alta | La velocidad 0.1 es lenta suficiente (1 celda cada 10 frames) |
| Cambio en `moveGhostInHouse` puede afectar fantasmas no liberados | Condición `g.released` aísla el cambio a fantasmas que ya salieron |

## Qué NO está en este spec

- Retorno de fantasmas comidos a la casa.
- Cambios en la lógica de liberación por puntos.
- Modificaciones al renderizado.
- Nuevos estados de fantasma.

Cada uno de estos elementos, si se necesita, debe ir en su propio spec.
