// Comet trail behind the cursor and a supernova burst on click or tap
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("fx"), ctx = canvas.getContext("2d");
  const colors = ["#a78bfa", "#f0abfc", "#7dd3fc", "#ffd27a", "#ffffff"];
  let sparks = [], waves = [], frame = 0, width, height;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width * ratio; canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function spark(x, y, speed, size, fade) {
    const angle = Math.random() * Math.PI * 2, v = Math.random() * speed;
    sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, size: Math.random() * size + 0.5, life: 1, fade, color: colors[Math.floor(Math.random() * colors.length)] });
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    sparks = sparks.filter(p => (p.life -= p.fade) > 0);
    sparks.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
    });
    waves = waves.filter(w => (w.life -= 0.022) > 0);
    waves.forEach(w => {
      ctx.globalAlpha = w.life;
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 3 * w.life;
      ctx.beginPath(); ctx.arc(w.x, w.y, (1 - w.life) * 170, 0, Math.PI * 2); ctx.stroke();
    });
    frame = sparks.length || waves.length ? requestAnimationFrame(draw) : 0;
    if (!frame) ctx.clearRect(0, 0, width, height);
  }
  const run = () => { if (!frame) frame = requestAnimationFrame(draw); };

  window.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    for (let i = 0; i < 3; i++) spark(e.clientX, e.clientY, 1.6, 3, 0.028);
    run();
  }, { passive: true });
  window.addEventListener("click", e => {
    if (!e.detail) return; // ignore keyboard activation
    for (let i = 0; i < 90; i++) spark(e.clientX, e.clientY, 11, 3.5, 0.016);
    waves.push({ x: e.clientX, y: e.clientY, life: 1 });
    run();
  });
  window.addEventListener("resize", resize);
  resize();
})();
