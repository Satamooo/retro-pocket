/* pad-test.js — reusable headless pad test for ANY Retro Pocket game.
   Drive it with look.mjs:
     node ~/projects/dsh-tools/look.mjs <game>/index.html --wait 800 \
       --eval "$(cat tools/pad-test.js)" --sleep 4000 \
       --eval "JSON.stringify(window.padTest)" --no-shot
   Taps every [data-btn] button in window.padTestSeq (default start,a,b,left,right).
   Per-game checks: define window.padTestHooks = { check: function(){...} }
   (e.g. poke emulator RAM, count canvas pixels) before the taps finish. */
(function () {
  var R = window.padTest = { taps: [], done: false };
  function pe(el, type) {
    var r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
      bubbles: true, cancelable: true
    }));
  }
  function tap(btn) {
    var el = document.querySelector('[data-btn="' + btn + '"]');
    if (!el) { R.taps.push(btn + ":missing"); return; }
    pe(el, "pointerdown"); pe(el, "pointerup"); R.taps.push(btn + ":ok");
  }
  var seq = window.padTestSeq || ["start", "a", "b", "left", "right"];
  var i = 0;
  (function next() {
    if (i >= seq.length) {
      if (window.padTestHooks && window.padTestHooks.check) {
        try { R.check = window.padTestHooks.check(); } catch (e) { R.check = String(e); }
      }
      R.done = true;
      return;
    }
    tap(seq[i++]);
    setTimeout(next, 250);
  })();
  return "pad-test started";
})()