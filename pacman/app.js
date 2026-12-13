/* app.js — phone version: Game Boy pad wiring, title/pause overlays,
   dpr-aware canvas fit, LED, sound toggle, offline save.
   Game rules live in game.js/ghosts.js (unchanged from Omega's Pac-Man). */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  var canvas = $("game"), screenEl = $("screen");
  var overlay = $("overlay"), oTitle = $("oTitle"), oText = $("oText"), oHint = $("oHint"), oBadge = $("oBadge");
  var flash = $("levelFlash"), led = $("led");

  PM.Render.init(canvas);
  var game = PM.Game;
  window.app = game; // tests reach state via window.app

  var appMode = "title"; // title | play | pause
  var soundOn = true;
  try { soundOn = localStorage.getItem("pacman-sound") !== "off"; } catch (e) { /* private mode */ }
  PM.Sfx.muted = !soundOn;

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

  /* ---------- layout: biggest 448:576 screen that leaves room for the controls ---------- */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var controlsMin = Math.max(230, Math.min(300, h * 0.34));
    var availH = h - controlsMin - 90;
    var width = Math.max(200, Math.floor(Math.min(w - 56, availH * PM.W / (PM.H + PM.HUD))));
    var height = Math.round(width * (PM.H + PM.HUD) / PM.W);
    screenEl.style.width = width + "px";
    screenEl.style.height = height + "px";
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var ctx = canvas.getContext("2d");
    var k = canvas.width / PM.W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });

  /* ---------- game flow ---------- */
  function beginGame() {
    appMode = "play";
    game.reset();
    hideOverlay();
  }
  function startOrRestart() {
    if (appMode === "title") { beginGame(); return; }
    if (appMode === "pause") { resume(); return; }
    if (game.mode === "over") game.reset();
    else if (game.mode === "ready") game.modeT = 0; // skip READY
  }
  function pause() {
    if (appMode !== "play" || game.mode === "over") return;
    appMode = "pause";
    showOverlay("PAUSED", "", "Press B or START to resume");
  }
  function resume() {
    if (appMode !== "pause") return;
    appMode = "play";
    hideOverlay();
  }

  /* ---------- controls ---------- */
  Pad.on("any", function () { PM.Sfx.ensure(); });
  Pad.on("dir", function (d) { if (appMode === "play") game.pac.next = d; });
  Pad.on("down:a", startOrRestart);
  Pad.on("down:start", function () {
    if (appMode === "play" && game.mode !== "over") pause();
    else startOrRestart();
  });
  Pad.on("down:b", function () {
    if (appMode === "pause") resume();
    else if (appMode === "play") pause();
  });
  Pad.on("down:select", function () {
    soundOn = !soundOn;
    PM.Sfx.muted = !soundOn;
    try { localStorage.setItem("pacman-sound", soundOn ? "on" : "off"); } catch (e) { /* ok */ }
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
  game.reset(); // maze + READY! drawn behind the title
  fit();
  showOverlay("PAC-MAN", "D-pad move · A/START start<br>B pause · SELECT sound", "Press START");

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (appMode === "play") game.update(dt);
    PM.Render.draw(game);
    led.classList.toggle("on", appMode === "play" && game.mode === "play");
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();