/* app.js — runs the real Super Mario Bros. NES ROM through jsnes (NES
   emulator) inside the Retro Pocket shell: Game Boy pad wiring, title/pause
   overlays, audio, LED, offline save. Emulator + ROM are cached by sw.js. */
(function () {
  "use strict";

  // Show any uncaught error on the overlay, so a device that chokes tells us why.
  window.onerror = function (msg, src, line) {
    try {
      var hint = document.getElementById("oHint"), ov = document.getElementById("overlay");
      if (hint) hint.textContent = "\u26a0 " + String(msg).slice(0, 90) + (line ? " (line " + line + ")" : "");
      if (ov) ov.classList.remove("hidden");
    } catch (e) {}
  };

  function $(id) { return document.getElementById(id); }
  var canvas = $("game"), screenEl = $("screen");
  var overlay = $("overlay"), oTitle = $("oTitle"), oText = $("oText"), oHint = $("oHint"), oBadge = $("oBadge");
  var flash = $("levelFlash"), led = $("led");

  var ctx = canvas.getContext("2d");
  var img = ctx.createImageData(256, 240);
  var img32 = new Uint32Array(img.data.buffer); // little-endian: 0xAABBGGRR

  var appMode = "title"; // title | play | pause
  var soundOn = true;
  try { soundOn = localStorage.getItem("mario-sound") !== "off"; } catch (e) { /* private mode */ }

  /* ---------- audio: NES samples -> ScriptProcessor queue ---------- */
  var actx = null, anode = null, aqueue = [], audioBroken = false;
  function ensureAudio() {
    if (audioBroken) return;
    if (actx) {
      // iOS parks the context in "suspended" or "interrupted" (ringer/call);
      // both need a resume inside a user gesture.
      if (actx.state === "suspended" || actx.state === "interrupted") actx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { audioBroken = true; return; }
    try {
      actx = new AC();
      anode = actx.createScriptProcessor(2048, 0, 2);
      anode.onaudioprocess = function (e) {
        var L = e.outputBuffer.getChannelData(0), R = e.outputBuffer.getChannelData(1);
        for (var i = 0; i < L.length; i++) {
          if (soundOn && aqueue.length >= 2) { L[i] = aqueue.shift(); R[i] = aqueue.shift(); }
          else { L[i] = 0; R[i] = 0; }
        }
      };
      anode.connect(actx.destination);
    } catch (e) {
      audioBroken = true; actx = null; anode = null;
      if (window.console) console.warn("audio unavailable — playing silent:", e);
    }
  }

  /* ---------- emulator ---------- */
  var nes = new jsnes.NES({
    onFrame: function (buf) { // Uint32Array 256x240 of 0xRRGGBB
      for (var i = 0; i < buf.length; i++) img32[i] = 0xFF000000 | buf[i];
      ctx.putImageData(img, 0, 0);
    },
    onAudioSample: function (l, r) {
      if (!soundOn) return;
      aqueue.push(l, r);
      if (aqueue.length > 8192) aqueue.splice(0, aqueue.length - 4096);
    },
    sampleRate: 44100
  });

  var bin = atob(window.MARIO_ROM_B64);
  var rom = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) rom[i] = bin.charCodeAt(i);
  nes.loadROM(rom);

  window.app = {
    nes: nes,
    mode: "title",
    frames: 0,
    get sound() { return soundOn; },
    get audio() { return { state: actx ? actx.state : "none", queued: aqueue.length, broken: audioBroken, on: soundOn }; }
  };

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

  /* ---------- layout: biggest 256:240 screen that leaves room for controls ---------- */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var controlsMin = Math.max(230, Math.min(300, h * 0.34));
    var availH = h - controlsMin - 90;
    var width = Math.max(200, Math.floor(Math.min(w - 56, availH * 256 / 240)));
    var height = Math.round(width * 240 / 256);
    screenEl.style.width = width + "px";
    screenEl.style.height = height + "px";
  }
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });

  /* ---------- frame loop: fixed 60.098 Hz NES clock ---------- */
  var STEP = 1000 / 60.098, last = 0, acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (appMode !== "play") { last = now; acc = 0; return; }
    if (!last) last = now;
    acc += now - last; last = now;
    var n = 0;
    while (acc >= STEP && n < 5) { nes.frame(); acc -= STEP; n++; window.app.frames++; }
    if (acc > 200) acc = 0; // was hidden / stalled: don't fast-forward
    led.classList.toggle("on", appMode === "play");
  }

  /* ---------- controls ---------- */
  var C = jsnes.Controller;
  var DIRBTN = { up: C.BUTTON_UP, down: C.BUTTON_DOWN, left: C.BUTTON_LEFT, right: C.BUTTON_RIGHT };
  var curDir = null;
  function setDir(d) {
    if (d === curDir) return;
    if (curDir) nes.buttonUp(1, DIRBTN[curDir]);
    curDir = d;
    if (d && appMode === "play") nes.buttonDown(1, DIRBTN[d]);
  }
  function releaseAll() {
    setDir(null);
    nes.buttonUp(1, C.BUTTON_A);
    nes.buttonUp(1, C.BUTTON_B);
  }
  function tap(btn) { // a real, brief press the ROM will notice
    nes.buttonDown(1, btn);
    setTimeout(function () { nes.buttonUp(1, btn); }, 250);
  }

  // The ROM's title screen shows a "1 PLAYER / 2 PLAYER" menu after START.
  // For a moment after we begin, START/A presses go to the ROM (to pick 1P)
  // instead of pausing — otherwise the game sits in that menu forever.
  var menuUntil = 0;
  function inRomMenu() { return Date.now() < menuUntil; }

  function beginGame() {
    appMode = "play"; window.app.mode = "play";
    hideOverlay();
    tap(C.BUTTON_START);
    menuUntil = Date.now() + 3000;
    // The ROM needs ~0.6 s of frames to boot; the first START press is eaten by
    // the boot. Repeat it so one tap on the phone gets title -> menu -> 1 PLAYER.
    setTimeout(function () { tap(C.BUTTON_START); }, 700);
    setTimeout(function () { tap(C.BUTTON_START); }, 1400);
    setTimeout(function () { tap(C.BUTTON_START); }, 2100);
  }
  function pause() {
    if (appMode !== "play") return;
    appMode = "pause"; window.app.mode = "pause";
    releaseAll();
    showOverlay("PAUSED", "", "Press B or START to resume");
  }
  function resume() {
    if (appMode !== "pause") return;
    appMode = "play"; window.app.mode = "play";
    hideOverlay();
  }

  // The ROM's title/menu screen has a big brown logo box in the middle of the
  // screen; gameplay never puts brown there (sky, clouds, bricks are lower).
  // Any brown sample in that band means the ROM is sitting on its menu.
  var MENU_PTS = [60 * 256 + 128, 142 * 256 + 128, 100 * 256 + 92, 100 * 256 + 215];
  function romOnMenu() {
    for (var i = 0; i < MENU_PTS.length; i++) {
      var v = img32[MENU_PTS[i]];
      var r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
      if (r > 140 && g > 60 && g < 170 && b < 100) return true;
    }
    return false;
  }

  Pad.on("any", ensureAudio);
  // Belt and braces: any tap anywhere (capture phase) unlocks audio on iOS.
  document.addEventListener("pointerdown", ensureAudio, true);
  document.addEventListener("touchstart", ensureAudio, true);
  Pad.on("dir", function (d) { setDir(d); });
  Pad.on("down:a", function () {
    if (appMode !== "play") return;
    if (romOnMenu()) tap(C.BUTTON_A); // confirm the menu instead of jumping
    else nes.buttonDown(1, C.BUTTON_A);
  });
  Pad.on("up:a", function () { nes.buttonUp(1, C.BUTTON_A); });
  Pad.on("down:start", function () {
    if (appMode === "title") { beginGame(); return; }
    if (appMode === "play" && (inRomMenu() || romOnMenu())) { tap(C.BUTTON_START); return; }
    if (appMode === "play") pause();
    else resume();
  });
  // B is the NES fire/run button: fireballs with the flower, sprint on foot.
  // Pausing lives on START so B stays free for shooting.
  Pad.on("down:b", function () {
    if (appMode === "pause") resume();
    else if (appMode === "play") nes.buttonDown(1, C.BUTTON_B);
  });
  Pad.on("up:b", function () { nes.buttonUp(1, C.BUTTON_B); });
  Pad.on("down:select", function () {
    soundOn = !soundOn;
    if (!soundOn) aqueue.length = 0;
    try { localStorage.setItem("mario-sound", soundOn ? "on" : "off"); } catch (e) { /* ok */ }
    showFlash(soundOn ? "SOUND ON" : "SOUND OFF");
  });

  // Tapping the screen also starts / resumes — easier than hunting for START.
  overlay.addEventListener("click", function () {
    ensureAudio(); // a tap on the screen is a user gesture too: unlock sound
    if (appMode === "title") beginGame();
    else if (appMode === "pause") resume();
  });

  // Leaving the app pauses the game.
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

  /* ---------- offline: save the game on the phone ---------- */
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  function badge(text, ok) { oBadge.textContent = text; oBadge.classList.toggle("ok", !!ok); }

  if ("serviceWorker" in navigator) {
    badge("Saving for offline…");
    // ?v= keeps in sync with sw.js VERSION: a changed URL bypasses the phone's
    // HTTP cache, so new builds propagate instead of sticking on the old sw.
    navigator.serviceWorker.register("sw.js?v=mario-v7").then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      badge(standalone ? "✓ Saved — plays offline · v7" : "✓ Saved · Add to Home Screen · v7", true);
    }).catch(function () { badge("Offline save not available here"); });
  } else {
    badge("Offline save not available here");
  }

  /* ---------- start: draw the NES title screen behind the overlay ---------- */
  nes.frame();
  fit();
  showOverlay("SUPER MARIO BROS.", "D-pad move · A jump · B fire<br>START start/pause · SELECT sound", "Press START");
  requestAnimationFrame(loop);
})();