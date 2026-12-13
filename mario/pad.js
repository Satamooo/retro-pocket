/* pad.js — Game Boy style on-screen controls (D-pad, A, B, START, SELECT)
   plus keyboard. Reusable by any Retro Pocket game.
   Pad.on("dir", fn(dir))          dir = "up" | "down" | "left" | "right"
   Pad.on("down:a", fn) / Pad.on("up:a", fn)   same for b, start, select
   Pad.on("any", fn)               first touch / key of any kind (unlocks audio) */
window.Pad = (function () {
  "use strict";

  var handlers = {};
  function on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); }
  function emit(name, arg) { (handlers[name] || []).forEach(function (fn) { try { fn(arg); } catch (e) { if (window.console) console.error("Pad handler error [" + name + "]:", e); } }); }

  // Tiny tap feedback: vibrate on Android; on iPhone (iOS 18+) tapping a
  // switch-style checkbox label gives a light haptic tick.
  var tick = (function () {
    var label = document.createElement("label");
    var input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    label.appendChild(input);
    label.style.cssText = "position:fixed;left:-200px;top:0;opacity:0;pointer-events:none";
    document.body.appendChild(label);
    return function () {
      try { if (navigator.vibrate) navigator.vibrate(8); else label.click(); } catch (e) { /* no haptics */ }
    };
  })();

  function initDpad(el) {
    var active = null, cur = null;
    function dirFrom(e) {
      var r = el.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2);
      var y = e.clientY - (r.top + r.height / 2);
      if (Math.sqrt(x * x + y * y) < r.width * 0.1) return cur; // dead zone keeps last direction
      return Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "down" : "up");
    }
    function set(d) {
      if (d === cur) return;
      if (cur) el.classList.remove("p-" + cur);
      cur = d;
      if (d) { el.classList.add("p-" + d); tick(); }
      emit("dir", d);
    }
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      active = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      emit("any");
      set(dirFrom(e));
    });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerId === active) set(dirFrom(e)); // slide the thumb to turn
    });
    function end(e) { if (e.pointerId === active) { active = null; set(null); } }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
  }

  function initButton(b) {
    var name = b.getAttribute("data-btn"), held = false;
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      held = true;
      b.classList.add("pressed");
      tick();
      emit("any");
      emit("down:" + name);
    });
    function up() {
      if (!held) return;
      held = false;
      b.classList.remove("pressed");
      emit("up:" + name);
    }
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
  }

  var KEYS = {
    ArrowUp: "dir:up", w: "dir:up", W: "dir:up",
    ArrowDown: "dir:down", s: "dir:down", S: "dir:down",
    ArrowLeft: "dir:left", a: "dir:left", A: "dir:left",
    ArrowRight: "dir:right", d: "dir:right", D: "dir:right",
    z: "a", Z: "a", k: "a", K: "a", " ": "a",
    x: "b", X: "b", j: "b", J: "b",
    Enter: "start", Shift: "select"
  };
  document.addEventListener("keydown", function (e) {
    var m = KEYS[e.key];
    if (!m) return;
    e.preventDefault();
    if (e.repeat) return;
    emit("any");
    if (m.indexOf("dir:") === 0) emit("dir", m.slice(4));
    else emit("down:" + m);
  });
  document.addEventListener("keyup", function (e) {
    var m = KEYS[e.key];
    if (!m) return;
    if (m.indexOf("dir:") === 0) emit("dir", null);
    else emit("up:" + m);
  });

  // Stop the page from scrolling, zooming or showing the text magnifier.
  document.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("dblclick", function (e) { e.preventDefault(); });
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  var dpad = document.getElementById("dpad");
  if (dpad) initDpad(dpad);
  Array.prototype.forEach.call(document.querySelectorAll("[data-btn]"), initButton);

  return { on: on };
})();
