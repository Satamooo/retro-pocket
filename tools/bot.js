/* bot.js — plays Super Mario Bros. 1-1 in headless Chrome to prove the game
   is winnable: runs right, jumps goombas / pipes / pits / stairs, reports
   progress in window.bot. Test harness only, not shipped with the game.
   Pixel-only logic: hills and bushes are background (ignored), pipes are
   narrow green runs, goombas and stair blocks are brown above the ground. */
(function () {
  "use strict";
  var B = window.bot = { jumps: 0, deaths: 0, cleared: false, done: false, note: "booting", trace: [], progAt: 0 };
  var ctx = document.getElementById("game").getContext("2d");
  var W = 256, H = 240;

  function key(type, k) {
    document.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));
  }
  function tapKey(k, ms) { key("keydown", k); setTimeout(function () { key("keyup", k); }, ms); }

  function marioLeft(d) { // leftmost red (hat/shirt) pixel; band covers jumps
    for (var y = 100; y < 232; y++) for (var x = 0; x < W; x++) {
      var i = (y * W + x) * 4;
      if (d[i] > 180 && d[i + 1] < 110 && d[i + 2] < 110) return x;
    }
    return -1;
  }
  function isBrown(d, i) { var r = d[i], g = d[i + 1], b = d[i + 2]; return r > 120 && g > 50 && g < 180 && b < 110; }
  function isGreen(d, i) { var r = d[i], g = d[i + 1], b = d[i + 2]; return g > 120 && r < 120 && b < 120; }
  function topGreen(d, x) { for (var y = 160; y < 207; y++) if (isGreen(d, (y * W + x) * 4)) return true; return false; }

  function analyze() {
    var d = ctx.getImageData(0, 0, W, H).data;
    var ground = [], enemy = [], topY = [], x, y;
    for (x = 0; x < W; x++) {
      ground[x] = enemy[x] = false; topY[x] = -1;
      for (y = 208; y < 232; y++) if (isBrown(d, (y * W + x) * 4)) ground[x] = true;
      for (y = 190; y < 207; y++) if (isBrown(d, (y * W + x) * 4)) enemy[x] = true;
      for (y = 160; y < 207; y++) if (isGreen(d, (y * W + x) * 4)) { topY[x] = y; break; }
    }
    // green runs: pipes have a FLAT top (min==max topY), hills/bushes are rounded
    var pipe = [], run = 0, runMin = 0, runMax = 0;
    for (x = 0; x <= W; x++) {
      if (x < W && topY[x] >= 0) {
        if (!run) { runMin = runMax = topY[x]; }
        else { if (topY[x] < runMin) runMin = topY[x]; if (topY[x] > runMax) runMax = topY[x]; }
        run++;
      } else {
        if (run) {
          var flat = (runMax - runMin) <= 2 && runMax <= 196;
          for (var k = x - run; k < x; k++) pipe[k] = flat;
        }
        run = 0;
      }
    }
    return { d: d, ground: ground, enemy: enemy, pipe: pipe };
  }
  function allBlack(d) {
    for (var i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 90) return false;
    return true;
  }

  var t0 = 0, jumpAt = 0, lastMx = -1, stuckAt = 0, blackFrames = 0, deadFrames = 0, lastDeath = 0;

  function frame(now) {
    if (B.done) return;
    requestAnimationFrame(frame);
    if (!window.app) return;
    if (!t0) {
      t0 = now; B.note = "starting";
      tapKey("Enter", 120);
      setTimeout(function () { tapKey("Enter", 120); }, 700);
      setTimeout(function () { key("keydown", "ArrowRight"); B.note = "running"; }, 2600);
      return;
    }
    var a = analyze();
    var mx = marioLeft(a.d);

    if (mx < 0) {
      deadFrames++;
      if (now - t0 > 4000 && deadFrames === 30) {
        B.deaths++; lastDeath = now;
        var s = "";
        for (var x = 0; x < W; x += 2) {
          s += a.pipe[x] ? "p" : a.enemy[x] ? "e" : a.ground[x] ? "g" : topGreen(a.d, x) ? "h" : ".";
        }
        B.trace.push("die@" + Math.round((now - t0) / 1000) + "s mx" + lastMx + " " + s);
      }
      return;
    }
    deadFrames = 0;

    if (now - t0 > 30000 && now - lastDeath > 3000) {
      if (allBlack(a.d)) { blackFrames++; if (blackFrames > 20) { B.cleared = true; B.done = true; B.note = "CLEARED 1-1 in " + Math.round((now - t0) / 1000) + "s, " + B.jumps + " jumps, " + B.deaths + " deaths"; return; } }
      else blackFrames = 0;
    }
    if (now - t0 > 110000) { B.done = true; B.note = "timeout, deaths=" + B.deaths; return; }

    if (mx === lastMx) { if (!stuckAt) stuckAt = now; } else stuckAt = 0;
    lastMx = mx;
    if (!B.progAt || now - B.progAt > 2000) { B.progAt = now; B.trace.push("mx" + mx + "@" + Math.round((now - t0) / 1000)); }

    var x, pit = false, obs = false, roof = false;
    // pits: jump at the last moment so the full jump carries over wide gaps
    for (x = mx + 2; x <= mx + 10; x++) if (x < W && !a.ground[x]) pit = true;
    // pipes: jump when 30-38px ahead so the arc's peak carries over the top
    for (x = mx + 30; x <= mx + 38; x++) {
      if (x >= W) break;
      if (a.pipe[x]) obs = true;
    }
    // goombas: jump late; hop in place if one is beside or behind
    for (x = mx + 4; x <= mx + 22; x++) {
      if (x >= W) break;
      if (a.enemy[x]) obs = true;
    }
    for (x = mx - 8; x <= mx - 1; x++) {
      if (x < 0) continue;
      if (a.enemy[x]) obs = true;
    }
    // low brick row overhead would bump Mario's head mid-jump: hold off
    for (x = mx + 4; x <= mx + 24; x++) {
      if (x >= W) break;
      for (var y = 138; y < 162; y++) if (isBrown(a.d, (y * W + x) * 4)) roof = true;
    }
    var stuck = stuckAt && now - stuckAt > 2500;
    if ((pit || (obs && !roof) || stuck) && now - jumpAt > 350) {
      jumpAt = now; B.jumps++;
      key("keydown", " ");
      setTimeout(function () { key("keyup", " "); }, 420);
    }
  }
  requestAnimationFrame(frame);
})();