# SPEC 03 — Añadir 4 power pellets adicionales en intersecciones

> **Status:** Approved
> **Depends on:** SPEC 01
> **Date:** 2026-08-06
> **Objective:** Añadir 4 power pellets adicionales en intersecciones del laberinto para aumentar la frecuencia de modo asustado sin cambiar los parámetros existentes.

## Por qué este spec

El juego actual tiene 4 power pellets en las esquinas del laberinto. Para aumentar la dinámica del juego y dar más oportunidades a Pac-Man de comer fantasmas, se añadirán 4 power pellets adicionales en intersecciones estratégicas, manteniendo los mismos efectos y parámetros.

## Alcance

**Incluye:**

- Sustituir 4 dots existentes por power pellets en intersecciones simétricas.
- Mantener los mismos efectos: 50 puntos, 6 segundos de modo asustado, velocidad de fantasmas reducida a la mitad.
- Activación simultánea con los power pellets existentes (al comer cualquier power pellet se activa el modo asustado).

**Fuera de alcance (para specs futuros):**

- Cambios en la duración del modo asustado.
- Modificación de la velocidad de los fantasmas en modo asustado.
- Añadir power pellets en ubicaciones que no son intersecciones.
- Cambios en el renderizado o animaciones de power pellets.

## Modelo de datos

Este feature no introduce nuevos datos. Reutiliza la estructura de SPEC 01:

```javascript
// power pellets son tiles con valor 4 en el laberinto
// se cuentan como dots en dotsRemaining (linea 39 de game.js)
```

## Plan de implementación

1. **Modificar `maze.js`**:
   - Identificar 4 intersecciones simétricas en el laberinto actual.
   - Sustituir los dots (valor 2) en esas posiciones por power pellets (valor 4).
   - Verificar que las posiciones son accesibles y no rompen la simetría del laberinto.

2. **Verificar lógica existente**:
   - Confirmar que `createGame()` cuenta correctamente los dotsRemaining (incluye power pellets).
   - Probar que al comer los nuevos power pellets se activa el modo asustado correctamente.
   - Verificar que el conteo de puntos (50 por power pellet) funciona.

3. **Pruebas manuales**:
   - Iniciar juego y observar que aparecen 8 power pellets (4 esquinas + 4 intersecciones).
   - Comer cada nuevo power pellet y verificar que:
     - Se obtienen 50 puntos.
     - Todos los fantasmas cambian a modo asustado (azules).
     - Los fantasmas se mueven más lento.
     - Después de 6 segundos, los fantasmas vuelven a la normalidad.
   - Verificar que el juego sigue funcionando sin errores en la consola.

## Criterios de aceptación

- [ ] El juego carga sin errores en la consola.
- [ ] Hay 8 power pellets visibles en el laberinto (4 esquinas + 4 intersecciones).
- [ ] Cada power pellet otorga 50 puntos al ser comido.
- [ ] Al comer cualquier power pellet, todos los fantasmas cambian a modo asustado.
- [ ] En modo asustado, los fantasmas se mueven a la mitad de su velocidad normal.
- [ ] El modo asustado dura 6 segundos.
- [ ] Los fantasmas comidos en modo asustado regresan a la casa.
- [ ] El juego mantiene la funcionalidad existente (comer dots, vidas, etc.).
- [ ] La distribución de power pellets es simétrica respecto al eje vertical del laberinto.

## Decisiones tomadas

- **4 power pellets adicionales**: Suficiente para aumentar la dinámica sin saturar el laberinto.
- **Mismos parámetros**: Mantener la consistencia con los power pellets existentes.
- **Solo modificar maze.js**: La lógica existente ya maneja power pellets; no se necesitan cambios en game.js o render.js.
- **Posiciones simétricas**: Preserva el diseño visual y el balance del juego.

## Decisiones descartadas

- **Más de 8 power pellets**: Podría hacer el juego demasiado fácil y quitar tensión.
- **Power pellets en ubicaciones no simétricas**: Rompería la estética del laberinto.
- **Cambiar duración o velocidad**: Alteraría el balance establecido en SPEC 01.
- **Añadir power pellets en empty spaces (valor 0)**: Aumentaría el total de dots, cambiando la duración del juego.

## Riesgos identificados

| Riesgo | Mitigación |
|--------|------------|
| Las nuevas posiciones pueden estar muy cerca de power pellets existentes | Elegir intersecciones al menos 3 celdas de distancia de las esquinas |
| El conteo de dotsRemaining puede cambiar si se sustituyen dots por power pellets | Verificar que la suma total de dots+power pellets se mantiene igual |
| El juego puede volverse demasiado fácil con más oportunidades de modo asustado | Mantener los mismos parámetros; el jugador debe adaptar su estrategia |

## Qué NO está en este spec

- Cambios en la duración del modo asustado.
- Modificación de la velocidad de los fantasmas.
- Añadir power pellets en ubicaciones que no son intersecciones.
- Cambios en el renderizado o animaciones.
- Nuevos tipos de power pellets con efectos diferentes.

Cada uno de estos elementos, si se necesita, debe ir en su propio spec.
