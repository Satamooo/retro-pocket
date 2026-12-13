/* Shared constants and level definitions for the Snake game. */
window.Snake = window.Snake || {};

(function () {
  "use strict";

  var Snake = window.Snake;

  Snake.GRID = 24;            // cells per side
  Snake.CELL = 20;            // px per cell (canvas is GRID * CELL = 480)
  Snake.FOODS_PER_LEVEL = 5;  // foods eaten to advance one level
  Snake.MAX_OBSTACLES = 14;
  Snake.BASE_TICK_MS = 130;   // level 1 tick
  Snake.MIN_TICK_MS = 60;     // fastest tick
  Snake.TICK_STEP_MS = 12;    // faster each level
  Snake.SCORE_PER_FOOD = 10;  // base points per food, multiplied by level
  Snake.HIGH_SCORE_KEY = "snake-high-score";

  // Level 1: 2 obstacles (one pair); each level adds one more pair (capped at MAX_OBSTACLES).
  Snake.levelConfig = function (level) {
    var tickMs = Math.max(Snake.MIN_TICK_MS, Snake.BASE_TICK_MS - (level - 1) * Snake.TICK_STEP_MS);
    var obstacles = Math.min(Snake.MAX_OBSTACLES, 2 + (level - 1) * 2);
    var multiplier = level;
    return { level: level, tickMs: tickMs, obstacles: obstacles, multiplier: multiplier };
  };

  Snake.key = function (x, y) { return x + "," + y; };
})();
