// sheet.js — draws sprites from the pre-sliced 32px atlas built by slice_sheet.py.
// Cell positions come from js/atlas_manifest.js (window.BC.atlasManifest); tanks
// carry baked 4-way variants (name_up/right/down/left), so draw() only rotates
// when the source has no baked frame for that dir. If the atlas or manifest is
// missing, has() returns false and sprites.js draws code-made tanks instead.
window.BC = window.BC || {};

(function () {
  const CELL = 32;
  const ATLAS_SRC = 'img/sprites_atlas32.png';
  const DIRS = ['up', 'right', 'down', 'left'];
  const ROT = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

  // old game name -> manifest name; game code keeps its old names.
  // Explosion order: the game's 3 frames (small->large) map onto the new
  // explosion_1..3 sequence in order.
  const ALIAS = {
    p1t1: 'p1_t1', p1t2: 'p1_t2', p1t3: 'p1_t3', p1t4: 'p1_t4',
    e_basic: 'enemy_basic', e_fast: 'enemy_fast', e_power: 'enemy_power',
    e_armor: 'enemy_armor', e_bonus: 'enemy_bonus',
    t_brick: 'brick_full', t_brick_dmg: 'brick_damaged', t_steel: 'steel',
    t_tree: 'forest', t_water1: 'water_1', t_water2: 'water_2', t_ice: 'ice',
    fx_base: 'eagle_intact', fx_base_dead: 'eagle_destroyed',
    fx_shell: 'bullet',
    fx_shield_full: 'shield_1', fx_shield_ring: 'shield_2',
    fx_spawn: 'spawn_1', fx_spawn2: 'spawn_2',
    fx_exp1: 'explosion_1', fx_exp2: 'explosion_1',
    fx_exp3: 'explosion_2', fx_exp4: 'explosion_3',
    pu_star: 'powerup_star', pu_helmet: 'powerup_helmet',
    pu_clock: 'powerup_clock', pu_grenade: 'powerup_grenade',
    pu_shovel: 'powerup_shovel', pu_tank: 'powerup_tank',
    hud_tank: 'hud_enemy_icon', hud_flag: 'hud_stage_flag',
  };

  const atlas = {};
  let ready = false;
  let source = ''; // 'atlas' | 'none', for tests

  function cell(img, x, y, w, h) {
    const c = document.createElement('canvas');
    c.width = CELL;
    c.height = CELL;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, x, y, w, h, 0, 0, CELL, CELL);
    return c;
  }

  // manifest-driven: every sprite in js/atlas_manifest.js becomes a 32px cell
  function loadAtlas() {
    const m = window.BC.atlasManifest;
    if (!m || !m.sprites) { source = "none"; return; }
    const img = new Image();
    img.onload = () => {
      for (const name in m.sprites) {
        const s = m.sprites[name];
        atlas[name] = cell(img, s.x, s.y, s.w, s.h);
      }
      source = 'atlas';
      ready = true;
    };
    img.onerror = function () { source = "none"; };
    img.src = ATLAS_SRC;
  }

  // resolve an old game name to whatever the loaded source actually has
  function resolve(name) {
    const a = ALIAS[name];
    if (a && atlas[a]) return a;
    return atlas[name] ? name : (a || name);
  }

  function has(name) {
    const b = resolve(name);
    return !!atlas[b] || DIRS.some((d) => !!atlas[b + '_' + d]);
  }

  // draws the named sprite centred at (cx, cy); prefers a baked direction
  // variant, rotates only when the source has no baked frame for that dir
  function draw(ctx, name, cx, cy, size, dir) {
    const b = resolve(name);
    const baked = atlas[b + '_' + dir];
    const a = baked || atlas[b];
    if (!a) return false;
    ctx.save();
    ctx.translate(cx, cy);
    if (!baked) ctx.rotate(ROT[dir] || 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(a, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
  }

  // data URL of a sprite cell for DOM uses (HUD icons); cached, '' if unknown
  const urlCache = {};
  function dataUrl(name, size) {
    const b = resolve(name);
    const a = atlas[b] || atlas[b + '_up'];
    if (!a) return '';
    const key = b + '@' + (size || CELL);
    if (urlCache[key]) return urlCache[key];
    let out = a;
    if (size && size !== CELL) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(a, 0, 0, size, size);
      out = c;
    }
    urlCache[key] = '';
    try {
      urlCache[key] = out.toDataURL(); // throws on tainted canvas (file:// in some browsers)
    } catch (e) { /* keep '' — callers fall back to code-drawn icons */ }
    return urlCache[key];
  }

  loadAtlas();

  window.BC.sheet = {
    isReady: () => ready,
    has,
    source: () => source,
    draw,
    dataUrl,
  };
})();