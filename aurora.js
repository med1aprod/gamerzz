(function () {
  'use strict';

  /*
    Site  → textured LED / moiré edge ribbons (разные цвета + скорость)
    n.ai  → soft rainbow corner glow (+ optional LED ribbons)
  */

  var reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch =
    matchMedia('(hover: none), (pointer: coarse)').matches;

  var path = (location.pathname || '').toLowerCase();
  var isIndex =
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path.split('/').pop() === '' ||
    path.split('/').pop() === 'index.html';
  var isNai =
    path.indexOf('intelligence') !== -1 ||
    path.indexOf('/m/nexus') !== -1;

  var useCursor = isIndex && !isTouch;

  var COLORS = [
    [255, 210, 80],
    [255, 120, 180],
    [230, 60, 90],
    [160, 90, 255],
    [90, 130, 255],
    [60, 220, 180],
    [80, 255, 140],
    [255, 160, 60],
  ];

  var aurora, starsC, trailC, aCtx, sCtx, tCtx, cursorEl;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [], blobs = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, huePhase = 0;
  var MAX_TRAIL = 28;
  var speedMul = 1;
  var speedTimer = 0;

  function makeCanvas(id) {
    var c = document.createElement('canvas');
    c.id = id;
    c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    return c;
  }

  function ensureCanvases() {
    if (aurora || !document.body) return;
    aurora = makeCanvas('aurora-canvas');
    starsC = makeCanvas('stars-canvas');
    if (useCursor) trailC = makeCanvas('trail-canvas');
    aCtx = aurora.getContext('2d', { alpha: true });
    sCtx = starsC.getContext('2d', { alpha: true });
    if (trailC) tCtx = trailC.getContext('2d', { alpha: true });
  }

  function ensureCursor() {
    if (!useCursor || cursorEl || !document.body) return;
    document.body.classList.add('custom-cursor-on');
    cursorEl = document.createElement('div');
    cursorEl.id = 'custom-cursor';
    var img = document.createElement('img');
    var prefix = path.indexOf('/m/') !== -1 ? '../../' : '';
    img.src = prefix + 'cursor-logo.png';
    img.alt = '';
    img.draggable = false;
    cursorEl.appendChild(img);
    document.body.appendChild(cursorEl);
  }

  function resize() {
    if (!aurora) return;
    W = window.innerWidth;
    H = window.innerHeight;
    [aurora, starsC, trailC].forEach(function (c) {
      if (!c) return;
      c.width = Math.floor(W * dpr);
      c.height = Math.floor(H * dpr);
      c.style.width = W + 'px';
      c.style.height = H + 'px';
    });
    aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (tCtx) tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
  }

  function initStars() {
    var count = Math.min(isTouch ? 50 : 110, Math.floor((W * H) / 14000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.2 + 0.2,
        a: Math.random() * 0.4 + 0.08,
        tw: Math.random() * Math.PI * 2,
        sp: 0.25 + Math.random() * 1.2,
      });
    }
  }

  function initBlobs() {
    blobs = [];
    var n = isTouch ? 4 : 6;
    for (var i = 0; i < n; i++) {
      blobs.push({
        t: i / n + Math.random() * 0.05,
        speed: 0.015 + Math.random() * 0.04,
        size: 0.35 + Math.random() * 0.35,
        colIndex: i % COLORS.length,
        colShift: Math.random() * COLORS.length,
        pulse: Math.random() * Math.PI * 2,
        intensity: 0.35 + Math.random() * 0.35,
      });
    }
  }

  function perimeterPoint(t) {
    t = ((t % 1) + 1) % 1;
    var perim = 2 * (W + H);
    var d = t * perim;
    if (d < W) return { x: d, y: 0 };
    d -= W;
    if (d < H) return { x: W, y: d };
    d -= H;
    if (d < W) return { x: W - d, y: H };
    d -= W;
    return { x: 0, y: H - d };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function colorAt(idx) {
    var i = ((idx % COLORS.length) + COLORS.length) % COLORS.length;
    var j = (Math.floor(i) + 1) % COLORS.length;
    var f = i - Math.floor(i);
    var c1 = COLORS[Math.floor(i)];
    var c2 = COLORS[j];
    return [
      Math.round(lerp(c1[0], c2[0], f)),
      Math.round(lerp(c1[1], c2[1], f)),
      Math.round(lerp(c1[2], c2[2], f)),
    ];
  }

  function drawStars(now) {
    sCtx.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.tw);
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(230,235,255,' + s.a * tw + ')';
      sCtx.fill();
    }
  }

  /* Soft rainbow edge glow — for n.ai */
  function drawSoftRainbow(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    var vg = aCtx.createRadialGradient(
      W * 0.5, H * 0.45, Math.min(W, H) * 0.12,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.8
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.4)');
    aCtx.fillStyle = vg;
    aCtx.fillRect(0, 0, W, H);

    if (reduced) {
      var g = aCtx.createRadialGradient(0, 0, 0, 0, 0, Math.min(W, H) * 0.5);
      g.addColorStop(0, 'rgba(160,90,255,0.16)');
      g.addColorStop(1, 'transparent');
      aCtx.fillStyle = g;
      aCtx.fillRect(0, 0, W * 0.5, H * 0.5);
      return;
    }

    speedTimer -= dt;
    if (speedTimer <= 0) {
      speedMul = 0.4 + Math.random() * 1.5;
      speedTimer = 2.2 + Math.random() * 5;
    }

    aCtx.globalCompositeOperation = 'lighter';
    var minDim = Math.min(W, H);

    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.t += b.speed * speedMul * dt * 0.12;
      b.colShift += dt * 0.09 * speedMul;
      b.pulse += dt * (0.7 + b.speed * 4);

      var p = perimeterPoint(b.t);
      var inset = minDim * 0.02;
      var cx = Math.max(inset, Math.min(W - inset, p.x));
      var cy = Math.max(inset, Math.min(H - inset, p.y));
      var col = colorAt(b.colIndex + b.colShift);
      var pulse = 0.75 + 0.25 * Math.sin(b.pulse);
      var radius = minDim * b.size * pulse;
      var alpha = b.intensity * (isTouch ? 0.5 : 0.68);

      var grd = aCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')');
      grd.addColorStop(0.4, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha * 0.3 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    var corners = [[0, 0], [W, 0], [W, H], [0, H]];
    for (var c = 0; c < 4; c++) {
      var col2 = colorAt(huePhase * 0.15 + c * 1.7);
      var r2 = minDim * 0.45;
      var g2 = aCtx.createRadialGradient(corners[c][0], corners[c][1], 0, corners[c][0], corners[c][1], r2);
      g2.addColorStop(0, 'rgba(' + col2[0] + ',' + col2[1] + ',' + col2[2] + ',0.15)');
      g2.addColorStop(1, 'transparent');
      aCtx.fillStyle = g2;
      aCtx.fillRect(corners[c][0] - r2, corners[c][1] - r2, r2 * 2, r2 * 2);
    }

    // optional soft LED ribbons on n.ai (lighter than site)
    drawLedRibbons(now, 0.55);

    aCtx.globalCompositeOperation = 'source-over';
    huePhase += dt;
  }

  /* Textured LED ribbons — main site (and light version for n.ai) */
  function drawLedRibbons(now, strength) {
    strength = strength == null ? 1 : strength;
    var t = now * 0.00035;
    var bands = isTouch ? 5 : 9;

    for (var i = 0; i < bands; i++) {
      var phase = t * (0.55 + i * 0.13) * (0.7 + speedMul * 0.5) + i * 1.25;
      var col = colorAt(i * 1.2 + t * 0.9);
      var side = i % 2 === 0 ? 0 : W;
      var dir = i % 2 === 0 ? 1 : -1;
      var depth = W * (0.16 + (i % 4) * 0.05);

      aCtx.beginPath();
      aCtx.moveTo(side, 0);
      for (var y = 0; y <= H; y += 6) {
        var wave =
          Math.sin(y * 0.014 + phase) * depth * 0.38 +
          Math.sin(y * 0.031 - phase * 1.35) * depth * 0.22 +
          Math.sin(y * 0.006 + phase * 0.55) * depth * 0.28 +
          Math.sin(y * 0.05 + phase * 2.1) * depth * 0.06;
        aCtx.lineTo(side + dir * (depth * 0.5 + wave), y);
      }
      aCtx.lineTo(side, H);
      aCtx.closePath();

      var grd = aCtx.createLinearGradient(side, 0, side + dir * depth, 0);
      var a0 = 0.2 * strength;
      var a1 = 0.055 * strength;
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a0 + ')');
      grd.addColorStop(0.5, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a1 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fill();
    }

    // fine “texture” lines for LED feel
    if (!isTouch && strength > 0.7) {
      aCtx.save();
      aCtx.globalAlpha = 0.04 * strength;
      for (var L = 0; L < 18; L++) {
        var lx = (Math.sin(t * 2 + L) * 0.5 + 0.5) * W * 0.22;
        var colL = colorAt(L * 0.4 + t);
        aCtx.strokeStyle = 'rgb(' + colL[0] + ',' + colL[1] + ',' + colL[2] + ')';
        aCtx.lineWidth = 1;
        aCtx.beginPath();
        aCtx.moveTo(lx, 0);
        for (var yy = 0; yy <= H; yy += 10) {
          aCtx.lineTo(lx + Math.sin(yy * 0.04 + t * 3 + L) * 8, yy);
        }
        aCtx.stroke();
        aCtx.beginPath();
        aCtx.moveTo(W - lx, 0);
        for (yy = 0; yy <= H; yy += 10) {
          aCtx.lineTo(W - lx + Math.sin(yy * 0.04 - t * 3 + L) * 8, yy);
        }
        aCtx.stroke();
      }
      aCtx.restore();
    }
  }

  /* Main site background */
  function drawSiteLed(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    var vg = aCtx.createRadialGradient(
      W * 0.5, H * 0.4, Math.min(W, H) * 0.1,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.75
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    aCtx.fillStyle = vg;
    aCtx.fillRect(0, 0, W, H);

    if (reduced) {
      aCtx.globalCompositeOperation = 'lighter';
      drawLedRibbons(now, 0.4);
      aCtx.globalCompositeOperation = 'source-over';
      return;
    }

    speedTimer -= dt;
    if (speedTimer <= 0) {
      speedMul = 0.5 + Math.random() * 1.6;
      speedTimer = 1.8 + Math.random() * 4.5;
    }

    aCtx.globalCompositeOperation = 'lighter';
    drawLedRibbons(now, 1);

    // moving soft spots along edges for extra depth
    var minDim = Math.min(W, H);
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.t += b.speed * speedMul * dt * 0.1;
      b.colShift += dt * 0.1 * speedMul;
      b.pulse += dt * 1.2;
      var p = perimeterPoint(b.t);
      var col = colorAt(b.colIndex + b.colShift);
      var r = minDim * b.size * 0.55 * (0.8 + 0.2 * Math.sin(b.pulse));
      var g = aCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + b.intensity * 0.35 + ')');
      g.addColorStop(1, 'transparent');
      aCtx.fillStyle = g;
      aCtx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    aCtx.globalCompositeOperation = 'source-over';
    huePhase += dt;
  }

  function onMove(e) {
    mouse.tx = e.clientX;
    mouse.ty = e.clientY;
    if (cursorEl) cursorEl.classList.add('is-visible');
  }
  function onLeave() {
    if (cursorEl) cursorEl.classList.remove('is-visible');
  }
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);

  if (useCursor) {
    window.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      clicks.push({ x: e.clientX, y: e.clientY, t: 0, max: 0.65 });
    });
  }

  function updateCursor(dt) {
    if (!useCursor) return;
    var prevX = mouse.x, prevY = mouse.y;
    mouse.x = lerp(mouse.x, mouse.tx, 0.22);
    mouse.y = lerp(mouse.y, mouse.ty, 0.22);
    mouse.vx = mouse.x - prevX;
    mouse.vy = mouse.y - prevY;
    trail.push({ x: mouse.x, y: mouse.y, life: 1 });
    while (trail.length > MAX_TRAIL) trail.shift();
    for (var i = 0; i < trail.length; i++) trail[i].life *= 0.96;
    if (cursorEl) {
      var angle = Math.atan2(mouse.vy, mouse.vx) * (180 / Math.PI) * 0.1;
      angle = Math.max(-10, Math.min(10, angle));
      cursorEl.style.transform =
        'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%) rotate(' + angle + 'deg)';
      var c = colorAt(huePhase * 0.4);
      cursorEl.style.filter =
        'drop-shadow(0 0 5px rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.9)) ' +
        'drop-shadow(0 0 14px rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.4))';
    }
  }

  function drawTrail() {
    if (!tCtx) return;
    tCtx.clearRect(0, 0, W, H);
    tCtx.globalCompositeOperation = 'lighter';
    for (var i = 1; i < trail.length; i++) {
      var a = trail[i - 1], b = trail[i];
      if (a.life < 0.05) continue;
      tCtx.beginPath();
      tCtx.moveTo(a.x, a.y);
      tCtx.lineTo(b.x, b.y);
      tCtx.strokeStyle = 'rgba(255,210,100,' + a.life * 0.3 + ')';
      tCtx.lineWidth = 2 * a.life;
      tCtx.stroke();
    }
    for (var j = clicks.length - 1; j >= 0; j--) {
      var cl = clicks[j];
      cl.t += 0.016;
      if (cl.t > cl.max) { clicks.splice(j, 1); continue; }
      var p = cl.t / cl.max;
      tCtx.beginPath();
      tCtx.arc(cl.x, cl.y, 10 + p * 60, 0, Math.PI * 2);
      tCtx.strokeStyle = 'rgba(255,180,80,' + (1 - p) * 0.35 + ')';
      tCtx.lineWidth = 2 * (1 - p);
      tCtx.stroke();
    }
    tCtx.globalCompositeOperation = 'source-over';
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (aurora) {
      drawStars(now);
      if (isNai) drawSoftRainbow(now, dt);
      else drawSiteLed(now, dt);
      updateCursor(dt);
      drawTrail();
    }
    requestAnimationFrame(frame);
  }

  function start() {
    ensureCanvases();
    ensureCursor();
    if (!aurora) {
      requestAnimationFrame(start);
      return;
    }
    mouse.x = mouse.tx = window.innerWidth / 2;
    mouse.y = mouse.ty = window.innerHeight / 2;
    resize();
    initBlobs();
    window.addEventListener('resize', function () { resize(); initBlobs(); }, { passive: true });
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
