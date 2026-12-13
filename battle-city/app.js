/* app.js — phone version: Game Boy pad wiring, title/pause overlays,
   dpr-aware canvas fit, LED, sound toggle, offline save.
   Game rules live in game.js/render.js/sprites.js (unchanged from games/battle-city).
   The old DOM side panel is replaced by a status strip drawn on the canvas. */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  var canvas = $("game"), screenEl = $("screen");
  var overlay = $("overlay"), oTitle = $("oTitle"), oText = $("oText"), oHint = $("oHint"), oBadge = $("oBadge");
  var flash = $("levelFlash"), led = $("led");

  var W = window.BC.W;   // 624 logical px: the square playfield
  var HUD = 44;          // logical px status strip below it

  var appMode = "title"; // title | game
  var heldDir = null, shootHeld = false;
  var soundOn = true;
  try { soundOn = localStorage.getItem("bc-sound") !== "off"; } catch (e) { /* private mode */ }
  if (!soundOn) window.BC.audio.toggleMute();

  /* ---------- overlays ---------- */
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

  /* game.js calls ui.update()/ui.showOverlay(kind); the shell owns the overlay. */
  var ui = {
    update: function () {},
    showOverlay: function (kind) {
      if (!kind) { hideOverlay(); return; }
      if (kind === "paused") showOverlay("PAUSED", "", "Press B or START to resume");
      else if (kind === "gameover") showOverlay("GAME OVER", "Score: " + game.score, "Press START");
      else if (kind === "win") showOverlay("VICTORY!", "Score: " + game.score, "Press START");
    }
  };

  var game = new window.BC.Game(canvas, ui);
  window.app = game; // tests reach state via window.app

  /* ---------- layout: biggest square screen that leaves room for the controls ---------- */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var controlsMin = Math.max(230, Math.min(300, h * 0.34));
    var availH = h - controlsMin - 90;
    var width = Math.max(200, Math.floor(Math.min(w - 56, availH * W / (W + HUD))));
    var height = Math.round(width * (W + HUD) / W);
    screenEl.style.width = width + "px";
    screenEl.style.height = height + "px";
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var ctx = canvas.getContext("2d");
    var k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });

  /* ---------- status strip (replaces the old DOM side panel) ---------- */
  function tankIcon(ctx, x, y) {
    ctx.fillRect(x, y + 4, 20, 10);   // hull
    ctx.fillRect(x + 4, y, 12, 6);    // turret
    ctx.fillRect(x + 8, y - 6, 4, 8); // barrel
  }
  function drawHud() {
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, W, W, HUD);
    ctx.fillStyle = "#fcfcfc";
    ctx.font = "bold 24px monospace";
    ctx.textBaseline = "middle";
    var y = W + HUD / 2;
    ctx.fillText(("00000" + game.score).slice(-6), 10, y);
    ctx.fillText("LV" + (game.levelIndex + 1), 160, y);
    ctx.fillStyle = "#f8e800";
    for (var i = 0; i < Math.min(game.lives, 5); i++) tankIcon(ctx, 250 + i * 30, y - 4);
    ctx.fillStyle = "#fcfcfc";
    ctx.fillText("E" + (game.enemiesToSpawn + game.enemies.length), 460, y);
  }

  /* ---------- game flow ---------- */
  function beginGame() { appMode = "game"; game.start(); }
  function startOrRestart() {
    if (appMode === "title") { beginGame(); return; }
    if (game.state === "paused") { game.pause(); return; } // resume
    if (game.state === "gameover" || game.state === "win") game.start();
  }

  /* ---------- controls ---------- */
  Pad.on("any", function () { window.BC.audio.ensure(); });
  Pad.on("dir", function (d) { heldDir = d; });
  Pad.on("down:a", function () { shootHeld = true; startOrRestart(); });
  Pad.on("up:a", function () { shootHeld = false; });
  Pad.on("down:start", function () {
    if (game.state === "playing") game.pause();
    else startOrRestart();
  });
  Pad.on("down:b", function () {
    if (game.state === "playing" || game.state === "paused") game.pause();
  });
  Pad.on("down:select", function () {
    soundOn = !soundOn;
    window.BC.audio.toggleMute();
    try { localStorage.setItem("bc-sound", soundOn ? "on" : "off"); } catch (e) { /* ok */ }
    showFlash(soundOn ? "SOUND ON" : "SOUND OFF");
  });

  // Leaving the app pauses the game.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && game.state === "playing") game.pause();
  });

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
  fit();
  showOverlay("BATTLE CITY", "D-pad move · A fire<br>B pause · SELECT sound", "Press START");

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (appMode === "game") {
      game.setInput(heldDir, shootHeld);
      game.update(dt);
    }
    game.render();
    drawHud();
    led.classList.toggle("on", appMode === "game" && game.state === "playing");
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();