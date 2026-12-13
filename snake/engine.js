/* Game logic for the Snake game. Owns all state; ui.js drives the timer. */
window.Snake = window.Snake || {};

(function () {
  "use strict";

  var Snake = window.Snake;

  Snake.state = null;

  function loadHighScore() {
    try {
      var v = parseInt(localStorage.getItem(Snake.HIGH_SCORE_KEY), 10);
      return isNaN(v) ? 0 : v;
    } catch (e) {
      return 0;
    }
  }

  function saveHighScore(v) {
    try { localStorage.setItem(Snake.HIGH_SCORE_KEY, String(v)); } catch (e) { /* ignore */ }
  }

  function nearSnake(x, y, margin) {
    var snake = Snake.state.snake;
    for (var i = 0; i < snake.length; i++) {
      if (Math.abs(snake[i].x - x) <= margin && Math.abs(snake[i].y - y) <= margin) return true;
    }
    return false;
  }

  function onFood(x, y) {
    var f = Snake.state.food;
    return f && f.x === x && f.y === y;
  }

  function hasObstacle(x, y) {
    var obs = Snake.state.obstacles;
    for (var i = 0; i < obs.length; i++) {
      if (obs[i].x === x && obs[i].y === y) return true;
    }
    return false;
  }

  function emptyCells() {
    var occupied = {};
    var snake = Snake.state.snake;
    for (var i = 0; i < snake.length; i++) occupied[Snake.key(snake[i].x, snake[i].y)] = true;
    var obs = Snake.state.obstacles;
    for (var j = 0; j < obs.length; j++) occupied[Snake.key(obs[j].x, obs[j].y)] = true;
    var empty = [];
    for (var x = 0; x < Snake.GRID; x++) {
      for (var y = 0; y < Snake.GRID; y++) {
        if (!occupied[Snake.key(x, y)]) empty.push({ x: x, y: y });
      }
    }
    return empty;
  }

  function spawnFood() {
    var empty = emptyCells();
    if (empty.length === 0) { Snake.state.food = null; return; }
    Snake.state.food = empty[Math.floor(Math.random() * empty.length)];
  }

  // Adds obstacles (in mirrored pairs across the vertical centre axis) until the
  // total reaches the target. Obstacles never spawn on the snake or the food.
  function generateObstacles(target) {
    var state = Snake.state;
    var attempts = 0;
    while (state.obstacles.length < target && attempts < 800) {
      attempts++;
      var x = 2 + Math.floor(Math.random() * (Snake.GRID - 4)); // keep a 2-cell border margin
      var y = 2 + Math.floor(Math.random() * (Snake.GRID - 4));
      if (nearSnake(x, y, 2)) continue;
      if (onFood(x, y)) continue;
      if (hasObstacle(x, y)) continue;
      state.obstacles.push({ x: x, y: y });
      var mx = Snake.GRID - 1 - x;
      if (state.obstacles.length < target && mx !== x && !nearSnake(mx, y, 2) && !onFood(mx, y) && !hasObstacle(mx, y)) {
        state.obstacles.push({ x: mx, y: y });
      }
    }
  }

  Snake.reset = function () {
    var cfg = Snake.levelConfig(1);
    Snake.state = {
      snake: [{ x: 10, y: 12 }, { x: 9, y: 12 }, { x: 8, y: 12 }],
      direction: { x: 1, y: 0 },
      dirQueue: [],
      food: null,
      obstacles: [],
      score: 0,
      highScore: loadHighScore(),
      level: 1,
      foodsEaten: 0,
      foodsInLevel: 0,
      gameOver: false,
      paused: false,
      tickMs: cfg.tickMs,
      overReason: null
    };
    generateObstacles(cfg.obstacles);
    spawnFood();
  };

  Snake.setDirection = function (dx, dy) {
    var state = Snake.state;
    if (!state || state.gameOver || state.paused) return;
    // Queue up to 3 turns so quick taps on the phone are never lost.
    var q = state.dirQueue;
    var last = q.length ? q[q.length - 1] : state.direction;
    if (dx === -last.x && dy === -last.y) return;
    if (dx === last.x && dy === last.y) return;
    if (q.length < 3) q.push({ x: dx, y: dy });
  };

  Snake.togglePause = function () {
    var state = Snake.state;
    if (!state || state.gameOver) return;
    state.paused = !state.paused;
  };

  // Returns an event object: {type:'food'} | {type:'levelup', level} | {type:'gameover', reason} | null
  Snake.tick = function () {
    var state = Snake.state;
    if (!state || state.gameOver || state.paused) return null;

    if (!state.food) return Snake.endGame("win");

    if (state.dirQueue.length) state.direction = state.dirQueue.shift();
    var head = { x: state.snake[0].x + state.direction.x, y: state.snake[0].y + state.direction.y };

    if (head.x < 0 || head.x >= Snake.GRID || head.y < 0 || head.y >= Snake.GRID) {
      return Snake.endGame("wall");
    }
    if (hasObstacle(head.x, head.y)) return Snake.endGame("obstacle");

    var willGrow = state.food && head.x === state.food.x && head.y === state.food.y;
    var body = willGrow ? state.snake : state.snake.slice(0, state.snake.length - 1);
    for (var i = 0; i < body.length; i++) {
      if (body[i].x === head.x && body[i].y === head.y) return Snake.endGame("self");
    }

    state.snake.unshift(head);

    if (willGrow) {
      state.score += Snake.SCORE_PER_FOOD * state.level;
      state.foodsEaten++;
      state.foodsInLevel++;
      if (state.score > state.highScore) {
        state.highScore = state.score;
        saveHighScore(state.highScore);
      }
      var event = { type: "food" };
      if (state.foodsInLevel >= Snake.FOODS_PER_LEVEL) {
        state.foodsInLevel = 0;
        state.level++;
        var cfg = Snake.levelConfig(state.level);
        state.tickMs = cfg.tickMs;
        generateObstacles(cfg.obstacles);
        event = { type: "levelup", level: state.level };
      }
      spawnFood();
      if (!state.food) return Snake.endGame("win");
      return event;
    }

    state.snake.pop();
    return null;
  };

  Snake.endGame = function (reason) {
    var state = Snake.state;
    state.gameOver = true;
    state.overReason = reason;
    return { type: "gameover", reason: reason, score: state.score, level: state.level };
  };
})();
