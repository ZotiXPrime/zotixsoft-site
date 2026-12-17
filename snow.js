// Drop-in snowfall (Play-Asia style: fall + sway + spin layered).
// Usage: <script src="snow.js"></script>  — optional: <script>window.SNOW_COUNT=60</script> before it.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const N = window.SNOW_COUNT || 45;
  const css = `
  #snowfx{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999}
  #snowfx .f{position:absolute;top:-40px;animation:sf-fall linear infinite}
  #snowfx .s{display:block;animation:sf-sway ease-in-out infinite alternate}
  #snowfx .r{display:block;color:#fff;text-shadow:0 0 6px rgba(160,210,255,.9);animation:sf-spin linear infinite}
  @keyframes sf-fall{to{transform:translateY(calc(100vh + 80px))}}
  @keyframes sf-sway{from{transform:translateX(-25px)}to{transform:translateX(25px)}}
  @keyframes sf-spin{to{transform:rotate(360deg)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'snowfx';
  const glyphs = ['❄', '❅', '❆', '•'];
  const r = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < N; i++) {
    const f = document.createElement('i'); f.className = 'f';
    const fall = r(7, 13);
    f.style.cssText = `left:${r(0, 100)}vw;font-size:${r(8, 26)}px;opacity:${r(.4, 1)};animation-duration:${fall}s;animation-delay:-${r(0, fall)}s`;
    f.innerHTML = `<i class="s" style="animation-duration:${r(1.2, 3)}s"><i class="r" style="animation-duration:${r(3.5, 8)}s">${glyphs[i % 4]}</i></i>`;
    box.appendChild(f);
  }
  (document.body ? Promise.resolve() : new Promise(res => addEventListener('DOMContentLoaded', res)))
    .then(() => document.body.appendChild(box));
})();
