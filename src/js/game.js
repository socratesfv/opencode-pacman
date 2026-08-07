// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame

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

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    mode: 'scatter',
    modeTimer: 0,
    dotsEaten: 0,
    frightenedTimer: 0,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      state: 'scatter',
      dotsEaten: 0,
      released: GHOST_RELEASE_DOTS[ g.kind ] === 0,
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot.
    if ( grid[ p.y ][ p.x ] === 2 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
      game.dotsEaten++;
    }
    // Comer power pellet -> modo asustado.
    if ( grid[ p.y ][ p.x ] === POWER_PELLET ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 50;
      game.dotsRemaining--;
      startFrightened( game );
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

// Esquina objetivo de cada fantasma en modo scatter (clasicas del arcade).
function getScatterTarget( kind ) {
  const corners = {
    blinky: { x: 27, y: 0 },  // esquina superior derecha
    pinky: { x: 0, y: 0 },    // esquina superior izquierda
    inky: { x: 27, y: 30 },   // esquina inferior derecha
    clyde: { x: 0, y: 30 },   // esquina inferior izquierda
  };
  return corners[ kind ] || { x: 27, y: 0 };
}

// Objetivo de persecucion segun el algoritmo clasico de cada fantasma.
function getChaseTarget( game, g ) {
  const p = game.pacman;
  const px = Math.round( p.x );
  const py = Math.round( p.y );
  const d = DIRS[ p.dir ] || { x: 0, y: 0 };

  switch ( g.kind ) {
    case 'blinky':
      // Persigue la posicion actual de Pac-Man.
      return { x: px, y: py };
    case 'pinky':
      // Persigue 4 tiles por delante de la direccion de Pac-Man.
      return { x: px + d.x * 4, y: py + d.y * 4 };
    case 'inky': {
      // Punto a 2 tiles de Pac-Man, proyectado a traves de Blinky.
      const blinky = game.ghosts.find( ( gh ) => gh.kind === 'blinky' );
      const midX = px + d.x * 2;
      const midY = py + d.y * 2;
      const bx = blinky ? blinky.x : 0;
      const by = blinky ? blinky.y : 0;
      return { x: midX * 2 - bx, y: midY * 2 - by };
    }
    case 'clyde':
      // Lejos (>8 tiles) persigue; cerca huye a su esquina.
      return Math.hypot( g.x - px, g.y - py ) > 8
        ? { x: px, y: py }
        : getScatterTarget( g.kind );
    default:
      return { x: px, y: py };
  }
}

function decideGhost( game, g ) {
  const grid = game.grid;

  const options = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'ghost' )
  );
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];

  if ( g.state === 'frightened' ) {
    // Asustado: direccion aleatoria en cada cruce.
    g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
    return;
  }

  if ( g.state === 'eaten' ) {
    // Comido: volver a la casa.
    g.dir = chooseToward( choices, g, getHomeTarget( g.kind ) );
    return;
  }

  const target = g.state === 'scatter'
    ? getScatterTarget( g.kind )
    : getChaseTarget( game, g );
  g.dir = chooseToward( choices, g, target );
}

// Mejor direccion entre `choices` para acercarse a `target`.
function chooseToward( choices, g, target ) {
  let best = choices[ 0 ];
  let bestDist = Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const nx = g.x + d.x;
    const ny = g.y + d.y;
    const dist = Math.abs( nx - target.x ) + Math.abs( ny - target.y );
    if ( dist < bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  return best;
}

// Posicion inicial (casa) de un fantasma por su tipo.
function getHomeTarget( kind ) {
  const start = GHOST_STARTS.find( ( s ) => s.kind === kind );
  return start ? { x: start.x, y: start.y } : { x: 13, y: 14 };
}

// Dentro de la casa: sube y baja sin salir hasta ser liberado.
// Los fantasmas liberados caminan hasta la columna de la puerta (13-14)
// y suben a traves de ella.
function moveGhostInHouse( game, g ) {
  const grid = game.grid;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );

    if ( g.released ) {
      // Liberado: dirigirse a la puerta y subir por ella.
      if ( g.x < 13 ) g.dir = 'right';
      else if ( g.x > 14 ) g.dir = 'left';
      else g.dir = 'up';
    } else {
      const upTile = grid[ g.y - 1 ] ? grid[ g.y - 1 ][ g.x ] : 1;
      const downTile = grid[ g.y + 1 ] ? grid[ g.y + 1 ][ g.x ] : 1;
      // Bajo la puerta (o techo): dar la vuelta hacia abajo.
      if ( upTile === 3 || upTile === 1 ) g.dir = 'down';
      // Fondo de la casa: dar la vuelta hacia arriba.
      else if ( downTile === 1 ) g.dir = 'up';
    }
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  // Aun dentro de la casa (no liberado o sin salir): movimiento interno.
  // Al pasar la fila 11 (fuera del pen), usa el laberinto normal.
  if ( !g.released || g.y > 11 ) {
    moveGhostInHouse( game, g );
    return;
  }

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );

    if ( g.state === 'eaten' ) {
      const home = getHomeTarget( g.kind );
      if ( g.x === home.x && g.y === home.y ) {
        g.state = game.mode;
        g.speed = GHOST_SPEED;
        g.dir = 'up';
      }
    }

    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.frightenedTimer = 0;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.state = game.mode;
    g.speed = GHOST_SPEED;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

// Todos los fantasmas se vuelven comestibles, lentos y dan la vuelta.
function startFrightened( game ) {
  game.frightenedTimer = Date.now();
  game.ghosts.forEach( ( g ) => {
    if ( g.state === 'eaten' ) return;
    g.state = 'frightened';
    g.dir = OPPOSITE[ g.dir ] || 'up';
    g.speed = GHOST_SPEED / 2;
  } );
}

// Al expirar el modo asustado, los fantasmas vuelven a su estado normal.
function updateFrightened( game ) {
  if ( game.frightenedTimer === 0 ) return;
  if ( Date.now() - game.frightenedTimer < FRIGHTENED_DURATION ) return;
  game.frightenedTimer = 0;
  game.ghosts.forEach( ( g ) => {
    if ( g.state !== 'frightened' ) return;
    g.state = game.mode;
    g.speed = GHOST_SPEED;
  } );
}

// Gestiona el ciclo scatter (7s) / chase (20s) con timestamps absolutos.
function updateGameMode( game ) {
  if ( game.modeTimer === 0 ) game.modeTimer = Date.now();
  const elapsed = Date.now() - game.modeTimer;
  const duration = game.mode === 'scatter' ? SCATTER_DURATION : CHASE_DURATION;
  if ( elapsed < duration ) return;

  game.mode = game.mode === 'scatter' ? 'chase' : 'scatter';
  game.modeTimer = Date.now();
  game.ghosts.forEach( ( g ) => {
    if ( g.state === 'scatter' || g.state === 'chase' ) g.state = game.mode;
  } );
}

// Un fantasma sale de la casa cuando se comen suficientes puntos.
function updateGhostRelease( game ) {
  game.ghosts.forEach( ( g ) => {
    g.dotsEaten = game.dotsEaten;
    if ( !g.released && game.dotsEaten >= GHOST_RELEASE_DOTS[ g.kind ] ) {
      g.released = true;
    }
  } );
}

function update( game ) {
  updateGameMode( game );
  updateFrightened( game );
  movePacman( game );
  updateGhostRelease( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );

  for ( const g of game.ghosts ) {
    if ( !collides( game.pacman, g ) ) continue;
    if ( g.state === 'frightened' ) {
      g.state = 'eaten';
      g.speed = GHOST_SPEED;
      game.score += 200;
    } else if ( g.state !== 'eaten' ) {
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
