// Home ambience: drifting pollen over the meadow and a slow sun glow.
// Pure decoration: no text, no pointer capture, paused while a page is open or the tab is hidden,
// and not started at all under reduced motion.
export function mountHomeAmbient(frame) {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const glow = document.createElement('div');
 glow.className = 'home-glow';
 glow.setAttribute('aria-hidden', 'true');
 frame.prepend(glow);
 if (reduced.matches) return () => glow.remove();

 const canvas = document.createElement('canvas');
 canvas.className = 'home-pollen';
 canvas.setAttribute('aria-hidden', 'true');
 frame.querySelector('.landscape-foreground')?.after(canvas) ?? frame.append(canvas);
 const ctx = canvas.getContext('2d');
 let w = 0, h = 0, dpr = 1, raf = 0, last = 0, gust = 0;
 const pointer = {x: -1e4, y: -1e4};
 const motes = [];

 const spawn = (m, anywhere) => {
  m.z = .35 + Math.random() * .65;               // depth: far motes are small, faint and slow
  m.x = anywhere ? Math.random() * w : -20;
  m.y = Math.random() * h;
  m.r = (1.3 + Math.random() * 2.4) * m.z;
  m.vx = (8 + Math.random() * 16) * m.z;
  m.phase = Math.random() * Math.PI * 2;
  m.sway = 6 + Math.random() * 14;
  m.alpha = .55 + Math.random() * .45 * m.z;
  m.twinkle = 1.2 + Math.random() * 2.4;
  return m;
 };
 const resize = () => {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = frame.clientWidth; h = frame.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const target = Math.round(Math.min(90, Math.max(36, w * h / 22000)));
  while (motes.length < target) motes.push(spawn({}, true));
  motes.length = target;
 };
 const paused = () => document.hidden || frame.classList.contains('is-reading') && !frame.classList.contains('is-home-flying');
 const draw = now => {
  raf = 0;
  if (paused()) { last = 0; return; }
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
  if (Math.random() < dt * .08) gust = 1;          // an occasional breeze
  gust = Math.max(0, gust - dt * .45);
  const wind = 1 + gust * 2.2, t = now / 1000;
  ctx.clearRect(0, 0, w, h);
  for (const m of motes) {
   m.x += m.vx * wind * dt;
   m.y += Math.sin(t * .6 + m.phase) * m.sway * dt - 3 * m.z * dt;
   const dx = m.x - pointer.x, dy = m.y - pointer.y, d2 = dx * dx + dy * dy;
   if (d2 < 14400) { const push = (1 - d2 / 14400) * 60 * dt; const d = Math.sqrt(d2) || 1; m.x += dx / d * push; m.y += dy / d * push; }
   if (m.x > w + 20 || m.y < -20 || m.y > h + 20) spawn(m, false);
   const a = m.alpha * (.65 + .35 * Math.sin(t * m.twinkle + m.phase));
   const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
   g.addColorStop(0, `rgba(255,255,246,${a})`);
   g.addColorStop(.22, `rgba(255,250,226,${a * .8})`);
   g.addColorStop(.5, `rgba(255,240,200,${a * .25})`);
   g.addColorStop(1, 'rgba(255,246,214,0)');
   ctx.fillStyle = g;
   ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 4, 0, Math.PI * 2); ctx.fill();
  }
  raf = requestAnimationFrame(draw);
 };
 const wake = () => { if (!raf && !paused()) raf = requestAnimationFrame(draw); };
 const onPointer = e => { const r = frame.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };
 const onLeave = () => { pointer.x = pointer.y = -1e4; };
 const classes = new MutationObserver(wake);

 resize();
 addEventListener('resize', resize);
 frame.addEventListener('pointermove', onPointer, {passive: true});
 frame.addEventListener('pointerleave', onLeave);
 document.addEventListener('visibilitychange', wake);
 classes.observe(frame, {attributes: true, attributeFilter: ['class']});
 const onReduce = () => { if (reduced.matches) stop(); };
 reduced.addEventListener?.('change', onReduce);
 wake();

 function stop() {
  cancelAnimationFrame(raf); raf = 0; classes.disconnect();
  removeEventListener('resize', resize);
  frame.removeEventListener('pointermove', onPointer); frame.removeEventListener('pointerleave', onLeave);
  document.removeEventListener('visibilitychange', wake); reduced.removeEventListener?.('change', onReduce);
  canvas.remove();
 }
 return () => { stop(); glow.remove(); };
}
