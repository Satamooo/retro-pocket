/* ui.js — phone version: Game Boy controls, game loop, HUD, overlays, sound,
   offline install. Game rules live in engine.js (unchanged from Omega's Snake). */
(function () {
  "use strict";

  var S = window.Snake;
  function $(id) { return document.getElementById(id); }

  var canvas = $("game"), screenEl = $("screen");
  var overlay = $("overlay"), oTitle = $("oTitle"), oText = $("oText"), oHint = $("oHint"), oBadge = $("oBadge");
  var flash = $("levelFlash"), led = $("led");
  var hud = { score: $("score"), high: $("high"), level: $("level"), next: $("next") };

  S.initCanvas(canvas);

  var mode = "title";       // title | play | pause | over
  var timer = null;
  var turbo = false;        // A held = double speed
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var soundOn = store("snake-sound") !== "off";

  /* ---------- sound (tiny WebAudio beeps) ---------- */
  var actx = null;
  function unlockAudio() {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
    } catch (e) { actx = null; }
  }
  function beep(freq, dur, delay, type) {
    if (!soundOn || !actx) return;
    var t = actx.currentTime + (delay || 0);
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  var sfx = {
    eat: function () { beep(660, 0.07); beep(990, 0.06, 0.05); },
    level: function () { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, 0.1, i * 0.09); }); },
    over: function () { [392, 330, 262, 196].forEach(function (f, i) { beep(f, 0.16, i * 0.13, "triangle"); }); },
    click: function () { beep(880, 0.03); }
  };

  /* ---------- layout: biggest square screen that leaves room for the controls ---------- */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var controlsMin = Math.max(230, Math.min(300, h * 0.34));
    var size = Math.floor(Math.min(w - 56, h - controlsMin - 110));
    size = Math.max(200, size);
    screenEl.style.width = screenEl.style.height = size + "px";
    S.resizeCanvas(size);
    if (S.state) S.draw();
  }
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });

  /* ---------- loop ---------- */
  function interval() { return turbo ? Math.max(45, Math.round(S.state.tickMs / 2)) : S.state.tickMs; }
  function startTimer() { stopTimer(); timer = setInterval(onTick, interval()); }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  function onTick() {
    var ev = S.tick();
    if (ev) {
      if (ev.type === "food") sfx.eat();
      else if (ev.type === "levelup") { sfx.level(); showFlash("LEVEL " + ev.level); startTimer(); }
      else if (ev.type === "gameover") { stopTimer(); sfx.over(); showOver(ev); }
    }
    updateHUD();
    S.draw();
  }

  /* ---------- screens ---------- */
  function showOverlay(title, text, hint) {
    oTitle.textContent = title;
    oText.innerHTML = text || "";
    oHint.textContent = hint || "";
    overlay.classList.remove("hidden");
  }
  function hideOverlay() { overlay.classList.add("hidden"); }

  function showFlash(text) {
    flash.textContent = text;
    flash.classList.remove("hidden");
    flash.style.animation = "none"; void flash.offsetWidth; flash.style.animation = "";
    setTimeout(function () { flash.classList.add("hidden"); }, 1450);
  }

  var REASONS = { wall: "You hit the wall", obstacle: "You hit a rock", self: "You bit yourself", win: "Board cleared!" };
  function showOver(ev) {
    mode = "over";
    led.classList.remove("on");
    showOverlay(ev.reason === "win" ? "YOU WIN!" : "GAME OVER",
      (REASONS[ev.reason] || "") + "<br>Score <b>" + ev.score + "</b> · Level " + ev.level,
      "Press A to play again");
  }

  function updateHUD() {
    var st = S.state;
    hud.score.textContent = st.score;
    hud.high.textContent = st.highScore;
    hud.level.textContent = st.level;
    hud.next.textContent = S.FOODS_PER_LEVEL - st.foodsInLevel;
  }

  function newGame() {
    S.reset();
    turbo = false;
    mode = "play";
    led.classList.add("on");
    hideOverlay();
    updateHUD();
    S.draw();
    startTimer();
  }

  function pause() {
    if (mode !== "play") return;
    S.togglePause(); stopTimer(); mode = "pause"; S.draw();
  }
  function resume() {
    if (mode !== "pause") return;
    S.togglePause(); mode = "play"; S.draw(); startTimer();
  }

  /* ---------- controls ---------- */
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  Pad.on("any", unlockAudio);
  Pad.on("dir", function (d) { if (mode === "play") S.setDirection(DIRS[d][0], DIRS[d][1]); });
  Pad.on("down:a", function () {
    if (mode === "title" || mode === "over") newGame();
    else if (mode === "pause") resume();
    else if (mode === "play") { turbo = true; startTimer(); }
  });
  Pad.on("up:a", function () { if (turbo) { turbo = false; if (mode === "play") startTimer(); } });
  Pad.on("down:b", function () { if (mode === "play") pause(); else if (mode === "pause") resume(); });
  Pad.on("down:start", function () {
    if (mode === "title" || mode === "over") newGame();
    else if (mode === "play") pause();
    else if (mode === "pause") resume();
  });
  Pad.on("down:select", function () {
    soundOn = !soundOn;
    store("snake-sound", soundOn ? "on" : "off");
    sfx.click();
    showFlash(soundOn ? "SOUND ON" : "SOUND OFF");
  });

  // Leaving the app pauses the game.
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

  /* ---------- offline: save the game on the phone ---------- */
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  function badge(text, ok) { oBadge.textContent = text; oBadge.classList.toggle("ok", !!ok); }

  if ("serviceWorker" in navigator) {
    badge("Saving for offline…");
    navigator.serviceWorker.register("sw.js").then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      badge(standalone ? "✓ Saved — plays offline" : "✓ Saved · Share → Add to Home Screen", true);
    }).catch(function () { badge("Offline save not available here"); });
  } else {
    badge("Offline save not available here");
  }

  /* ---------- start ---------- */
  S.reset();
  fit();
  updateHUD();
  showOverlay("SNAKE", "D-pad steer · hold A turbo<br>B pause · SELECT sound", "Press START");
})();
