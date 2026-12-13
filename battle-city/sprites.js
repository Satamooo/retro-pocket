// sprites.js — NES-style pixel sprites: tanks, bullets, power-ups, flame.
// Each sprite is a 16x16 grid of chars; '.' = transparent. render.js delegates here.
window.BC = window.BC || {};

(function () {
  const TILE = window.BC.TILE; // 48

  // ---- tank, facing UP (pre-rotated for the other 3 dirs) ----
  // Monochrome like the NES original: B = body + tread rails (tank color),
  // N = black tread cleats. Barrel 2px wide at top, body between 3px treads.
  const TANK_UP = [
    'TTT....BB....TTT',
    'NNN....BB....NNN',
    'TTT....BB....TTT',
    'NNN....BB....NNN',
    'TTT.BBBBBBBB.TTT',
    'NNN.BBBBBBBB.NNN',
    'TTT.BBBBBBBB.TTT',
    'NNN.BBBBBBBB.NNN',
    'TTT.BBBBBBBB.TTT',
    'NNN.BBBBBBBB.NNN',
    'TTT.BBBBBBBB.TTT',
    'NNN.BBBBBBBB.NNN',
    'TTT.BBBBBBBB.TTT',
    'NNN.BBBBBBBB.NNN',
    'TTT..........TTT',
    '................',
  ];

  function rotateCW(grid) {
    const n = grid.length, out = [];
    for (let y = 0; y < n; y++) {
      let row = '';
      for (let x = 0; x < n; x++) row += grid[n - 1 - x][y];
      out.push(row);
    }
    return out;
  }
  const TANKS = { up: TANK_UP };
  TANKS.right = rotateCW(TANK_UP);
  TANKS.down = rotateCW(TANKS.right);
  TANKS.left = rotateCW(TANKS.down);

  // ---- power-up icons (white 'W' on transparent; box drawn separately) ----
  const PU = {
    helmet: [ // dome (armor / shield)
      '................', '................', '................',
      '....WWWWWWWW....', '...WWWWWWWWWW...', '..WWWWWWWWWWWW..',
      '..WWWWWWWWWWWW..', '..WWWWWWWWWWWW..', '..WWWWWWWWWWWW..',
      '..WWWWWWWWWWWW..', '...WWWWWWWWWW...', '....WWWWWWWW....',
      '................', '................', '................', '................',
    ],
    star: [ // diamond gem (star / fire)
      '................', '................', '................',
      '.......WW.......', '......WWWW......', '.....WWWWWW.....',
      '....WWWWWWWW....', '...WWWWWWWWWW...', '....WWWWWWWW....',
      '.....WWWWWW.....', '......WWWW......', '.......WW.......',
      '................', '................', '................', '................',
    ],
    grenade: [ // round bomb (nuke)
      '................', '................', '.......WW.......',
      '......WW........', '.....WWWW.......', '....WWWWWW......',
      '...WWWWWWWW.....', '...WWWWWWWW.....', '...WWWWWWWW.....',
      '....WWWWWW......', '.....WWWW.......', '................',
      '................', '................', '................', '................',
    ],
    clock: [ // circle with hands
      '................', '................', '....WWWWWW......',
      '...WWWWWWWW.....', '..WWW....WWW....', '..WW..W...WW....',
      '..WW..W...WW....', '..WW..WW..WW....', '..WWW....WWW....',
      '...WWWWWWWW.....', '....WWWWWW......', '................',
      '................', '................', '................', '................',
    ],
    bolt: [ // lightning (speed)
      '................', '................', '........WWW.....',
      '.......WWW......', '......WWW.......', '.....WWWWWW.....',
      '....WWWWWW......', '.......WWW......', '......WWW.......',
      '.....WWW........', '....WWW.........', '................',
      '................', '................', '................', '................',
    ],
  };
  const PU_FOR = {
    armor: 'helmet', shield: 'helmet', star: 'star', fire: 'star',
    nuke: 'grenade', life: 'tank', clock: 'clock', speed: 'bolt',
  };
  // power-up type -> framed icon in the 32px atlas (speed has no sheet icon)
  const PU_SHEET = {
    armor: 'pu_helmet', shield: 'pu_helmet', star: 'pu_star', fire: 'pu_star',
    nuke: 'pu_grenade', life: 'pu_tank', clock: 'pu_clock', shovel: 'pu_shovel',
  };

  // ---- flame explosion, 3 frames ----
  const FLAME = [
    [
      '................', '................', '................', '................',
      '.......FF.......', '......FFFF......', '.....FFFFFF.....',
      '....FFFFFFFF....', '...FFFFdFFFFF...', '...FFFddddFFF...',
      '...FFddFFddFF...', '...FddFFFFddF...', '....dFFFFFFd....',
      '.....dddddd.....', '................', '................',
    ],
    [
      '................', '.......FF.......', '......FFFF......', '.....FFddFF.....',
      '....FFddddFF....', '...FFddFFddFF...', '..FFdFFFFFFdFF..', '..FdFFFFFFFFdF..',
      '..FdFFFFFFFFdF..', '..FFdFFFFFFdFF..', '...FFddFFddFF...', '....FFddddFF....',
      '.....FFddFF.....', '......FFFF......', '.......FF.......', '................',
    ],
    [
      '................', '................', '...F...FF...F...', '....F..FF..F....',
      '...dF......Fd...', '....dd....dd....', '...d..d..d..d...', '................',
      '....d......d....', '...dd......dd...', '....d......d....', '................',
      '...d...dd...d...', '....d..d...d....', '................', '................',
    ],
  ];
  const FLAME_COLORS = { F: '#f8f8f8', d: '#787878' };

  // ---- palettes ----
  // monochrome like the original: treads share the body color, cleats are black;
  // enemy colors live on the ENEMIES defs in data.js
  function palette(tank, time) {
    let c;
    if (tank.isPlayer) {
      c = '#f0b000'; // sampled golden from the Nintendo promo shot
    } else if (tank.type === 'boss' && tank.colors && tank.colors.length) {
      c = tank.colors[Math.floor(time / 200) % tank.colors.length];
    } else {
      c = tank.color || '#c0c0c0';
    }
    return { B: c, T: c, N: '#000000' };
  }

  function drawGrid(ctx, grid, colors, x, y, scale) {
    for (let gy = 0; gy < grid.length; gy++) {
      const row = grid[gy];
      for (let gx = 0; gx < row.length; gx++) {
        const col = colors[row[gx]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x + gx * scale, y + gy * scale, scale, scale);
      }
    }
  }

  // sheet sprite name per tank (null = code-drawn: boss has no sheet sprite)
  const ENEMY_SHEET = {
    light: 'e_basic', fast: 'e_fast', medium: 'e_power',
    heavy: 'e_armor', tankKiller: 'e_bonus',
  };
  function sheetTankName(tank) {
    if (tank.isPlayer) return 'p1t' + Math.min(4, Math.max(1, tank.firePower || 1));
    return ENEMY_SHEET[tank.type] || null;
  }

  BC.sprites = {
    drawTank(ctx, tank, time) {
      const S = TILE * tank.size;
      const scale = S / 16;
      const ox = tank.x + (TILE - S) / 2;
      const oy = tank.y + (TILE - S) / 2;
      const cx = tank.x + TILE / 2, cy = tank.y + TILE / 2;

      const sheetName = sheetTankName(tank);
      if (sheetName && window.BC.sheet.isReady() && window.BC.sheet.has(sheetName)) {
        window.BC.sheet.draw(ctx, sheetName, cx, cy, S, tank.dir);
      } else {
        drawGrid(ctx, TANKS[tank.dir] || TANKS.up, palette(tank, time), ox, oy, scale);
      }

      // shield / invulnerability: blinking yellow box
      if ((tank.shield > 0 || tank.invuln > 0) && Math.floor(time / 100) % 2 === 0) {
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.strokeRect(ox - 1, oy - 1, S + 2, S + 2);
      }
      // power-up tank: golden blinking border
      if (tank.flash > 0 && Math.floor(time / 80) % 2 === 0) {
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3;
        ctx.strokeRect(ox - 2, oy - 2, S + 4, S + 4);
      }
      // tank-killer: tiny pixel skull on the turret
      if (tank.contactKill) {
        ctx.fillStyle = '#f8f8f8';
        ctx.fillRect(cx - 3, cy - 3, 6, 5);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 2, cy - 2, 1, 2);
        ctx.fillRect(cx + 1, cy - 2, 1, 2);
      }
      // boss HP dots
      if (tank.maxHp > 1) {
        for (let i = 0; i < tank.maxHp; i++) {
          ctx.fillStyle = i < tank.hp ? '#ff3b3b' : '#555555';
          ctx.fillRect(cx - tank.maxHp * 3 + i * 6 + 1, cy + S / 2 + 2, 4, 4);
        }
      }
    },
    drawBullet(ctx, b) {
      ctx.fillStyle = '#f8f8f8';
      const horiz = b.dir === 'left' || b.dir === 'right';
      if (horiz) ctx.fillRect(b.x - 2, b.y - 1, 4, 2);
      else ctx.fillRect(b.x - 1, b.y - 2, 2, 4);
    },
    drawPowerup(ctx, p, time) {
      // framed atlas icon when available (icons already include their border)
      const sheetName = PU_SHEET[p.type];
      if (sheetName && window.BC.sheet.isReady() && window.BC.sheet.has(sheetName)) {
        window.BC.sheet.draw(ctx, sheetName, p.x + TILE / 2, p.y + TILE / 2, TILE, 'up');
        return;
      }
      ctx.fillStyle = '#000000';
      ctx.fillRect(p.x, p.y, TILE, TILE);
      ctx.strokeStyle = '#f8f8f8';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 1, p.y + 1, TILE - 2, TILE - 2);
      if (PU_FOR[p.type] === 'tank') {
        // 1UP: a small tank icon
        const s = (TILE - 12) / 16;
        drawGrid(ctx, TANKS.up, { W: '#f8f8f8', D: '#f8f8f8', P: '#f8f8f8', S: '#f8f8f8' }, p.x + 6, p.y + 6, s);
      } else {
        const grid = PU[PU_FOR[p.type]] || PU.star;
        const s = (TILE - 8) / 16;
        drawGrid(ctx, grid, { W: '#f8f8f8' }, p.x + 4, p.y + 4, s);
      }
    },
    drawFlame(ctx, ex) {
      // sheet fireballs small -> large; code flame stays as fallback
      const EXP = ['fx_exp2', 'fx_exp3', 'fx_exp4'];
      const name = EXP[Math.min(ex.frame, EXP.length - 1)];
      if (window.BC.sheet.isReady() && window.BC.sheet.has(name)) {
        window.BC.sheet.draw(ctx, name, ex.x, ex.y, TILE, 'up');
        return;
      }
      const frame = FLAME[Math.min(ex.frame, FLAME.length - 1)];
      drawGrid(ctx, frame, FLAME_COLORS, ex.x - 24, ex.y - 24, 3);
    },
  };
})();