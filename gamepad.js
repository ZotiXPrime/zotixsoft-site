/* ZotixSoft site-wide gamepad controls.
   D-pad / left stick: move between links and buttons.  A: select.  B: close or go back.
   Right stick: scroll.  LB / RB: previous / next section.  Start: home.
   Pages can listen for the "zpad" event (detail.button: "x", "y", "lt", "rt", "select", and cancelable "b", "lb", "rb", "start") for extras. */
(function () {
  "use strict";
  if (window.ZPad || !navigator.getGamepads) return;
  var ZPad = window.ZPad = { active: false };
  var prev = {}, hold = { dir: null, t: 0, n: 0 }, running = false, tip = null;
  var SEL = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

  var css = document.createElement("style");
  css.textContent = "html.zpad-on :focus{outline:3px solid #34d399!important;outline-offset:3px!important;box-shadow:0 0 0 6px #34d39933!important}" +
    ".zpad-tip{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99999;background:#0b0920f2;color:#e8e6f5;border:1px solid #34d399;border-radius:10px;padding:8px 14px;font:14px/1.4 system-ui,sans-serif;pointer-events:none;max-width:92vw;text-align:center}";
  document.head.appendChild(css);

  function visible(el) {
    if (!el.getClientRects().length) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.pointerEvents !== "none";
  }
  function scope() {
    // An open dialog traps navigation inside it.
    var m = document.querySelectorAll('[aria-modal="true"],dialog[open]');
    for (var i = m.length - 1; i >= 0; i--) if (visible(m[i])) return m[i];
    return document;
  }
  function items() {
    return [].filter.call(scope().querySelectorAll(SEL), visible);
  }
  function focusEl(el) {
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
  }
  function move(dx, dy) {
    var list = items(); if (!list.length) return;
    var cur = document.activeElement, sc = scope();
    if (!cur || cur === document.body || list.indexOf(cur) < 0 || (sc !== document && !sc.contains(cur))) {
      // Nothing focused yet: start at the first item on screen.
      for (var i = 0; i < list.length; i++) { var r0 = list[i].getBoundingClientRect(); if (r0.bottom > 0 && r0.top < innerHeight) return focusEl(list[i]); }
      return focusEl(list[0]);
    }
    var c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2, best = null, bs = Infinity;
    list.forEach(function (el) {
      if (el === cur) return;
      var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var main = dx ? (x - cx) * dx : (y - cy) * dy, cross = dx ? Math.abs(y - cy) : Math.abs(x - cx);
      if (main < 6) return;
      // Prefer things that overlap on the cross axis (same row or column).
      var overlap = dx ? (r.bottom > c.top && r.top < c.bottom) : (r.right > c.left && r.left < c.right);
      var score = main + cross * (overlap ? 0.6 : 3);
      if (score < bs) { bs = score; best = el; }
    });
    if (best) focusEl(best);
    else window.scrollBy({ top: dy * innerHeight * 0.6, left: dx * 200, behavior: "smooth" });
  }
  function fire(name) {
    return document.dispatchEvent(new CustomEvent("zpad", { detail: { button: name }, cancelable: true }));
  }
  function key(k) {
    var t = document.activeElement || document.body;
    t.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  }
  function section(dir) {
    var hs = [].filter.call(document.querySelectorAll("main h2, section h2, h2"), visible), y = window.scrollY, target = null;
    if (dir > 0) { for (var i = 0; i < hs.length; i++) if (hs[i].getBoundingClientRect().top > 120) { target = hs[i]; break; } }
    else { for (var j = hs.length - 1; j >= 0; j--) if (hs[j].getBoundingClientRect().top < -20) { target = hs[j]; break; } }
    if (target) window.scrollTo({ top: y + target.getBoundingClientRect().top - 90, behavior: "smooth" });
    else window.scrollTo({ top: dir > 0 ? document.documentElement.scrollHeight : 0, behavior: "smooth" });
  }
  function press(name) {
    if (!ZPad.active) wake();
    switch (name) {
      case "a": {
        var el = document.activeElement;
        if (el && el !== document.body && visible(el)) el.click(); else move(0, 1);
        break;
      }
      case "b": {
        if (!fire("b")) break;                       // a page handled it
        var sc = scope();
        if (sc !== document || document.fullscreenElement || (window.ZT && ZT.open)) { if (window.ZT && ZT.open && ZT.close) ZT.close(); else key("Escape"); }
        else if (history.length > 1) history.back();
        break;
      }
      case "lb": if (fire("lb")) section(-1); break;
      case "rb": if (fire("rb")) section(1); break;
      case "start": if (fire("start")) location.href = "/"; break;
      default: fire(name);
    }
  }
  function wake() {
    ZPad.active = true; document.documentElement.classList.add("zpad-on");
    if (tip) return;
    tip = document.createElement("div"); tip.className = "zpad-tip";
    tip.textContent = "Gamepad on: D-pad moves, A selects, B goes back, right stick scrolls, LB/RB jump sections";
    document.body.appendChild(tip); setTimeout(function () { tip.remove(); }, 5000);
  }
  var NAMES = { 0: "a", 1: "b", 2: "x", 3: "y", 4: "lb", 5: "rb", 6: "lt", 7: "rt", 8: "select", 9: "start" };
  function loop(t) {
    var pads = navigator.getGamepads(), p = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    if (!p) { running = false; return; }
    requestAnimationFrame(loop);
    if (document.hidden) return;
    var b = function (n) { var x = p.buttons[n]; return !!x && (x.pressed || x.value > 0.5); };
    for (var n in NAMES) { var d = b(+n); if (d && !prev[n]) press(NAMES[n]); prev[n] = d; }
    var ax = p.axes, dir = null;
    if (b(12) || ax[1] < -0.6) dir = "u"; else if (b(13) || ax[1] > 0.6) dir = "d";
    else if (b(14) || ax[0] < -0.6) dir = "l"; else if (b(15) || ax[0] > 0.6) dir = "r";
    if (dir !== hold.dir) { hold.dir = dir; hold.t = t; hold.n = 0; if (dir) step(dir); }
    else if (dir && t - hold.t > (hold.n ? 130 : 380)) { hold.t = t; hold.n++; step(dir); }
    var sy = ax[3] || 0, sx = ax[2] || 0;
    if (Math.abs(sy) > 0.2 || Math.abs(sx) > 0.2) { if (!ZPad.active) wake(); window.scrollBy(Math.abs(sx) > 0.2 ? sx * 18 : 0, Math.abs(sy) > 0.2 ? sy * 22 : 0); }
  }
  function step(dir) {
    if (!ZPad.active) wake();
    if (!fire("dir-" + dir)) return;
    move(dir === "l" ? -1 : dir === "r" ? 1 : 0, dir === "u" ? -1 : dir === "d" ? 1 : 0);
  }
  function startLoop() { if (!running) { running = true; requestAnimationFrame(loop); } }
  window.addEventListener("gamepadconnected", startLoop);
  // Some browsers only report a pad that was already plugged in after a button press.
  var probe = setInterval(function () {
    var pads = navigator.getGamepads();
    for (var i = 0; i < pads.length; i++) if (pads[i]) { startLoop(); clearInterval(probe); return; }
  }, 1500);
  // Mouse or touch use hides the gamepad focus ring until the pad is used again.
  window.addEventListener("pointerdown", function () { ZPad.active = false; document.documentElement.classList.remove("zpad-on"); }, true);
})();
