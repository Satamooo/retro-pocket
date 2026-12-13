// Battle City — canvas rendering.
window.BC = window.BC || {};

(function () {
  const TILE = window.BC.TILE;
  const T = window.BC.TILE_TYPES;

  // one NES pixel of a 16x16 tile texture
  const U = TILE / 16;

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * U, y * U, w * U, h * U);
  }

  // deterministic speckle so pixel noise never flickers between frames
  function speck(seed) {
    let s = (seed % 2147483646) + 1;
    return function () {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    };
  }

  // exact 16x16 tiles extracted from the native NES captures (_refs/*.png)
  const TILES = {
    // water speckle extracted from the StrategyWiki Battle City water tile
    water: {
      pal: { a: '#4241ff', b: '#a5fff7', c: '#bdbebd' },
      map: [
        'aaaaabacaaaaabac',
        'acaaaaaaacaaaaaa',
        'bacaaaaabacaaaaa',
        'abacbacaabacbaca',
        'aaababacaaababac',
        'aaacaaaaaaacaaaa',
        'abcacaaaabcacaaa',
        'cabaaabacabaaaba',
        'aaaaabacaaaaabac',
        'acaaaaaaacaaaaaa',
        'bacaaaaabacaaaaa',
        'abacbacaabacbaca',
        'aaababacaaababac',
        'aaacaaaaaaacaaaa',
        'abcacaaaabcacaaa',
        'cabaaabacabaaaba',
      ],
    },
    brick: {
      pal: { a: '#b40204', b: '#848284', c: '#d44a04' },
      map: [
        'aaaabaaaaaaabaaa',
        'ccccbaccccccbacc',
        'ccccbaccccccbacc',
        'bbbbbbbbbbbbbbbb',
        'baaaaaaabaaaaaaa',
        'baccccccbacccccc',
        'baccccccbacccccc',
        'bbbbbbbbbbbbbbbb',
        'aaaabaaaaaaabaaa',
        'ccccbaccccccbacc',
        'ccccbaccccccbacc',
        'bbbbbbbbbbbbbbbb',
        'baaaaaaabaaaaaaa',
        'baccccccbacccccc',
        'baccccccbacccccc',
        'bbbbbbbbbbbbbbbb',
      ],
    },
    tree: {
      pal: { a: '#000000', b: '#003c14', c: '#004400', d: '#80d010' },
      map: [
        'abbbcbdaabbbcbda',
        'bbcdbdbdbbcdbdbd',
        'bbbbbdddbbbbbddd',
        'cbbddcbdcbbddcbd',
        'bbdcdddcbbdcdddc',
        'bcbdddddbcbddddd',
        'dddddcdddddddcdd',
        'addcdddaaddcddda',
        'abbbcbdaabbbcbda',
        'bbcdbdbdbbcdbdbd',
        'bbbbbdddbbbbbddd',
        'cbbddcbdcbbddcbd',
        'bbdcdddcbbdcdddc',
        'bcbdddddbcbddddd',
        'dddddcdddddddcdd',
        'addcdddaaddcddda',
      ],
    },
    steel: {
      pal: { a: '#cccacc', b: '#848284', c: '#fcfefc' },
      map: [
        'aaaaaaaaaaaaaaaa',
        'aaaaaaabaaaaaaab',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aabbbbbbaabbbbbb',
        'abbbbbbbabbbbbbb',
        'aaaaaaaaaaaaaaaa',
        'aaaaaaabaaaaaaab',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aaccccbbaaccccbb',
        'aabbbbbbaabbbbbb',
        'abbbbbbbabbbbbbb',
      ],
    },
    eagle: {
      pal: { a: '#040604', b: '#848284', c: '#b40204' },
      map: [
        'aaaaaaaaaaaaaaaa',
        'bbaaaaaaaaaaaabb',
        'abbaaabbbaaaabba',
        'bbbbaaabcbaabbbb',
        'abbbaaabbaaabbba',
        'bbbbbbabbabbbbbb',
        'aabcbbbbbbbbcbaa',
        'abbbcbbbbbbcbbba',
        'aabbbbcbbcbbbbaa',
        'aabbbbbbbbbbbbaa',
        'aaabbbabbabbbaaa',
        'aaaaaaabbaaaaaaa',
        'aaaaaabbbbaaaaaa',
        'aaaabbbbbbbbaaaa',
        'aaaabbabbabbaaaa',
        'aaaaaaaaaaaaaaaa',
      ],
    },
  };

  function drawMap(ctx, t) {
    for (let r = 0; r < 16; r++) {
      const row = t.map[r];
      for (let c = 0; c < 16; c++) {
        const color = t.pal[row[c]];
        if (color) px(ctx, c, r, 1, 1, color);
      }
    }
  }

  // sheet sprite per tile type (null = not on the sheet, keep code drawing)
  function sheetTileName(type, time) {
    switch (type) {
      case T.BRICK: return 't_brick';
      case T.STEEL: return 't_steel';
      case T.WATER: return Math.floor(time / 250) % 2 ? 't_water2' : 't_water1';
      case T.TREE:
      case T.GRASS: return 't_tree';
      case T.ICE: return 't_ice';
      case T.BASE: return 'fx_base';
      default: return null;
    }
  }

  function drawTile(ctx, type, col, row, time) {
    const name = sheetTileName(type, time);
    if (window.BC.sheet.isReady() && name && window.BC.sheet.has(name)) {
      ctx.save();
      ctx.translate(col * TILE, row * TILE);
      window.BC.sheet.draw(ctx, name, TILE / 2, TILE / 2, TILE, 'up');
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(col * TILE, row * TILE);
    ctx.beginPath();
    ctx.rect(0, 0, TILE, TILE);
    ctx.clip();

    switch (type) {
      case T.BRICK:
        drawMap(ctx, TILES.brick);
        break;
      case T.STEEL:
        drawMap(ctx, TILES.steel);
        break;
      case T.WATER:
        drawMap(ctx, TILES.water);
        break;
      case T.TREE:
      case T.GRASS:
        drawMap(ctx, TILES.tree);
        break;
      case T.BASE:
        drawMap(ctx, TILES.eagle);
        break;
      case T.ICE: {
        px(ctx, 0, 0, 16, 16, '#98c8f8');
        px(ctx, 2, 2, 5, 2, '#ffffff');
        px(ctx, 9, 4, 4, 2, '#ffffff');
        px(ctx, 4, 8, 6, 2, '#ffffff');
        px(ctx, 10, 11, 4, 2, '#ffffff');
        px(ctx, 1, 12, 4, 2, '#c8e0ff');
        break;
      }
      case T.SAND: {
        px(ctx, 0, 0, 16, 16, '#d4a574');
        const rnd = speck(col * 41 + row * 67 + 5);
        for (let i = 0; i < 10; i++) {
          px(ctx, Math.floor(rnd() * 15), Math.floor(rnd() * 15), 1, 1, '#b8865a');
        }
        break;
      }
      case T.SNOW: {
        px(ctx, 0, 0, 16, 16, '#e8eef4');
        const rnd = speck(col * 43 + row * 71 + 9);
        for (let i = 0; i < 8; i++) {
          px(ctx, Math.floor(rnd() * 14), Math.floor(rnd() * 14), 2, 2, '#c8d4e0');
        }
        break;
      }
      case T.FACTORY: {
        px(ctx, 0, 0, 16, 16, '#000000');
        px(ctx, 1, 1, 14, 3, '#505050');  // roof
        px(ctx, 1, 4, 14, 11, '#909090'); // body
        px(ctx, 3, 6, 3, 3, '#202020');   // windows
        px(ctx, 10, 6, 3, 3, '#202020');
        px(ctx, 6, 10, 4, 5, '#404040');  // door
        break;
      }
    }
    ctx.restore();
  }

  function drawTank(ctx, tank, time) {
    window.BC.sprites.drawTank(ctx, tank, time);
  }

  function drawBullet(ctx, b) {
    window.BC.sprites.drawBullet(ctx, b);
  }

  function drawPowerup(ctx, p, time) {
    window.BC.sprites.drawPowerup(ctx, p, time);
  }

  function drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGrassOverlay(ctx, grid, hideTanks) {
    // draw grass/tree tiles on top of tanks so tanks hide under them (NES original: forests conceal tanks)
    // a tank sitting on a forest tile gets the forest_tank sprite (tank peeking through the bushes)
    const hiding = new Set();
    for (const t of hideTanks || []) {
      hiding.add(Math.floor(t.y / TILE) + ',' + Math.floor(t.x / TILE));
    }
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const t = grid[r][c];
        if (t !== T.GRASS && t !== T.TREE) continue;
        if (hiding.has(r + ',' + c) && window.BC.sheet.isReady() && window.BC.sheet.has('forest_tank')) {
          window.BC.sheet.draw(ctx, 'forest_tank', c * TILE + TILE / 2, r * TILE + TILE / 2, TILE, 'up');
        } else {
          drawTile(ctx, t, c, r, 0);
        }
      }
    }
  }

  function drawFlame(ctx, ex) {
    window.BC.sprites.drawFlame(ctx, ex);
  }

  window.BC.render = { drawTile, drawTank, drawBullet, drawPowerup, drawParticles, drawGrassOverlay, drawFlame };
})();
