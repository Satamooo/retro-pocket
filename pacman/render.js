// render.js — canvas drawing: maze, dots, sprites, text
window.PM = window.PM || {};

PM.Render = {
  ctx: null,

  init(canvas) {
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.oy = 32; // HUD strip on top; maze starts below it
  },

  clear() { this.ctx.fillStyle = '#000'; this.ctx.fillRect(0, 0, PM.W, PM.H + PM.HUD); },

  draw(g) {
    this.clear();
    this.drawMaze();
    const blink = Math.floor(performance.now() / 250) % 2 === 0;
    this.drawDots(blink);
    if (g.fruit.active)
      this.drawSprite(PM.SPR.cherry, g.fruit.x, g.fruit.y + this.oy,
        { G: PM.PAL.stem, R: PM.PAL.fruitBody });
    if (PM.Ghosts) for (const gh of PM.Ghosts.list) this.drawGhost(gh);
    this.drawPac(g.pac);
    for (const p of g.popups)
      this.drawText(p.text, p.x - 11, p.y + this.oy - 4, PM.PAL.hud, 2);
    this.drawHud(g);
    this.drawOverlay(g);
  },

  // top strip: score left, level centre, lives + fruit right
  drawHud(g) {
    this.drawText(String(g.score).padStart(6, '0'), 16, 8, PM.PAL.hud, 4);
    this.drawText('LEVEL ' + (g.level + 1), 162, 8, PM.PAL.hud, 4);
    for (let i = 0; i < g.lives - 1; i++) this.drawLife(PM.W - 32 - i * 28, 16);
    const fruits = g.eaten >= 170 ? 2 : g.eaten >= 70 ? 1 : 0;
    for (let i = 0; i < fruits; i++)
      this.drawCherry(PM.W - 120 - i * 28, 16);
  },

  drawLife(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = PM.PAL.pac;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 10, 0.4, 2 * Math.PI - 0.4);
    ctx.closePath();
    ctx.fill();
  },

  drawCherry(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = PM.PAL.stem;
    ctx.fillRect(x, y - 10, 2, 6);
    ctx.fillStyle = PM.PAL.fruitBody;
    ctx.beginPath(); ctx.arc(x - 4, y + 2, 6, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y + 2, 6, 0, 2 * Math.PI); ctx.fill();
  },

  drawOverlay(g) {
    const cx = PM.W / 2;
    if (g.mode === 'ready')
      this.centerText('READY!', cx, 20 * PM.TILE + this.oy, PM.PAL.text, 4);
    else if (g.mode === 'over')
      this.centerText('GAME OVER', cx, 16 * PM.TILE + this.oy, PM.PAL.cherry, 4);
    else if (g.mode === 'levelup')
      this.centerText('LEVEL ' + (g.level + 1), cx, 16 * PM.TILE + this.oy, PM.PAL.text, 4);
  },

  centerText(str, cx, y, color, s) {
    this.drawText(str, Math.round(cx - (str.length * 4 * s - s) / 2), y, color, s);
  },

  drawGhost(g) {
    let rows, colors;
    if (g.state === 'eyes') {
      rows = PM.SPR.eyes; colors = { W: '#fff' };
    } else if (PM.Ghosts.frightT > 0 && g.state === 'normal') {
      const flash = PM.Ghosts.frightT < 2 && Math.floor(performance.now() / 200) % 2 === 0;
      rows = PM.SPR.fright;
      colors = { F: flash ? PM.PAL.frightHi : PM.PAL.fright, W: '#fff' };
    } else {
      rows = PM.SPR[Math.floor(g.anim) % 2 ? 'ghostB' : 'ghostA'];
      colors = { B: PM.PAL[g.name], W: '#fff' };
    }
    this.drawSprite(rows, g.x, g.y + this.oy, colors);
  },

  drawPac(p) {
    const f = Math.cos(p.mouth);
    const frame = !p.moving ? 'Closed' : f > 0.25 ? 'Open' : f > -0.25 ? 'Half' : 'Closed';
    const suf = { right: '', left: 'L', up: 'U', down: 'D' }[p.dir];
    this.drawSprite(PM.SPR['pac' + frame + suf], p.x, p.y + this.oy, { Y: PM.PAL.pac });
  },

  // draw an 8x8-ish wall tile as blue with rounded outer corners
  drawMaze() {
    const ctx = this.ctx, T = PM.TILE;
    ctx.fillStyle = PM.PAL.wall;
    for (let r = 0; r < PM.ROWS; r++) {
      for (let c = 0; c < PM.COLS; c++) {
        const ch = PM.Maze.at(c, r);
        if (ch === '#') {
          ctx.fillRect(c * T, r * T + this.oy, T, T);
        } else if (ch === '-') {
          ctx.fillStyle = PM.PAL.door;
          ctx.fillRect(c * T, r * T + this.oy + 6, T, 4);
          ctx.fillStyle = PM.PAL.wall;
        }
      }
    }
    // hollow out wall interiors for the double-line look:
    // black inset on tiles whose 4 neighbours are all walls
    ctx.fillStyle = '#000';
    for (let r = 0; r < PM.ROWS; r++) {
      for (let c = 0; c < PM.COLS; c++) {
        if (PM.Maze.wall(c, r) &&
            PM.Maze.wall(c - 1, r) && PM.Maze.wall(c + 1, r) &&
            PM.Maze.wall(c, r - 1) && PM.Maze.wall(c, r + 1)) {
          ctx.fillRect(c * T + 4, r * T + this.oy + 4, T - 8, T - 8);
        }
      }
    }
  },

  drawDots(blink) {
    const ctx = this.ctx;
    ctx.fillStyle = PM.PAL.dot;
    for (const k of PM.Maze.dots) {
      const [r, c] = k.split(',').map(Number);
      ctx.fillRect(c * PM.TILE + 6, r * PM.TILE + this.oy + 6, 4, 4);
    }
    if (blink) {
      for (const k of PM.Maze.pellets) {
        const [r, c] = k.split(',').map(Number);
        ctx.fillRect(c * PM.TILE + 2, r * PM.TILE + this.oy + 2, 12, 12);
      }
    }
  },

  // draw a 16x16 char-map sprite at pixel size 1, centred on (x, y)
  drawSprite(rows, x, y, colors) {
    const ctx = this.ctx;
    for (let ry = 0; ry < 16; ry++) {
      for (let rx = 0; rx < 16; rx++) {
        const ch = rows[ry][rx];
        if (ch === '.') continue;
        ctx.fillStyle = colors[ch] || '#F00';
        ctx.fillRect(x - 8 + rx, y - 8 + ry, 1, 1);
      }
    }
  },

  // pixel text at scale s, top-left (x, y)
  drawText(str, x, y, color, s) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    s = s || 1;
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = PM.FONT[ch] || PM.FONT[' '];
      for (let ry = 0; ry < 5; ry++)
        for (let rx = 0; rx < 3; rx++)
          if (g[ry][rx] === '#') ctx.fillRect(cx + rx * s, y + ry * s, s, s);
      cx += 4 * s;
    }
  }
};