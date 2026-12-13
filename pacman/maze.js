// maze.js — parse the map: grid, dots, wall test, tunnel wrap
window.PM = window.PM || {};

PM.Maze = {
  grid: [],          // grid[row][col] = char
  level: 0,          // index into PM.LEVELS
  dots: new Set(),   // "row,col" keys of uneaten dots/pellets
  pellets: new Set(),

  reset(level = 0) {
    this.level = ((level % PM.LEVELS.length) + PM.LEVELS.length) % PM.LEVELS.length;
    this.grid = PM.LEVELS[this.level].map(r => r.split(''));
    this.dots.clear(); this.pellets.clear();
    for (let r = 0; r < PM.ROWS; r++)
      for (let c = 0; c < PM.COLS; c++) {
        const ch = this.grid[r][c];
        if (ch === '.') this.dots.add(r + ',' + c);
        if (ch === 'o') this.pellets.add(r + ',' + c);
      }
  },

  at(c, r) {
    if (c < 0 || c >= PM.COLS) return 'T';       // tunnel sides
    if (r < 0 || r >= PM.ROWS) return '#';
    return this.grid[r][c];
  },

  wall(c, r) { return this.at(c, r) === '#'; },
  door(c, r) { return this.at(c, r) === '-'; },

  // passable for pac-man: not wall, not door
  open(c, r) { const t = this.at(c, r); return t !== '#' && t !== '-'; },
  // ghosts: door is passable too
  ghostOpen(c, r) { return this.at(c, r) !== '#'; },

  eat(c, r) {
    const k = r + ',' + c;
    if (this.dots.delete(k)) return 'dot';
    if (this.pellets.delete(k)) return 'pellet';
    return null;
  },

  remaining() { return this.dots.size + this.pellets.size; },

  // tunnel wrap: returns col or null if wrapped
  wrapCol(c) {
    if (c < 0) return PM.COLS - 1;
    if (c >= PM.COLS) return 0;
    return null;
  }
};