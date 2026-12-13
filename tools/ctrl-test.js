/* ctrl-test.js — taps the ON-SCREEN controls (START, A, dpad, B, SELECT)
   with synthetic pointer events and checks the game reacts to each one.
   Run: look.mjs mario/index.html --eval "$(cat tools/ctrl-test.js)" ... */
(function () {
  var R = window.ctrlTest = { steps: [], done: false, m: [] };
  function log(n, ok) { R.steps.push(n + ":" + (ok ? "OK" : "FAIL")); }
  function pe(el, type, x, y) {
    el.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  }
  function tap(el) {
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    pe(el, "pointerdown", x, y); pe(el, "pointerup", x, y);
  }
  function hold(el, ms) {
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    pe(el, "pointerdown", x, y);
    setTimeout(function () { pe(el, "pointerup", x, y); }, ms);
  }
  function mario() {
    var d = document.getElementById("game").getContext("2d").getImageData(0, 0, 256, 240).data;
    var lx = -1, ty = -1;
    for (var y = 100; y < 232; y++) for (var x = 0; x < 256; x++) {
      var i = (y * 256 + x) * 4;
      if (d[i] > 180 && d[i + 1] < 110 && d[i + 2] < 110) { if (lx < 0 || x < lx) lx = x; if (ty < 0 || y < ty) ty = y; }
    }
    return { x: lx, y: ty };
  }
  function menuBrown() { // the ROM's 1P/2P menu has a brown logo box mid-screen
    var d = document.getElementById("game").getContext("2d").getImageData(128, 60, 1, 1).data;
    return d[0] > 140 && d[1] > 60 && d[1] < 170 && d[2] < 100;
  }
  function waitMario(cb, tries) {
    var m = mario();
    if (m.x > 0 || (tries || 0) > 30) { cb(m); return; }
    setTimeout(function () { waitMario(cb, (tries || 0) + 1); }, 200);
  }
  var dpad = document.getElementById("dpad");
  var dr = dpad.getBoundingClientRect(), cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
  var aBtn = document.querySelector('[data-btn="a"]'), bBtn = document.querySelector('[data-btn="b"]');
  var sBtn = document.querySelector('[data-btn="start"]'), selBtn = document.querySelector('[data-btn="select"]');
  var ov = document.getElementById("overlay");

  setTimeout(function () {
    tap(sBtn);
    setTimeout(function () {
      log("START starts the game (overlay off)", ov.classList.contains("hidden"));
      setTimeout(function () {
        log("one START tap reaches gameplay (menu gone)", !menuBrown());
        setTimeout(function () {
          waitMario(function (m0) {
            R.m.push(m0);
            pe(dpad, "pointerdown", cx + 40, cy);
            setTimeout(function () {
              var m1 = mario(); R.m.push(m1);
              log("dpad RIGHT moves Mario", m1.x > m0.x + 15);
              pe(dpad, "pointerup", cx + 40, cy);
              setTimeout(function () {
                var m2 = mario(); R.m.push(m2);
                pe(aBtn, "pointerdown", cx, cy);
                setTimeout(function () {
                  var m3 = mario(); R.m.push(m3);
                  log("A jumps", m3.y < m2.y - 6);
                  pe(aBtn, "pointerup", cx, cy);
                  setTimeout(function () {
                    pe(bBtn, "pointerdown", cx, cy);
                    log("B shows pressed", bBtn.classList.contains("pressed"));
                    pe(bBtn, "pointerup", cx, cy);
                    setTimeout(function () {
                      hold(bBtn, 150); // B again = resume from pause
                      setTimeout(function () {
                        log("B resumes (overlay off)", ov.classList.contains("hidden"));
                        pe(selBtn, "pointerdown", cx, cy);
                        log("SELECT shows pressed", selBtn.classList.contains("pressed"));
                        pe(selBtn, "pointerup", cx, cy);
                        pe(dpad, "pointerdown", cx - 40, cy);
                        setTimeout(function () {
                          var m4 = mario(); R.m.push(m4);
                          log("dpad LEFT moves Mario back", m4.x < m1.x - 5);
                          pe(dpad, "pointerup", cx - 40, cy);
                          R.done = true;
                        }, 700);
                      }, 300);
                    }, 200);
                  }, 300);
                }, 350);
              }, 300);
            }, 1200);
          });
        }, 200);
      }, 3000);
    }, 300);
  }, 300);
  return "ctrl-test started";
})()