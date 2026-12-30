// ZotixSoft site juice: click bursts, button pops, hover blips and old-school web sound fx.
// Usage: <script src="/fx.js" defer></script>. Sound toggle sits bottom-left and is remembered.
(function () {
  if (window.__zfx) return; window.__zfx = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOT = 'a, button, .btn, [role="button"], summary, input[type="submit"], input[type="button"]';
  const COLORS = ['#34d399', '#a7f3d0', '#fde68a', '#f0abfc', '#7dd3fc'];

  const st = document.createElement('style');
  st.textContent = `
  nav a, .btn, button { transition: transform .14s cubic-bezier(.3,1.6,.5,1), color .14s, background .14s, text-shadow .14s; }
  nav a { display: inline-block; }
  nav a:hover { transform: translateY(-2px) scale(1.08); text-shadow: 0 0 10px rgba(52,211,153,.7); }
  .btn:hover { transform: translateY(-2px) scale(1.05) rotate(-1deg); box-shadow: 0 6px 22px rgba(52,211,153,.45); }
  nav a:active, .btn:active, button:active { transform: scale(.9); transition-duration: .05s; }
  .zfx-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 9998; }
  .zfx-p { position: absolute; width: 10px; height: 10px; margin: -5px; border-radius: 2px; will-change: transform, opacity; }
  .zfx-ring { position: absolute; width: 16px; height: 16px; margin: -8px; border-radius: 50%; border: 3px solid #34d399; animation: zfx-ring .45s ease-out forwards; }
  @keyframes zfx-ring { to { transform: scale(4.5); opacity: 0; border-width: 1px; } }
  .zfx-mute { position: fixed; left: 12px; bottom: 12px; z-index: 9999; width: 40px; height: 40px; border-radius: 50%; border: 2px solid #2e2a5c;
    background: #1c1840; color: #34d399; font: 18px/1 system-ui, sans-serif; cursor: pointer; padding: 0; opacity: .75; }
  .zfx-mute:hover { opacity: 1; transform: scale(1.12) rotate(-8deg); }
  .zfx-mute.off { color: #a7a3c7; }
  @media (prefers-reduced-motion: reduce) { nav a:hover, .btn:hover, .zfx-mute:hover { transform: none; } }`;
  document.head.appendChild(st);

  // ---------- sound (tiny WebAudio synth, no files) ----------
  let ctx = null, master = null, noiseBuf = null;
  let on = true;
  try { on = localStorage.getItem('zfx-sound') !== 'off'; } catch (e) {}

  function audio() {
    if (!on) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx.state === 'running' ? ctx : null;
  }
  // A site video with sound is playing: stay quiet so we don't talk over trailers.
  function busy() {
    const v = document.querySelectorAll('video');
    for (let i = 0; i < v.length; i++) if (!v[i].paused && !v[i].muted && v[i].volume > 0) return true;
    return false;
  }
  function tone(type, f0, f1, dur, vol, at) {
    const t = ctx.currentTime + (at || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function whoosh(dur, vol) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(5200, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }
  const sfx = {
    blip() { tone('square', 880 + Math.random() * 240, 1500, 0.06, 0.35); },
    pop() { tone('sine', 520, 130, 0.12, 0.9); },
    boop() { tone('triangle', 330, 660, 0.09, 0.8); tone('triangle', 660, 990, 0.1, 0.6, 0.07); },
    zip() { whoosh(0.22, 0.8); tone('sine', 300, 1200, 0.18, 0.4); },
    sparkle() { [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.3, i * 0.055)); whoosh(0.3, 0.35); },
  };
  function play(name) { if (audio() && !busy()) sfx[name](); }

  // ---------- visuals ----------
  let layer = null;
  function getLayer() {
    if (!layer) { layer = document.createElement('div'); layer.className = 'zfx-layer'; document.body.appendChild(layer); }
    return layer;
  }
  function burst(x, y, big) {
    if (calm) return;
    const L = getLayer();
    const ring = document.createElement('i'); ring.className = 'zfx-ring';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    L.appendChild(ring); setTimeout(() => ring.remove(), 500);
    const n = big ? 16 : 8;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'zfx-p';
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const d = (big ? 70 : 38) + Math.random() * (big ? 70 : 34);
      const s = 0.5 + Math.random() * 0.9;
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = COLORS[(i + (Math.random() * 5 | 0)) % COLORS.length];
      if (i % 3 === 0) p.style.borderRadius = '50%';
      L.appendChild(p);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const anim = p.animate([
        { transform: `translate(0,0) rotate(45deg) scale(${s})`, opacity: 1 },
        { transform: `translate(${dx}px,${dy + 26}px) rotate(${220 + Math.random() * 260}deg) scale(0)`, opacity: 0 },
      ], { duration: 420 + Math.random() * 260, easing: 'cubic-bezier(.15,.7,.3,1)' });
      anim.onfinish = () => p.remove();
    }
  }

  // ---------- wiring ----------
  const hot = el => el && el.closest ? el.closest(HOT) : null;
  let lastHover = null, lastBlip = 0;

  addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const h = hot(e.target);
    if (h && h.classList.contains('zfx-mute')) return;
    const big = !!(h && h.matches('.btn, button, input'));
    burst(e.clientX, e.clientY, big);
    if (!h) play('pop');
    else if (big) play('sparkle');
    else if (h.closest('nav')) play('zip');
    else play('boop');
  }, true);

  addEventListener('pointerover', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const h = hot(e.target);
    if (h === lastHover) return;
    lastHover = h;
    const now = performance.now();
    if (h && now - lastBlip > 70) { lastBlip = now; play('blip'); }
  }, true);

  // Keyboard users get the same feedback on Enter/Space.
  addEventListener('keydown', e => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    const h = hot(document.activeElement);
    if (!h || h.classList.contains('zfx-mute')) return;
    const r = h.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, h.matches('.btn, button, input'));
    play('boop');
  }, true);

  function addToggle() {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'zfx-mute';
    const paint = () => {
      b.textContent = on ? '\u266A' : '\u00D7';
      b.classList.toggle('off', !on);
      b.title = on ? 'Sound effects: on' : 'Sound effects: off';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', String(on));
    };
    b.addEventListener('click', () => {
      on = !on;
      try { localStorage.setItem('zfx-sound', on ? 'on' : 'off'); } catch (e) {}
      paint();
      if (on) play('boop');
    });
    paint();
    document.body.appendChild(b);
  }
  if (document.body) addToggle(); else addEventListener('DOMContentLoaded', addToggle);
})();
