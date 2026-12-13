/* Canvas drawing for the Snake game. Reads state from window.Snake.state. */
window.Snake = window.Snake || {};

(function () {
  "use strict";

  var Snake = window.Snake;
  var canvas = null;
  var ctx = null;

  var SIZE = 0; // logical board size in px (GRID * CELL)

  Snake.initCanvas = function (c) {
    canvas = c;
    ctx = canvas.getContext("2d");
    SIZE = Snake.GRID * Snake.CELL;
  };

  // Match the canvas to its on-screen size so it stays sharp on phone screens.
  Snake.resizeCanvas = function (cssPx) {
    var dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.height = Math.round(cssPx * dpr);
    var k = canvas.width / SIZE;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  };

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  Snake.draw = function () {
    if (!canvas || !Snake.state) return;
    var state = Snake.state;
    var GRID = Snake.GRID;
    var CELL = Snake.CELL;

    ctx.clearRect(0, 0, SIZE, SIZE);

    // Board background
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    for (var i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL + 0.5, 0);
      ctx.lineTo(i * CELL + 0.5, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL + 0.5);
      ctx.lineTo(SIZE, i * CELL + 0.5);
      ctx.stroke();
    }

    // Obstacles (rocks)
    for (var j = 0; j < state.obstacles.length; j++) {
      var o = state.obstacles[j];
      var ox = o.x * CELL;
      var oy = o.y * CELL;
      ctx.fillStyle = "#78716c";
      roundRect(ox + 2, oy + 2, CELL - 4, CELL - 4, 4);
      ctx.fill();
      ctx.fillStyle = "#a8a29e";
      roundRect(ox + 5, oy + 5, CELL - 10, CELL - 10, 3);
      ctx.fill();
      ctx.fillStyle = "#57534e";
      ctx.fillRect(ox + 6, oy + CELL - 7, CELL - 12, 3);
    }

    // Food
    if (state.food) {
      var fx = state.food.x * CELL + CELL / 2;
      var fy = state.food.y * CELL + CELL / 2;
      ctx.save();
      ctx.shadowColor = "#f87171";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#f87171";
      ctx.beginPath();
      ctx.arc(fx, fy, CELL / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Little leaf
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.ellipse(fx + 3, fy - CELL / 2 + 3, 4, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snake
    for (var k = state.snake.length - 1; k >= 0; k--) {
      var seg = state.snake[k];
      var sx = seg.x * CELL;
      var sy = seg.y * CELL;
      if (k === 0) {
        // Head
        ctx.fillStyle = "#86efac";
        roundRect(sx + 1, sy + 1, CELL - 2, CELL - 2, 5);
        ctx.fill();
        // Eyes
        var d = state.direction;
        var cx = sx + CELL / 2;
        var cy = sy + CELL / 2;
        var ex = d.x * 3;
        var ey = d.y * 3;
        var px = d.y * 4;   // perpendicular
        var py = d.x * 4;
        ctx.fillStyle = "#14532d";
        ctx.beginPath();
        ctx.arc(cx + ex - px, cy + ey - py, 2.2, 0, Math.PI * 2);
        ctx.arc(cx + ex + px, cy + ey + py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var t = 1 - k / (state.snake.length + 1);
        var shade = Math.round(74 + 40 * t);
        ctx.fillStyle = "rgb(74, 222, " + shade + ")";
        roundRect(sx + 2, sy + 2, CELL - 4, CELL - 4, 4);
        ctx.fill();
      }
    }

    // Paused veil
    if (state.paused && !state.gameOver) {
      ctx.fillStyle = "rgba(8, 8, 16, 0.55)";
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 34px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PAUSED", SIZE / 2, SIZE / 2);
    }
  };
})();
