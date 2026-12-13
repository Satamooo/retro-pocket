/* b-test.js — checks the B button reaches the emulator and, with the fire
   flower poked into RAM, that a fireball sprite appears on screen. */
(function () {
  var R = window.bTest = { done: false };
  function pe(el, type) {
    var r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }));
  }
  function orangeCount() {
    var d = document.getElementById("game").getContext("2d").getImageData(0, 0, 256, 240).data, n = 0;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i] > 240 && d[i + 1] > 140 && d[i + 1] < 200 && d[i + 2] < 90) n++;
    }
    return n;
  }
  var sBtn = document.querySelector('[data-btn="start"]'), bBtn = document.querySelector('[data-btn="b"]');
  setTimeout(function () { pe(sBtn, "pointerdown"); pe(sBtn, "pointerup"); }, 300);
  setTimeout(function () {
    try { window.app.nes.cpu.mem[0x75f] = 2; } catch (e) { R.poke = String(e); }
    pe(bBtn, "pointerdown");
    setTimeout(function () {
      try { R.btnState = window.app.nes.controllers[1].state[1]; } catch (e) { R.btnState = String(e); }
      R.orange = orangeCount();
      pe(bBtn, "pointerup");
      setTimeout(function () { R.orange2 = orangeCount(); R.done = true; }, 250);
    }, 250);
  }, 3500);
  return "b-test started";
})()