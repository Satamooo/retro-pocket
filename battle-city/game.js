// Battle City — game logic: entities, movement, collisions, levels.
window.BC = window.BC || {};

(function () {
  const TILE = window.BC.TILE;
  const GRID = window.BC.GRID;
  const W = window.BC.W;
  const T = window.BC.TILE_TYPES;
  const LEVELS = window.BC.LEVELS;
  const ENEMIES = window.BC.ENEMIES;
  const POWERUPS = window.BC.POWERUPS;
  const PLAYER = window.BC.PLAYER;
  const SPAWN_POINTS = window.BC.ENEMY_SPAWN_POINTS;
  const MAX_ENEMIES_ON_SCREEN = window.BC.MAX_ENEMIES_ON_SCREEN;

  const DIRS = {
    up:    { dx: 0, dy: -1 },
    down:  { dx: 0, dy: 1 },
    left:  { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  };

  function tileAtPixel(grid, x, y) {
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    if (c < 0 || r < 0 || c >= GRID || r >= GRID) return T.STEEL; // treat outside as solid
    return grid[r][c];
  }

  function rectBlocked(grid, x, y, tank, enemies, player) {
    // check the 4 corners of the tank rect
    const corners = [
      [x + 2, y + 2], [x + TILE - 3, y + 2],
      [x + 2, y + TILE - 3], [x + TILE - 3, y + TILE - 3],
    ];
    for (const [cx, cy] of corners) {
      const t = tileAtPixel(grid, cx, cy);
      if (t === T.BRICK || t === T.STEEL || t === T.WATER || t === T.BASE) return true;
      // trees/grass are passable — tanks drive through and hide under them (like the NES original)
    }
    // tank-vs-tank collision
    const otherTanks = tank.isPlayer ? enemies : [player, ...enemies.filter(e => e !== tank)];
    for (const other of otherTanks) {
      if (!other || other === tank || other.alive === false) continue;
      // killer tank ignores the player: it can walk straight through the player
      if (tank.contactKill && other === player) continue;
      if (other.x < x + TILE && other.x + TILE > x && other.y < y + TILE && other.y + TILE > y) return true;
    }
    return false;
  }

  function makeGrid(level) {
    return level.map.map(row => row.split('').map(ch => window.BC.TILE_CHARS[ch]));
  }

  function makePlayer() {
    return {
      x: 6 * TILE, y: 11 * TILE,
      dir: 'up',
      speed: PLAYER.speed,
      fireRate: PLAYER.fireRate,
      firePower: 1,
      bulletSpeed: PLAYER.bulletSpeed,
      size: PLAYER.size,
      color: '#58d68d',
      shield: 0,
      invuln: 0,
      fireCooldown: 0,
      alive: true,
      isPlayer: true,
    };
  }

  function makeEnemy(typeDef, spawn) {
    const idx = Math.floor(Math.random() * ENEMIES.length);
    const def = ENEMIES[idx];
    return {
      x: spawn.col * TILE, y: spawn.row * TILE,
      dir: 'down',
      speed: def.speed * (0.9 + Math.random() * 0.25),
      hp: def.hp,
      maxHp: def.hp,
      score: def.score,
      size: def.size,
      color: def.color,
      fireCooldown: 40 + Math.random() * 80,
      bulletSpeed: 4.6,
      alive: true,
      isEnemy: true,
      type: def.type,
      contactKill: !!def.contactKill,
      colors: def.colors || null,
      flash: 0,
      guaranteedPowerup: false,
    };
  }

  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = ui;
      this.state = 'start';
      this.levelIndex = 0;
      this.reset();
      this.state = 'start';
    }

    reset() {
      this.score = 0;
      this.lives = 3;
      this.levelIndex = 0;
      this.highScore = parseInt(localStorage.getItem('battleCityHighScore') || '0', 10);
      this.shells = 0;
      this.loadLevel(0);
    }

    loadLevel(idx) {
      const level = LEVELS[idx];
      this.grid = makeGrid(level);
      this.player = makePlayer();
      this.enemies = [];
      this.bullets = [];
      this.powerups = [];
      this.particles = [];
      this.explosions = [];
      this.enemiesToSpawn = level.enemies;
      this.spawnedCount = 0;
      this.factorySpawned = new Set();
      this.factoryDestroyed = new Set();
      this.spawnTimer = 0;
      this.shake = 0;
      this.baseAlive = true;
      this.enemySpeedMult = level.enemySpeed;
      this.levelTransition = 0;
      this.freezeTimer = 0;
      this.shovelTimer = 0;
      this.shovelRing = null;
      this.ui.update();
    }

    start() {
      this.reset();
      this.state = 'playing';
      this.ui.showOverlay(null);
      this.ui.update();
    }

    // note: reset() -> loadLevel() leaves state as-is; start() sets it to 'playing'

    pause() {
      if (this.state === 'playing') { this.state = 'paused'; this.ui.showOverlay('paused'); }
      else if (this.state === 'paused') { this.state = 'playing'; this.ui.showOverlay(null); }
    }



    // ---------- input ----------
    setInput(dir, shoot) {
      this.inputDir = dir;
      this.inputShoot = shoot;
    }

    // ---------- main update ----------
    update(dt) {
      if (this.state !== 'playing') return;
      // frames at 60fps represented by this tick — keeps speeds identical at any refresh rate
      const F = Math.min(1, Math.max(0, (dt || 0) * 60));
      this.dtFrames = F;
      if (this.freezeTimer > 0) this.freezeTimer -= F;
      if (this.shovelTimer > 0) {
        this.shovelTimer -= F;
        if (this.shovelTimer <= 0) this.revertShovel();
      }
      this.handleRespawn();
      this.updatePlayer();
      this.updateEnemies();
      this.updateBullets();
      this.updatePowerups();
      this.updateParticles();
      this.updateExplosions();
      this.updateSpawning();
      this.shake = Math.max(0, this.shake - 0.6 * F);

      if (!this.baseAlive) { this.gameOver(); return; }
      if (this.enemiesToSpawn <= 0 && this.enemies.length === 0 && this.levelTransition <= 0) {
        this.levelComplete();
      }
      if (this.levelTransition > 0) {
        this.levelTransition -= F;
        if (this.levelTransition <= 0) this.nextLevel();
      }
    }

    // ---------- player ----------
    tileAt(tank) {
      const col = Math.floor((tank.x + TILE / 2) / TILE);
      const row = Math.floor((tank.y + TILE / 2) / TILE);
      return this.grid[row] ? this.grid[row][col] : null;
    }

    // is a small sideways nudge along one axis free of tiles and tanks?
    axisClear(tank, axis, delta) {
      const nx = tank.x + (axis === 'x' ? delta : 0);
      const ny = tank.y + (axis === 'y' ? delta : 0);
      return !rectBlocked(this.grid, nx, ny, tank, this.enemies, this.player);
    }

    updatePlayer() {
      const p = this.player;
      if (!p.alive) return;
      const F = this.dtFrames;
      if (p.invuln > 0) p.invuln -= F;
      if (p.shield > 0) p.shield -= F;
      if (p.fireCooldown > 0) p.fireCooldown -= F;

      const desired = this.inputDir;

      if (desired) {
        // the held key is what matters — the tank faces it every tick, never
        // waits for grid alignment to change direction.
        p.dir = desired;

        // snap the perpendicular axis onto the nearest 2px grid line: the jump
        // is at most 1px (invisible), so a turn is perfectly crisp with zero
        // sideways drift, and the tank always stays inside the lane's
        // collision window (walls need a ~2px margin either side).
        if (desired === 'up' || desired === 'down') {
          const sx = Math.round(p.x / 2) * 2;
          if (sx !== p.x && this.axisClear(p, 'x', sx - p.x)) p.x = sx;
        } else {
          const sy = Math.round(p.y / 2) * 2;
          if (sy !== p.y && this.axisClear(p, 'y', sy - p.y)) p.y = sy;
        }

        // move — only while a direction key is held; nothing moves on its own
        const speed = p.speed * F;
        let nx = p.x, ny = p.y;
        if (desired === 'up') ny -= speed;
        else if (desired === 'down') ny += speed;
        else if (desired === 'left') nx -= speed;
        else if (desired === 'right') nx += speed;
        nx = Math.max(0, Math.min(W - TILE, nx));
        ny = Math.max(0, Math.min(W - TILE, ny));
        if (!rectBlocked(this.grid, nx, ny, p, this.enemies, p)) {
          p.x = nx; p.y = ny;
        }
        // blocked head-on: stay put — the perpendicular axis is already snapped
        // above, so there is no sideways slide along walls.
      }

      // shoot
      if (this.inputShoot && p.fireCooldown <= 0) {
        this.fireBullet(p, true);
      }
    }

    // ---------- enemies ----------
    updateEnemies() {
      // frozen: enemies hold still — no movement, no spawn, no firing, no contact kill
      if (this.freezeTimer > 0) return;
      const F = this.dtFrames;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.flash > 0) e.flash -= F;
        if (e.fireCooldown > 0) e.fireCooldown -= F;

        const onIce = this.tileAt(e) === T.ICE;
        const speed = e.speed * this.enemySpeedMult * F;
        let nx = e.x, ny = e.y;
        if (e.dir === 'up') ny -= speed;
        else if (e.dir === 'down') ny += speed;
        else if (e.dir === 'left') nx -= speed;
        else if (e.dir === 'right') nx += speed;
        nx = Math.max(0, Math.min(W - TILE, nx));
        ny = Math.max(0, Math.min(W - TILE, ny));
        if (!rectBlocked(this.grid, nx, ny, e, this.enemies, this.player)) {
          e.x = nx; e.y = ny;
        } else {
          // blocked: pick a new direction (harder on ice)
          this.pickEnemyDir(e, onIce);
        }

        // factory: enemy walking over it spawns bricks around it
        const fc = Math.floor((e.x + TILE / 2) / TILE);
        const fr = Math.floor((e.y + TILE / 2) / TILE);
        if (this.grid[fr] && this.grid[fr][fc] === T.FACTORY) {
          this.factoryAround(fc, fr);
        }

        // tank killer: contact kills the player regardless of shield (but respects respawn invulnerability)
        const p = this.player;
        if (e.contactKill && p.alive && p.invuln <= 0 &&
          e.x < p.x + TILE && e.x + TILE > p.x && e.y < p.y + TILE && e.y + TILE > p.y) {
          this.killPlayer();
        }

        // occasional random turn — rare on ice
        if (!onIce && Math.random() < 0.012 * F) {
          const dirs = ['up', 'down', 'left', 'right'];
          e.dir = dirs[Math.floor(Math.random() * 4)];
        }

        // fire
        if (e.fireCooldown <= 0 && Math.random() < 0.6 * F) {
          this.fireBullet(e, false);
          e.fireCooldown = 70 + Math.random() * 90;
        }
      }
      this.enemies = this.enemies.filter(e => e.alive);
    }

    factoryAround(col, row) {
      const key = row + ',' + col;
      if (this.factorySpawned.has(key)) return;
      const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      const occupied = (nc, nr) => {
        const all = [...this.enemies, this.player];
        return all.some(t => t && t.alive !== false &&
          Math.floor((t.x + TILE / 2) / TILE) === nc && Math.floor((t.y + TILE / 2) / TILE) === nr);
      };
      let placed = false;
      for (const [dc, dr] of dirs) {
        const nc = col + dc, nr = row + dr;
        if (nr < 0 || nr >= this.grid.length || nc < 0 || nc >= this.grid[0].length) continue;
        if (this.grid[nr][nc] === T.EMPTY && !occupied(nc, nr)) {
          this.grid[nr][nc] = T.BRICK;
          placed = true;
        }
      }
      if (placed) {
        this.factorySpawned.add(key);
        window.BC.audio.brickHit();
      }
    }

    pickEnemyDir(e, onIce) {
      // ice: only change direction when nearly grid-aligned
      if (onIce) {
        const gx = Math.round(e.x / TILE) * TILE;
        const gy = Math.round(e.y / TILE) * TILE;
        if (Math.abs(e.x - gx) >= 3 || Math.abs(e.y - gy) >= 3) return; // keep sliding
      }
      const baseCol = 6;
      const eCol = Math.round((e.x + TILE / 2) / TILE);
      const toward = baseCol < eCol ? 'left' : baseCol > eCol ? 'right' : 'down';
      const options = [toward, 'down', 'left', 'right', 'up'];
      for (const d of options) {
        const speed = e.speed * this.enemySpeedMult * this.dtFrames;
        let nx = e.x, ny = e.y;
        if (d === 'up') ny -= speed;
        else if (d === 'down') ny += speed;
        else if (d === 'left') nx -= speed;
        else if (d === 'right') nx += speed;
        nx = Math.max(0, Math.min(W - TILE, nx));
        ny = Math.max(0, Math.min(W - TILE, ny));
        if (!rectBlocked(this.grid, nx, ny, e, this.enemies, this.player)) {
          e.dir = d;
          return;
        }
      }
      // all blocked: stay
    }

    // ---------- bullets ----------
    fireBullet(tank, friendly) {
      const dir = DIRS[tank.dir];
      const cx = tank.x + TILE / 2;
      const cy = tank.y + TILE / 2;
      const bx = cx + dir.dx * (TILE / 2 + 6);
      const by = cy + dir.dy * (TILE / 2 + 6);

      if (friendly && tank.firePower >= 3) {
        // double shot (two parallel bullets)
        const perp = tank.dir === 'up' || tank.dir === 'down' ? { dx: 1, dy: 0 } : { dx: 0, dy: 1 };
        this.bullets.push({ x: bx + perp.dx * 10, y: by + perp.dy * 10, dir: tank.dir, friendly: true, speed: tank.bulletSpeed });
        this.bullets.push({ x: bx - perp.dx * 10, y: by - perp.dy * 10, dir: tank.dir, friendly: true, speed: tank.bulletSpeed });
      } else {
        this.bullets.push({ x: bx, y: by, dir: tank.dir, friendly: friendly, speed: tank.bulletSpeed });
      }

      if (friendly) tank.fireCooldown = tank.fireRate;
      if (friendly) window.BC.audio.shoot();
      else window.BC.audio.enemyShoot();
    }

    updateBullets() {
      const newBullets = [];
      for (const b of this.bullets) {
        // enemy bullets hold still while enemies are frozen
        if (!b.friendly && this.freezeTimer > 0) {
          newBullets.push(b);
          continue;
        }
        const dir = DIRS[b.dir];
        const F = this.dtFrames;
        b.x += dir.dx * b.speed * F;
        b.y += dir.dy * b.speed * F;

        // out of bounds
        if (b.x < -10 || b.y < -10 || b.x > W + 10 || b.y > W + 10) continue;

        // tile collision
        const tile = tileAtPixel(this.grid, b.x, b.y);
        if (tile === T.BRICK) {
          const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
          this.grid[r][c] = T.EMPTY;
          this.spawnParticles(b.x, b.y, '#a8542c', 8);
          window.BC.audio.brickHit();
          continue;
        }
        if (tile === T.STEEL) {
          // steel-break shell: a friendly bullet with a charge destroys steel, consuming it
          if (b.friendly && this.shells > 0) {
            const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
            if (this.grid[r] && this.grid[r][c] === T.STEEL) {
              this.grid[r][c] = T.EMPTY;
              this.shells--;
              this.score += 100;
              this.spawnParticles(b.x, b.y, '#c9ced6', 10);
              window.BC.audio.hit();
              this.ui.update();
            }
          } else {
            this.spawnParticles(b.x, b.y, '#c9ced6', 4);
          }
          continue;
        }
        if (tile === T.FACTORY) {
          if (b.friendly) {
            const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
            const key = r + ',' + c;
            if (!this.factoryDestroyed.has(key)) {
              this.factoryDestroyed.add(key);
              this.score += 500;
              this.grid[r][c] = T.EMPTY;
              this.spawnParticles(b.x, b.y, '#ffd166', 18);
              window.BC.audio.explosion();
              this.ui.update();
            }
          }
          continue;
        }
        if (tile === T.BASE) {
          if (!b.friendly) {
            this.grid[Math.floor(b.y / TILE)][Math.floor(b.x / TILE)] = T.EMPTY;
            this.baseAlive = false;
            this.shake = 12;
            this.spawnParticles(b.x, b.y, '#ffd166', 30);
            window.BC.audio.explosion();
          }
          continue;
        }

        // tank collision
        if (b.friendly) {
          let hit = false;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (b.x > e.x && b.x < e.x + TILE && b.y > e.y && b.y < e.y + TILE) {
              e.hp--;
              hit = true;
              if (e.hp <= 0) {
                this.killEnemy(e);
              } else {
                this.spawnParticles(b.x, b.y, '#ffffff', 6);
                window.BC.audio.hit();
              }
              break;
            }
          }
          if (hit) continue;
        } else {
          const p = this.player;
          if (p.alive && p.invuln <= 0 && b.x > p.x && b.x < p.x + TILE && b.y > p.y && b.y < p.y + TILE) {
            if (p.shield > 0) {
              p.shield = 0;
              this.spawnParticles(b.x, b.y, '#58d68d', 10);
              window.BC.audio.hit();
            } else {
              this.killPlayer();
            }
            continue;
          }
        }

        newBullets.push(b);
      }
      this.bullets = newBullets;
    }

    // ---------- enemies spawning ----------
    updateSpawning() {
      // frozen: no new enemies spawn while enemies are frozen
      if (this.freezeTimer > 0) return;
      if (this.enemiesToSpawn <= 0) return;
      if (this.enemies.length >= MAX_ENEMIES_ON_SCREEN) return;
      this.spawnTimer -= this.dtFrames;
      if (this.spawnTimer <= 0) {
        // pick a free spawn point
        const free = SPAWN_POINTS.filter(s => !this.enemies.some(e => Math.abs(e.x - s.col * TILE) < TILE && Math.abs(e.y - s.row * TILE) < TILE));
        if (free.length > 0) {
          const spawn = free[Math.floor(Math.random() * free.length)];
          const e = makeEnemy(null, spawn);
          this.spawnedCount = (this.spawnedCount || 0) + 1;
          if (this.spawnedCount % 7 === 0) {
            e.flash = 120; // ~2s blink
            e.guaranteedPowerup = true;
          }
          this.enemies.push(e);
          this.enemiesToSpawn--;
          this.spawnTimer = 90 + Math.random() * 60;
        } else {
          this.spawnTimer = 30;
        }
      }
    }

    // ---------- power-ups ----------
    updatePowerups() {
      const p = this.player;
      const newPowerups = [];
      for (const pu of this.powerups) {
        pu.ttl -= this.dtFrames;
        if (pu.ttl <= 0) continue;
        if (p.alive && pu.x < p.x + TILE && pu.x + TILE > p.x && pu.y < p.y + TILE && pu.y + TILE > p.y) {
          this.applyPowerup(pu);
          continue;
        }
        newPowerups.push(pu);
      }
      this.powerups = newPowerups;
    }

    applyPowerup(pu) {
      const p = this.player;
      if (pu.type === 'armor') {
        p.shield = 900;
        window.BC.audio.powerup();
      } else if (pu.type === 'fire') {
        p.firePower = Math.min(3, p.firePower + 1);
        p.fireRate = p.firePower === 1 ? PLAYER.fireRate : p.firePower === 2 ? 10 : 7;
        window.BC.audio.powerup();
      } else if (pu.type === 'speed') {
        p.speed = Math.min(3.6, p.speed + 0.6);
        window.BC.audio.powerup();
      } else if (pu.type === 'life') {
        this.lives++;
        window.BC.audio.life();
      } else if (pu.type === 'nuke') {
        window.BC.audio.explosion();
        for (const e of this.enemies) {
          if (e.alive) {
            this.score += e.score;
            this.spawnParticles(e.x + TILE / 2, e.y + TILE / 2, e.color, 18);
            e.alive = false;
          }
        }
        this.enemies = this.enemies.filter(e => e.alive);
        this.shake = 10;
      } else if (pu.type === 'clock') {
        this.freezeTimer = 600; // 10s freeze at 60fps
        window.BC.audio.powerup();
      } else if (pu.type === 'shield') {
        p.invuln = 360; // 6s invulnerability
        window.BC.audio.powerup();
      } else if (pu.type === 'star') {
        // max firepower + one steel-break shell charge
        p.firePower = 3;
        p.fireRate = 7;
        this.shells = (this.shells || 0) + 1;
        window.BC.audio.powerup();
      } else if (pu.type === 'shovel') {
        this.applyShovel();
        window.BC.audio.powerup();
      }
      this.ui.update();
    }

    // temporary steel ring around the base; reverts when shovelTimer hits 0
    applyShovel() {
      this.revertShovel(); // clear any previous ring first
      let br = -1, bc = -1;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (this.grid[r][c] === T.BASE) { br = r; bc = c; }
        }
      }
      if (br < 0) return;
      const ring = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = br + dr, c = bc + dc;
          if (r < 0 || c < 0 || r >= GRID || c >= GRID) continue;
          if (this.grid[r][c] === T.BASE) continue;
          ring.push({ r, c, prev: this.grid[r][c] });
          this.grid[r][c] = T.STEEL;
        }
      }
      this.shovelRing = ring;
      this.shovelTimer = 600; // 10s at 60fps
    }

    revertShovel() {
      if (!this.shovelRing) { this.shovelTimer = 0; return; }
      for (const t of this.shovelRing) {
        // only restore if still steel (a shell may have broken it)
        if (this.grid[t.r][t.c] === T.STEEL) this.grid[t.r][t.c] = t.prev;
      }
      this.shovelRing = null;
      this.shovelTimer = 0;
    }

    // ---------- particles ----------
    spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 30 + Math.random() * 30,
          maxLife: 60,
          size: 2 + Math.random() * 4,
          color,
        });
      }
    }

    updateParticles() {
      const F = this.dtFrames;
      for (const p of this.particles) {
        p.x += p.vx * F; p.y += p.vy * F;
        const decay = Math.pow(0.94, F);
        p.vx *= decay; p.vy *= decay;
        p.life -= F;
      }
      this.particles = this.particles.filter(p => p.life > 0);
    }

    // ---------- explosions (flame sprite on tank death) ----------
    spawnExplosion(x, y) {
      this.explosions.push({ x, y, t: 0, frame: 0 });
    }

    updateExplosions() {
      const F = this.dtFrames;
      for (const ex of this.explosions) {
        ex.t += F;
        ex.frame = ex.t < 7 ? 0 : ex.t < 14 ? 1 : 2;
      }
      this.explosions = this.explosions.filter(ex => ex.t < 22);
    }

    // ---------- kills ----------
    killEnemy(e) {
      e.alive = false;
      this.score += e.score;
      this.shake = Math.max(this.shake, 6);
      this.spawnParticles(e.x + TILE / 2, e.y + TILE / 2, e.color, 22);
      this.spawnExplosion(e.x + TILE / 2, e.y + TILE / 2);
      window.BC.audio.explosion();
      // drop power-up — guaranteed for flashing tank
      const guaranteed = !!e.guaranteedPowerup;
      if (guaranteed || Math.random() < 0.3) {
        const def = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
        this.powerups.push({
          x: e.x, y: e.y,
          type: def,
          ttl: 600,
        });
      }
      this.ui.update();
    }

    killPlayer() {
      const p = this.player;
      if (!p.alive) return;
      p.alive = false;
      this.shake = 10;
      this.spawnParticles(p.x + TILE / 2, p.y + TILE / 2, '#58d68d', 30);
      this.spawnExplosion(p.x + TILE / 2, p.y + TILE / 2);
      window.BC.audio.explosion();
      this.lives--;
      this.ui.update();
      if (this.lives <= 0) {
        this.gameOver();
      } else {
        // respawn after delay
        this.respawnTimer = 70;
        this.pendingRespawn = true;
      }
    }

    // called from update() — handle respawn
    handleRespawn() {
      if (this.pendingRespawn) {
        this.respawnTimer -= this.dtFrames;
        if (this.respawnTimer <= 0) {
          this.pendingRespawn = false;
          const keepSpeed = this.player.speed;
          const keepFire = this.player.firePower;
          this.player = makePlayer();
          this.player.speed = keepSpeed;
          this.player.firePower = keepFire;
          this.player.fireRate = keepFire === 1 ? PLAYER.fireRate : keepFire === 2 ? 10 : 7;
          this.player.invuln = 120;
          this.ui.update();
        }
      }
    }

    // ---------- level flow ----------
    levelComplete() {
      this.levelTransition = 90;
      this.score += 500;
      window.BC.audio.win();
      this.ui.update();
    }

    nextLevel() {
      if (this.levelIndex + 1 >= LEVELS.length) {
        this.win();
        return;
      }
      this.levelIndex++;
      this.loadLevel(this.levelIndex);
      this.state = 'playing';
      this.ui.showOverlay(null);
    }

    win() {
      this.state = 'win';
      this.saveHighScore();
      this.ui.showOverlay('win');
      this.ui.update();
    }

    gameOver() {
      if (this.state === 'gameover') return;
      this.state = 'gameover';
      this.saveHighScore();
      window.BC.audio.gameOver();
      this.ui.showOverlay('gameover');
      this.ui.update();
    }

    saveHighScore() {
      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('battleCityHighScore', String(this.highScore));
      }
    }

    // ---------- render ----------
    render() {
      const ctx = this.ctx;
      const time = performance.now();
      ctx.clearRect(0, 0, W, W);

      // screen shake
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.save();
      ctx.translate(sx, sy);

      // tiles
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const t = this.grid[r][c];
          if (t !== T.EMPTY) window.BC.render.drawTile(ctx, t, c, r, time);
        }
      }

      // base is drawn as tile already

      // power-ups
      for (const pu of this.powerups) window.BC.render.drawPowerup(ctx, pu, time);

      // bullets
      for (const b of this.bullets) window.BC.render.drawBullet(ctx, b);

      // enemies
      for (const e of this.enemies) {
        if (e.alive) window.BC.render.drawTank(ctx, e, time);
      }

      // player
      if (this.player.alive) {
        // blink during invulnerability
        if (this.player.invuln <= 0 || Math.floor(time / 120) % 2 === 0) {
          window.BC.render.drawTank(ctx, this.player, time);
        }
      }

      // grass overlay (hide tanks under grass); a player tank in forest shows the forest_tank sprite
      window.BC.render.drawGrassOverlay(ctx, this.grid, this.player.alive ? [this.player] : []);

      // particles
      window.BC.render.drawParticles(ctx, this.particles);

      // explosions (flame sprite)
      for (const ex of this.explosions) window.BC.render.drawFlame(ctx, ex);

      ctx.restore();
    }
  }

  window.BC.Game = Game;
})();
