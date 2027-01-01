/* Twinkling starfield behind the page. Lightweight canvas, capped pixel ratio,
   paused when the tab is hidden, and drawn once (no animation) when the visitor
   prefers reduced motion. */
(() => {
  "use strict";
  const canvas = document.createElement("canvas");
  canvas.id = "starfield";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let stars = [];
  let w = 0, h = 0, dpr = 1;
  let raf = 0;
  let running = false;

  const TINTS = ["255,255,255", "255,255,255", "255,255,255", "190,225,255", "255,226,170", "210,190,255"];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(260, Math.round((w * h) / 5200));
    stars = [];
    for (let i = 0; i < count; i += 1) {
      const big = Math.random() < 0.08;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: big ? 1.3 + Math.random() * 0.9 : 0.4 + Math.random() * 0.8,
        base: 0.35 + Math.random() * 0.55,
        amp: 0.2 + Math.random() * 0.35,
        speed: 0.4 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        tint: TINTS[Math.floor(Math.random() * TINTS.length)],
        sparkle: big
      });
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    const time = t / 1000;
    for (const s of stars) {
      const tw = reduceQuery.matches ? s.base : s.base + s.amp * Math.sin(time * s.speed + s.phase);
      const a = Math.max(0.08, Math.min(1, tw));
      ctx.fillStyle = "rgba(" + s.tint + "," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.sparkle && a > 0.7) {
        ctx.strokeStyle = "rgba(" + s.tint + "," + ((a - 0.6) * 0.9).toFixed(3) + ")";
        ctx.lineWidth = 0.6;
        const l = s.r * 3.2;
        ctx.beginPath();
        ctx.moveTo(s.x - l, s.y); ctx.lineTo(s.x + l, s.y);
        ctx.moveTo(s.x, s.y - l); ctx.lineTo(s.x, s.y + l);
        ctx.stroke();
      }
    }
  }

  function loop(t) {
    draw(t);
    if (running) raf = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(raf);
    if (reduceQuery.matches || document.hidden) {
      running = false;
      draw(0);
      return;
    }
    running = true;
    raf = requestAnimationFrame(loop);
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); start(); }, 150);
  });
  document.addEventListener("visibilitychange", start);
  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", start);

  resize();
  start();
})();
