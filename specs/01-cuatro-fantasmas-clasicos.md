# SPEC 01 — Cuatro fantasmas con comportamientos clásicos de Pac-Man

> **Status:** Approved
> **Depends on:** Ninguno
> **Date:** 2026-08-06
> **Objective:** Añadir cuatro fantasmas con comportamientos clásicos de Pac-Man (Blinky, Pinky, Inky, Clyde), incluyendo modos scatter/chase, salida de casa basada en puntos comidos, power pellets y modo asustado.

## Por qué este spec

El juego actual solo tiene dos fantasmas con comportamientos simples (hunter y random). Para lograr una experiencia fiel al arcade original, necesitamos cuatro fantasmas con personalidades distintas, ciclos de persecución, power pellets y modo asustado.

## Alcance

**Incluye:**

- Cuatro fantasmas con colores y algoritmos de targeting clásicos.
- Modos scatter (esquinas) y chase (persecución) con ciclos fijos (7s/20s).
- Salida de la casa de fantasmas basada en puntos comidos (Blinky: 0, Pinky: 3, Inky: 30, Clyde: 60).
- Power pellets (valor 4 en el laberinto) que activan modo asustado.
- Modo asustado: fantasmas azules, comestibles, invierten dirección.
- Mantener misma velocidad para todos los fantasmas (0.1 celdas/frame).

**Fuera de alcance (para specs futuros):**

- Niveles múltiples con dificultad creciente.
- Tabla de puntuaciones persistente.
- Modo multiplayer.
- Sonidos y efectos de audio.
- Animaciones complejas de fantasmas.

## Modelo de datos

### Nuevas constantes en `maze.js`

```javascript
// Posiciones iniciales de los 4 fantasmas (dentro de la casa)
const GHOST_STARTS = [
  { x: 13, y: 14, kind: 'blinky' },  // Rojo, sale inmediatamente
  { x: 14, y: 14, kind: 'pinky' },   // Rosa, sale a 3 puntos
  { x: 11, y: 14, kind: 'inky' },    // Cian, sale a 30 puntos
  { x: 12, y: 14, kind: 'clyde' },   // Naranja, sale a 60 puntos
];

// Valor para power pellets en el laberinto
const POWER_PELLET = 4;
```

### Estructura de fantasma en `game.js`

```javascript
// Cada fantasma tendrá:
const ghost = {
  x: Number,          // Posición x (float)
  y: Number,          // Posición y (float)
  dir: String,        // Dirección actual ('up', 'down', 'left', 'right')
  kind: String,       // Tipo: 'blinky', 'pinky', 'inky', 'clyde'
  state: String,      // 'scatter', 'chase', 'frightened', 'eaten'
  dotsEaten: Number,  // Contador para controlar salida de casa
  released: Boolean,  // ¿Ha salido de la casa?
};
```

### Constantes de tiempo en `game.js`

```javascript
// Ciclos scatter/chase (en milisegundos)
const SCATTER_DURATION = 7000;  // 7 segundos
const CHASE_DURATION = 20000;   // 20 segundos

// Duración del modo asustado
const FRIGHTENED_DURATION = 6000; // 6 segundos

// Puntos necesarios para salir de la casa
const GHOST_RELEASE_DOTS = {
  blinky: 0,
  pinky: 3,
  inky: 30,
  clyde: 60,
};
```

### Cambios en el laberinto

Se añadirán 4 power pellets en las esquinas del laberinto (tiles con valor 4). Posiciones exactas a determinar durante la implementación, pero deben estar en intersecciones accesibles.

## Plan de implementación

1. **Modificar `maze.js`**:
   - Actualizar `GHOST_STARTS` con los 4 fantasmas y sus kinds.
   - Añadir constante `POWER_PELLET = 4`.
   - Modificar el laberinto para incluir 4 power pellets en esquinas.

2. **Modificar `game.js` - Estructura de datos**:
   - Añadir constantes de tiempo (SCATTER_DURATION, CHASE_DURATION, etc.).
   - Modificar `createGame()` para inicializar los 4 fantasmas con sus propiedades adicionales.
   - Añadir estado global del juego: `game.mode` ('scatter'/'chase'), `game.modeTimer`, `game.dotsEaten`.

3. **Modificar `game.js` - Lógica de fantasmas**:
   - Actualizar `decideGhost()` con algoritmos de targeting clásicos:
     - Blinky: persigue posición actual de Pac-Man.
     - Pinky: persigue 4 tiles adelante de la dirección de Pac-Man.
     - Inky: usa posición de Blinky + 2 tiles adelante de Pac-Man.
     - Clyde: persigue cuando está lejos (>8 tiles), huye cuando está cerca.
   - Añadir función `getScatterTarget(kind)` que retorne esquina objetivo para cada fantasma.
   - Modificar `decideGhost()` para usar `game.mode` actual.

4. **Modificar `game.js` - Modos y temporizadores**:
   - Añadir `updateGameMode()` que gestione ciclos scatter/chase con temporizadores.
   - Integrar en `update()` el cambio automático de modo.
   - Añadir lógica de salida de casa: incrementar `dotsEaten` al comer puntos, comparar con umbrales.

5. **Modificar `game.js` - Power pellets y modo asustado**:
   - Detectar colisión con power pellets (tile valor 4).
   - Al comer power pellet: cambiar modo de todos los fantasmas a 'frightened', iniciar timer.
   - En modo asustado: fantasmas se mueven más lento (ej: 0.05 celdas/frame), cambian dirección.
   - Comer fantasma asustado: puntos extra, fantasma vuelve a casa (estado 'eaten').

6. **Modificar `render.js`**:
   - Actualizar colores: usar `GHOST_COLORS` existente para los 4 fantasmas.
   - Dibujar fantasmas en modo asustado (azul) cuando `state === 'frightened'`.
   - Dibujar power pellets (tiles valor 4) como círculos grandes pulsantes.
   - Actualizar `drawGhost()` para soportar estado 'frightened' (solo ojos).

7. **Modificar `main.js` (si es necesario)**:
   - Posible actualización de overlay para mostrar vidas restantes.
   - Ajustar bucle del juego para incluir actualización de modo.

8. **Pruebas manuales**:
   - Verificar que los 4 fantasmas aparecen con colores correctos.
   - Probar algoritmos de targeting para cada fantasma.
   - Verificar ciclos scatter/chase (temporizador de 7s/20s).
   - Probar salida de casa según puntos comidos.
   - Probar power pellets: aparición, efecto al comer, modo asustado.
   - Verificar que fantasmas comidos regresan a casa.
   - Confirmar que el juego sigue funcionando sin errores.

## Criterios de aceptación

- [ ] El juego carga sin errores en la consola.
- [ ] Aparecen 4 fantasmas con colores: rojo (Blinky), rosa (Pinky), cian (Inky), naranja (Clyde).
- [ ] Blinky persigue directamente la posición actual de Pac-Man.
- [ ] Pinky persigue 4 tiles adelante de la dirección de Pac-Man.
- [ ] Inky usa algoritmo complejo con posición de Blinky.
- [ ] Clyde persigue cuando está lejos y huye cuando está cerca.
- [ ] Los fantasmas cambian entre modo scatter y chase cada 7s/20s.
- [ ] En modo scatter, los fantasmas van a sus esquinas asignadas.
- [ ] Los fantasmas salen de la casa según puntos comidos (0, 3, 30, 60).
- [ ] Hay 4 power pellets visibles en el laberinto (tiles valor 4).
- [ ] Al comer un power pellet, todos los fantasmas cambian a modo asustado (azul).
- [ ] En modo asustado, los fantasmas se mueven más lento y pueden ser comidos.
- [ ] Al comer un fantasma asustado, se obtienen puntos y el fantasma regresa a casa.
- [ ] Los fantasmas invierten dirección al entrar en modo asustado.
- [ ] El juego mantiene la funcionalidad existente (comer puntos, vidas, etc.).

## Decisiones tomadas

- **Mantener 2 fantasmas existentes y añadir 2 más**: Evita reescribir toda la lógica de fantasmas.
- **Ciclos fijos 7s/20s**: Simplificado vs tabla por nivel, pero suficiente para experiencia fiel.
- **Salida por puntos comidos**: Más fiel al arcade original que salida por tiempo.
- **Power pellets como tiles nuevos (valor 4)**: Más limpio que modificar dots existentes.
- **Inversión de dirección en modo asustado**: Comportamiento clásico que afecta estrategia.
- **Misma velocidad para todos**: Equilibrio simple, la dificultad viene de los algoritmos.

## Decisiones descartadas

- **Algoritmos simplificados de targeting**: Descartado porque el usuario pidió exactos como el original.
- **Velocidades diferentes por fantasma**: Añadiría complejidad innecesaria sin beneficio claro.
- **Power pellets como dots modificados**: Menos limpio que tile dedicado.
- **Salida por tiempo**: Menos fiel al arcade original.
- **Modo asustado sin inversión de dirección**: Cambia demasiado la dinámica del juego.

## Riesgos identificados

| Riesgo | Mitigación |
|--------|------------|
| Complejidad del algoritmo de Inky | Implementar paso a paso, probar con posiciones conocidas |
| Temporizadores scatter/chase pueden causar bugs | Usar timestamps absolutos, no acumulativos |
| Power pellets pueden romper maze existente | Verificar que las posiciones elegidas son accesibles |
| Modo asustado puede hacer el juego muy fácil | Ajustar duración y velocidad durante pruebas |

## Qué NO está en este spec

- Niveles múltiples con dificultad progresiva.
- Tabla de puntuaciones persistente (localStorage).
- Modo multiplayer.
- Sonidos y efectos de audio.
- Animaciones complejas de fantasmas (solo cambios de color).
- Sistema de vidas extra por puntos altos.
- Modo demo o IA automática.

Cada uno de estos elementos, si se necesita, debe ir en su propio spec.
