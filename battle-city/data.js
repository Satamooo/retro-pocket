// Battle City — data: grid, tiles, enemies, power-ups, levels.
window.BC = window.BC || {};

(function () {
  const GRID = 13;
  const TILE = 48; // px
  const W = GRID * TILE;

  const TILE_TYPES = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    WATER: 3,
    TREE: 4,
    GRASS: 5,
    BASE: 6,
    ICE: 7,
    SAND: 8,
    SNOW: 9,
    FACTORY: 10,
  };

  const TILE_CHARS = {
    '.': TILE_TYPES.EMPTY,
    '#': TILE_TYPES.BRICK,
    'S': TILE_TYPES.STEEL,
    '~': TILE_TYPES.WATER,
    'T': TILE_TYPES.TREE,
    'G': TILE_TYPES.GRASS,
    'B': TILE_TYPES.BASE,
    'X': TILE_TYPES.ICE,
    '@': TILE_TYPES.SAND,
    '=': TILE_TYPES.SNOW,
    'F': TILE_TYPES.FACTORY,
  };

  // 13 rows x 13 cols. Row 0 = top. Base (B) at bottom center.
  const LEVELS = [
    {
      name: 'Training Grounds',
      enemies: 20,
      enemySpeed: 1.0,
      map: [
        '..T.......T..',
        '..TT.....TT..',
        '.............',
        '.............',
        '.##..#S#..##.',
        '.##TT#S#TT##.',
        '.##..#S#..##.',
        '.##.~~~~~.##.',
        'TT..~~~~~..TT',
        '.##.#.#.#.##.',
        '.##.#.#.#.##.',
        '.##.....##...',
        '...##.B.##...',
      ],
    },
    {
      name: 'River Crossing',
      enemies: 26,
      enemySpeed: 1.15,
      map: [
        '.............',
        '.............',
        '.............',
        '.............',
        '.##..~~..##..',
        '.##..~~..##..',
        '.##..~~..##..',
        '.##..~~..##..',
        '.....##......',
        '.##.##.##.##.',
        '.##.##.##.##.',
        '.##.....##...',
        '...##.B.##...',
      ],
    },
    {
      name: 'Fortress',
      enemies: 32,
      enemySpeed: 1.3,
      map: [
        '.............',
        '.............',
        '.............',
        '.............',
        '.##..SS..##..',
        '.##..SS..##..',
        '.##..SS..##..',
        '.##..SS..##..',
        '.....##......',
        '.##.##.##.##.',
        '.##.##.##.##.',
        '.##.....##...',
        '...##.B.##...',
      ],
    },
    {
      name: 'Snow Fortress',
      enemies: 30,
      enemySpeed: 1.4,
      map: [
        '.............',
        '..T....T.....',
        '.@=@=@=@=...',
        '..XX..XX..X..',
        '.##..F..##...',
        '~~~....~~~...',
        '.####..####..',
        '..===..===...',
        '.@@=@=@=@..X.',
        '..XX...XX....',
        '.....T.......',
        '.####.##.#...',
        '..@==F=B.@=..',
      ],
    },
  ];

  const ENEMIES = [
    { type: 'light',     speed: 1.7, hp: 1, score: 100, color: '#cccacc', size: 0.78 },
    { type: 'medium',    speed: 1.25, hp: 2, score: 200, color: '#cccacc', size: 0.82 },
    { type: 'heavy',     speed: 0.85, hp: 3, score: 300, color: '#cccacc', size: 0.9 },
    { type: 'fast',      speed: 2.5, hp: 1, score: 150, color: '#cccacc', size: 0.72 },
    { type: 'tankKiller',speed: 1.0, hp: 1, score: 200, color: '#c04000', size: 0.9, contactKill: true },
    { type: 'boss',      speed: 0.5, hp: 4, score: 5000, color: '#ff0000', size: 1.0, colors: ['#ff0000','#00bfff','#ffff00'] },
  ];

  // type strings only — icons come from PU_FOR in sprites.js, effects from applyPowerup
  const POWERUPS = ['armor', 'fire', 'speed', 'life', 'nuke', 'clock', 'shield', 'star', 'shovel'];

  const PLAYER = {
    speed: 2.3,
    fireRate: 14, // frames between shots
    bulletSpeed: 6.5,
    size: 0.8,
  };

  const ENEMY_SPAWN_POINTS = [
    { col: 0, row: 0 },
    { col: 6, row: 0 },
    { col: 12, row: 0 },
  ];

  const MAX_ENEMIES_ON_SCREEN = 4;

  window.BC.GRID = GRID;
  window.BC.TILE = TILE;
  window.BC.W = W;
  window.BC.TILE_TYPES = TILE_TYPES;
  window.BC.TILE_CHARS = TILE_CHARS;
  window.BC.LEVELS = LEVELS;
  window.BC.ENEMIES = ENEMIES;
  window.BC.POWERUPS = POWERUPS;
  window.BC.PLAYER = PLAYER;
  window.BC.ENEMY_SPAWN_POINTS = ENEMY_SPAWN_POINTS;
  window.BC.MAX_ENEMIES_ON_SCREEN = MAX_ENEMIES_ON_SCREEN;
})();
