/* game.js — game state: pac movement, dot eating, lives, modes. */
(function () {
  const M = PM.Maze, T = PM.TILE;
  const SPEED = 128;         // px/s (8 tiles/s at TILE=16)
  const DIRS = {
    up:    { x: 0, y: -1 }, down:  { x: 0, y: 1 },
    left:  { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  // is the tile in `dir` from (c, r) passable for pac?
  function openAt(dir, c, r) {
    const d = DIRS[dir];
    return M.open(c + d.x, r + d.y);
  }

  const game = {
    score: 0, lives: 3, level: 0, dotsLeft: 0, eaten: 0,
    mode: 'ready', modeT: 0,       // ready | play | dying | over | levelup
    pac: { x: 0, y: 0, dir: 'left', next: 'left', mouth: 0, moving: false },
    fruit: { active: false, t: 0 },
    popups: [],                    // {x, y, text, t}

    reset() {
      this.level = 0;
      M.reset(0);
      this.score = 0; this.lives = 3; this.eaten = 0;
      this.fruit.active = false;
      this.popups = [];
      this.placePac();
      if (PM.Ghosts) PM.Ghosts.reset();
      this.dotsLeft = M.remaining();
      this.startReady();
    },
    placePac() {
      this.pac.x = 13.5 * T; this.pac.y = 23 * T + T / 2;
      this.pac.dir = 'left'; this.pac.next = 'left'; this.pac.moving = false;
    },
    startReady() { this.mode = 'ready'; this.modeT = 2.2; PM.Sfx.ready(); },
    popup(x, y, text) { this.popups.push({ x, y, text, t: 1 }); },

    update(dt) {
      this.modeT = Math.max(0, this.modeT - dt);
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.t -= dt; p.y -= 40 * dt;
        if (p.t <= 0) this.popups.splice(i, 1);
      }
      if (this.fruit.active) {
        this.fruit.t -= dt;
        if (this.fruit.t <= 0) this.fruit.active = false;
      }
      if (this.mode === 'ready') {
        if (this.modeT <= 0) this.mode = 'play';
        return;
      }
      if (this.mode === 'dying') {
        if (this.modeT <= 0) {
          if (this.lives <= 0) { this.mode = 'over'; PM.Sfx.over(); }
          else { this.placePac(); this.startReady(); }
        }
        return;
      }
      if (this.mode === 'levelup') {
        if (this.modeT <= 0) this.nextLevel();
        return;
      }
      if (this.mode !== 'play') return;
      this.movePac(dt);
      if (this.fruit.active &&
          Math.hypot(this.pac.x - this.fruit.x, this.pac.y - this.fruit.y) < 14)
        this.eatFruit();
      if (PM.Ghosts) PM.Ghosts.update(dt, this);
    },

    movePac(dt) {
      const p = this.pac;
      p.moving = p.moving || this.canGo(p.dir);
      if (p.moving) p.mouth += dt * 10;
      let dist = SPEED * dt;
      let guard = 0;
      while (dist > 0.001 && guard++ < 8) {
        const c = Math.floor(p.x / T), r = Math.floor(p.y / T);
        const cx = (c + 0.5) * T, cy = (r + 0.5) * T;
        let d = DIRS[p.dir];
        // distance from pac to this tile's center along its heading
        const toCenter = d.x !== 0 ? (cx - p.x) * d.x : (cy - p.y) * d.y;
        if (toCenter >= 0 && toCenter <= dist) {
          p.x = cx; p.y = cy;
          dist -= toCenter;
          if (p.next !== p.dir && openAt(p.next, c, r)) { p.dir = p.next; p.moving = true; }
          if (!openAt(p.dir, c, r)) { p.moving = false; return; }
          d = DIRS[p.dir];
          if (dist <= 0.001) return;
        }
        const step = Math.min(dist, T);
        p.x += d.x * step; p.y += d.y * step;
        dist -= step;
        if (p.x < -T / 2) p.x += 28 * T;
        if (p.x > 28 * T + T / 2) p.x -= 28 * T;
        this.eatAt(Math.floor(p.x / T), Math.floor(p.y / T));
      }
    },

    canGo(dir) {
      const c = Math.floor(this.pac.x / T), r = Math.floor(this.pac.y / T);
      return openAt(dir, c, r);
    },

    eatAt(c, r) {
      const t = M.eat(c, r);
      if (t === 'dot') {
        this.score += 10; this.dotsLeft--; this.eaten++;
        PM.Sfx.waka();
        if (this.eaten === 70 || this.eaten === 170) this.spawnFruit();
        if (this.dotsLeft <= 0) {
          this.level++;
          this.mode = 'levelup'; this.modeT = 1.5;
          PM.Sfx.win();
        }
      } else if (t === 'pellet') {
        this.score += 50; this.dotsLeft--;
        PM.Sfx.pellet();
        if (PM.Ghosts) PM.Ghosts.frighten(this);
      }
    },

    // advance to the next maze (loops back to level 1); keep score and lives
    nextLevel() {
      M.reset(this.level);
      this.eaten = 0;
      this.fruit.active = false;
      this.placePac();
      if (PM.Ghosts) PM.Ghosts.reset();
      this.dotsLeft = M.remaining();
      this.startReady();
    },

    spawnFruit() {
      this.fruit.active = true; this.fruit.t = 9;
    },
    eatFruit() {
      this.fruit.active = false;
      this.score += 100;
      PM.Sfx.fruit();
      this.popup(this.fruit.x, this.fruit.y, '100');
    },
    loseLife() {
      this.lives--;
      PM.Sfx.death();
      this.mode = 'dying'; this.modeT = 1.6;
    }
  };

  game.fruit.x = 13.5 * T; game.fruit.y = 17 * T + T / 2;
  PM.Game = game;
})();
