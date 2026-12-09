/* Olle & Ålken — a tiny canvas game for the PickleEngine site.
   Catch falling bottle caps for Olle the starling. No dependencies. */
(() => {
  const canvas = document.getElementById('olle');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('olle-overlay');
  const ovTitle = document.getElementById('olle-ov-title');
  const ovText = document.getElementById('olle-ov-text');
  const ovBtn = document.getElementById('olle-ov-btn');
  const scoreEl = document.getElementById('olle-score');
  const bestEl = document.getElementById('olle-best');

  const W = 480, H = 620;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  ctx.scale(DPR, DPR);

  // ----- theme colours read from the page's CSS variables -----
  const css = getComputedStyle(document.documentElement);
  const col = (name, fallback) => (css.getPropertyValue(name).trim() || fallback);
  const C = {
    bg: col('--bg', '#0b0d0a'),
    raised: col('--bg-raised', '#12150f'),
    line: col('--line', '#262b20'),
    text: col('--text', '#e9ecdf'),
    muted: col('--muted', '#a4ab97'),
    accent: col('--accent', '#c3ee4b'),
    ink: col('--accent-ink', '#10140a'),
  };
  const isDark = () => (C.bg === '#f5f6ef' ? false : true);

  // ----- state -----
  const BEST_KEY = 'olle-best';
  let best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
  let state = 'title'; // title | play | over
  let score = 0, lives = 3, elapsed = 0;
  let caps = [], hornets = [], parts = [];
  let spawnT = 0, shake = 0;
  const player = { x: W / 2, target: W / 2, w: 86, holeY: H - 96, squash: 0 };
  let keys = { left: false, right: false };

  // ----- audio -----
  let AC = null;
  const beep = (freq, dur = 0.09, type = 'square', gain = 0.04, slide = 0) => {
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      const t = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio is optional */ }
  };

  // ----- helpers -----
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function reset() {
    score = 0; lives = 3; elapsed = 0;
    caps = []; hornets = []; parts = [];
    spawnT = 0.6; shake = 0;
    player.x = player.target = W / 2; player.squash = 0;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = score;
    bestEl.textContent = best;
  }

  function burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), s = rand(40, 160);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(0.35, 0.7), t: 0, color });
    }
  }

  function spawn() {
    const x = rand(40, W - 40);
    const speed = 110 + Math.min(score * 3.2, 160) + rand(0, 40);
    const golden = Math.random() < 0.07;
    if (Math.random() < Math.min(0.14 + score * 0.004, 0.3)) {
      hornets.push({ x, y: -24, vy: speed * 0.75, phase: rand(0, 6), amp: rand(24, 60) });
    } else {
      caps.push({ x, y: -18, vy: speed, golden, r: golden ? 15 : 12, spin: rand(0, 6), vs: rand(-3, 3) });
    }
  }

  function endRound() {
    state = 'over';
    const isBest = score > best;
    if (isBest) { best = score; localStorage.setItem(BEST_KEY, String(best)); }
    updateHud();
    ovTitle.textContent = isBest ? 'NY BÄSTA!' : 'ÖLNET ÄT ET!';
    ovText.textContent = isBest
      ? `Olle fikade ${score} ölar. Batchadarne rubbad.`
      : `Olle fikade ${score} ölar. Han vill ha en till.`;
    ovBtn.textContent = 'Fika igen';
    overlay.classList.remove('hidden');
    beep(392, 0.12, 'square', 0.04); setTimeout(() => beep(261, 0.2, 'square', 0.04), 130);
  }

  function start() {
    reset();
    state = 'play';
    overlay.classList.add('hidden');
    if (AC && AC.state === 'suspended') AC.resume();
    beep(523, 0.07, 'square', 0.035);
  }

  // ----- update -----
  function update(dt) {
    elapsed += dt;
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = rand(0.55, 1.1) * Math.max(0.45, 1 - score * 0.006); }

    // player movement
    let dir = 0;
    if (keys.left) dir -= 1;
    if (keys.right) dir += 1;
    if (dir) player.target = clamp(player.target + dir * 420 * dt, player.w / 2, W - player.w / 2);
    player.x += (player.target - player.x) * Math.min(1, dt * 14);
    player.squash = Math.max(0, player.squash - dt * 4);
    shake = Math.max(0, shake - dt * 3);

    // caps
    for (let i = caps.length - 1; i >= 0; i--) {
      const c = caps[i];
      c.y += c.vy * dt; c.spin += c.vs * dt;
      const dx = c.x - player.x, dy = c.y - player.holeY;
      if (dx * dx + dy * dy < (c.r + 30) * (c.r + 30)) {
        score += c.golden ? 5 : 1;
        player.squash = 1;
        burst(c.x, c.y, c.golden ? '#ffd23e' : C.accent, c.golden ? 16 : 9);
        if (c.golden) { beep(659, 0.08); setTimeout(() => beep(880, 0.1), 70); }
        else beep(rand(600, 720), 0.06, 'square', 0.035);
        caps.splice(i, 1);
        updateHud();
      } else if (c.y > H + 24) {
        caps.splice(i, 1);
      }
    }

    // hornets
    for (let i = hornets.length - 1; i >= 0; i--) {
      const h = hornets[i];
      h.y += h.vy * dt; h.phase += dt * 5;
      const hx = h.x + Math.sin(h.phase) * h.amp;
      const dx = hx - player.x, dy = h.y - player.holeY;
      if (dx * dx + dy * dy < 34 * 34) {
        lives--; shake = 1;
        burst(hx, h.y, '#ff7a45', 12);
        beep(140, 0.18, 'sawtooth', 0.05, -60);
        hornets.splice(i, 1);
        if (lives <= 0) { endRound(); return; }
      } else if (h.y > H + 24) {
        hornets.splice(i, 1);
      }
    }

    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    }
  }

  // ----- draw -----
  function drawCap(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    const r = c.r;
    if (c.golden) { ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 14; }
    ctx.fillStyle = c.golden ? '#ffd23e' : C.accent;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rr = i % 2 ? r : r * 0.86;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = c.golden ? '#b8860b' : 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHornet(h) {
    const x = h.x + Math.sin(h.phase) * h.amp;
    ctx.save();
    ctx.translate(x, h.y);
    // wings
    const flap = Math.sin(h.phase * 8) * 0.6;
    ctx.fillStyle = 'rgba(233,236,223,0.5)';
    ctx.beginPath(); ctx.ellipse(-8, -6, 9, 4 + flap * 2, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -6, 9, 4 - flap * 2, 0.5, 0, Math.PI * 2); ctx.fill();
    // body
    ctx.fillStyle = '#e8b62c';
    ctx.beginPath(); ctx.ellipse(0, 2, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#201a08';
    ctx.fillRect(-7, -2, 14, 3);
    ctx.fillRect(-6, 5, 12, 3);
    // head + stinger
    ctx.beginPath(); ctx.arc(0, -11, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-2, 9); ctx.lineTo(2, 9); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawBirdhouse() {
    const x = player.x, hy = player.holeY;
    const sq = 1 - player.squash * 0.18;
    ctx.save();
    ctx.translate(x, hy + 40);
    ctx.scale(1 + player.squash * 0.12, sq);
    ctx.translate(-x, -(hy + 40));
    // post
    ctx.fillStyle = C.line;
    ctx.fillRect(x - 5, hy + 34, 10, 46);
    // house
    ctx.fillStyle = C.raised;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    const bw = 64, bh = 52;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, hy - 10, bw, bh, 6);
    ctx.fill(); ctx.stroke();
    // roof
    ctx.fillStyle = C.accent;
    ctx.beginPath();
    ctx.moveTo(x - bw / 2 - 8, hy - 10);
    ctx.lineTo(x, hy - 34);
    ctx.lineTo(x + bw / 2 + 8, hy - 10);
    ctx.closePath(); ctx.fill();
    // hole
    ctx.fillStyle = C.bg;
    ctx.beginPath(); ctx.arc(x, hy + 12, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.line; ctx.stroke();
    // Olle: a starling peeking out
    ctx.fillStyle = '#3d4436';
    ctx.beginPath(); ctx.arc(x, hy + 16, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#59614d';
    ctx.beginPath(); ctx.arc(x + 3, hy + 12, 7, 0, Math.PI * 2); ctx.fill();
    // eye
    ctx.fillStyle = C.text;
    ctx.beginPath(); ctx.arc(x + 5, hy + 10, 1.8, 0, Math.PI * 2); ctx.fill();
    // beak
    ctx.fillStyle = '#e8b62c';
    ctx.beginPath();
    ctx.moveTo(x + 9, hy + 14); ctx.lineTo(x + 18, hy + 16); ctx.lineTo(x + 9, hy + 19);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-4, 4) * shake, rand(-4, 4) * shake);
    // background
    ctx.fillStyle = C.bg;
    ctx.fillRect(-8, -8, W + 16, H + 16);
    // subtle grid like the hero
    ctx.strokeStyle = isDark() ? 'rgba(195,238,75,0.05)' : 'rgba(60,100,0,0.07)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (let gy = 0; gy <= H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    // ground
    ctx.fillStyle = C.raised;
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillStyle = C.line;
    ctx.fillRect(0, H - 18, W, 2);

    for (const c of caps) drawCap(c);
    for (const h of hornets) drawHornet(h);
    drawBirdhouse();

    // particles
    for (const p of parts) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // lives as caps in the corner
    for (let i = 0; i < lives; i++) {
      ctx.fillStyle = C.accent;
      ctx.beginPath(); ctx.arc(W - 18 - i * 22, 20, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.bg;
      ctx.beginPath(); ctx.arc(W - 18 - i * 22, 20, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ----- loop -----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state === 'play') update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  // ----- input -----
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if ((e.code === 'Space' || e.code === 'Enter') && state !== 'play') { e.preventDefault(); start(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  const pointTo = (e) => {
    const r = canvas.getBoundingClientRect();
    player.target = clamp(((e.clientX - r.left) / r.width) * W, player.w / 2, W - player.w / 2);
  };
  canvas.addEventListener('pointerdown', (e) => { if (state !== 'play') start(); pointTo(e); });
  canvas.addEventListener('pointermove', (e) => { if (state === 'play') pointTo(e); });
  ovBtn.addEventListener('click', start);

  // title screen
  ovTitle.textContent = 'OLLE & ÅLKEN';
  ovText.textContent = 'Hjälp Olle fånga ålkar från brygdetarna. Undvik getingarna. Pilar, A/D eller dra.';
  ovBtn.textContent = 'Börja fikka';

  updateHud();
  requestAnimationFrame(frame);
})();
