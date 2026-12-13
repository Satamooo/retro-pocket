/* ghosts.js — four ghosts: house release, chase/scatter AI, fright, collisions. */
(function () {
  const M = PM.Maze, T = PM.TILE;
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const DOOR_X = 14 * T;          // middle of the two door tiles
  const EXIT_Y = 11 * T + T / 2;  // tile above the door
  const HOUSE_Y = 14 * T + T / 2;

  const DEF = [
    { name: 'blinky', x: 13.5 * T, y: EXIT_Y, release: 0, corner: [25, 1] },
    { name: 'pinky',  x: 13.5 * T, y: HOUSE_Y, release: 0, corner: [2, 1] },
    { name: 'inky',   x: 12.5 * T, y: HOUSE_Y, release: 2, corner: [25, 28] },
    { name: 'clyde',  x: 15.5 * T, y: HOUSE_Y, release: 4, corner: [2, 28] }
  ];

  const G = {
    list: [], frightT: 0, chain: 0, phase: 'scatter', phaseT: 7,

    reset() {
      this.list = DEF.map(d => ({
        name: d.name, x: d.x, y: d.y, dir: 'left', state: 'house',
        releaseT: d.release, corner: d.corner, anim: 0, bob: Math.random() * 6
      }));
      this.frightT = 0; this.chain = 0;
      this.phase = 'scatter'; this.phaseT = 7;
    },

    frighten(game) {
      const d = PM.DIFF;
      this.frightT = Math.max(d.frightMin, d.frightBase - d.frightStep * game.level);
      this.chain = 0;
      for (const g of this.list) if (g.state === 'normal') g.dir = OPP[g.dir];
    },

    update(dt, game) {
      if (game.mode !== 'play') return;
      this.phaseT -= dt;
      if (this.phaseT <= 0) {
        this.phase = this.phase === 'scatter' ? 'chase' : 'scatter';
        this.phaseT = this.phase === 'scatter' ? 7 : 20;
        for (const g of this.list) if (g.state === 'normal') g.dir = OPP[g.dir];
      }
      if (this.frightT > 0) this.frightT = Math.max(0, this.frightT - dt);
      for (const g of this.list) this.step(g, dt, game);
      this.collide(game);
    },

    step(g, dt, game) {
      g.anim += dt * 4;
      if (g.state === 'house') {
        g.bob += dt * 5;
        g.y = HOUSE_Y + Math.sin(g.bob) * 2;
        g.releaseT -= dt;
        if (g.releaseT <= 0) g.state = 'leaving';
        return;
      }
      if (g.state === 'leaving') {
        const dx = DOOR_X - g.x, dy = EXIT_Y - g.y;
        const d = Math.hypot(dx, dy), sp = 80 * dt;
        if (d <= sp) { g.x = DOOR_X; g.y = EXIT_Y; g.state = 'normal'; g.dir = 'left'; }
        else { g.x += dx / d * sp; g.y += dy / d * sp; }
        return;
      }
      if (g.state === 'entering') {
        g.y += 120 * dt;
        if (g.y >= HOUSE_Y) {
          g.y = HOUSE_Y; g.x = DOOR_X; g.state = 'house'; g.releaseT = 0;
        }
        return;
      }
      // normal or eyes: tile-to-tile movement
      const fright = this.frightT > 0 && g.state === 'normal';
      const mult = 1 + Math.min(PM.DIFF.speedCap, PM.DIFF.speedStep * game.level);
      const sp = g.state === 'eyes' ? 160 : fright ? 60 : 84 * mult;
      this.target(g, game, fright);
      this.move(g, dt, sp, g.state === 'eyes');
      if (g.state === 'eyes' && Math.abs(g.x - DOOR_X) < T / 2 && Math.abs(g.y - EXIT_Y) < T / 2)
        g.state = 'entering';
    },

    target(g, game, fright) {
      if (fright) { g._tx = null; return; }
      const p = game.pac;
      const pc = Math.floor(p.x / T), pr = Math.floor(p.y / T);
      const pd = DIRS[p.dir];
      let tx, ty;
      if (this.phase === 'scatter' && g.name !== 'blinky') {
        tx = g.corner[0]; ty = g.corner[1];
      } else if (g.name === 'blinky') { tx = pc; ty = pr; }
      else if (g.name === 'pinky') { tx = pc + pd.x * 4; ty = pr + pd.y * 4; }
      else if (g.name === 'inky') {
        const ax = pc + pd.x * 2, ay = pr + pd.y * 2;
        const b = this.list[0];
        tx = 2 * ax - Math.floor(b.x / T); ty = 2 * ay - Math.floor(b.y / T);
      } else { // clyde: shy when close
        const d = Math.hypot(g.x - p.x, g.y - p.y);
        if (d > 8 * T) { tx = pc; ty = pr; } else { tx = g.corner[0]; ty = g.corner[1]; }
      }
      g._tx = tx; g._ty = ty;
    },

    move(g, dt, sp, allowRev) {
      let dist = sp * dt, guard = 0;
      while (dist > 0.001 && guard++ < 8) {
        const c = Math.floor(g.x / T), r = Math.floor(g.y / T);
        const cx = (c + 0.5) * T, cy = (r + 0.5) * T;
        const d = DIRS[g.dir];
        const toC = d.x ? (cx - g.x) * d.x : (cy - g.y) * d.y;
        if (toC >= 0 && toC <= dist) {
          g.x = cx; g.y = cy; dist -= toC;
          g.dir = this.pick(g, c, r, allowRev);
          if (dist <= 0.001) return;
        }
        const dd = DIRS[g.dir];
        const step = Math.min(dist, T);
        g.x += dd.x * step; g.y += dd.y * step; dist -= step;
        if (g.x < -T / 2) g.x += 28 * T;
        if (g.x > 28 * T + T / 2) g.x -= 28 * T;
      }
    },

    pick(g, c, r, allowRev) {
      const useDoor = g.state === 'eyes';
      const opts = [];
      for (const k in DIRS) {
        const d = DIRS[k];
        const pass = useDoor ? M.ghostOpen(c + d.x, r + d.y) : M.open(c + d.x, r + d.y);
        if (!pass) continue;
        if (!allowRev && k === OPP[g.dir]) continue;
        opts.push(k);
      }
      if (!opts.length) return OPP[g.dir];
      if (this.frightT > 0 && g.state === 'normal')
        return opts[Math.floor(Math.random() * opts.length)];
      let best = opts[0], bd = 1e9;
      for (const k of opts) {
        const d = DIRS[k];
        const dx = (c + d.x) - g._tx, dy = (r + d.y) - g._ty;
        const dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = k; }
      }
      return best;
    },

    collide(game) {
      const p = game.pac;
      for (const g of this.list) {
        if (g.state === 'house' || g.state === 'entering' || g.state === 'eyes') continue;
        if (Math.hypot(g.x - p.x, g.y - p.y) > 14) continue;
        if (this.frightT > 0) {
          const pts = [200, 400, 800, 1600][Math.min(this.chain, 3)];
          this.chain++;
          game.score += pts;
          game.popup(g.x, g.y, String(pts));
          PM.Sfx.ghostEat();
          g.state = 'eyes';
        } else {
          game.loseLife();
          this.reset();
          return;
        }
      }
    }
  };

  PM.Ghosts = G;
})();
