(function () {
  'use strict';

  /*
    MAIN SITE:
      - soft rainbow ambient light across the WHOLE background (video style)
      - colors drift around corners / across field
      - scroll: lower on page → stronger dark veil (content readable)

    n.ai:
      - soft colored glow along SCREEN EDGES only
      - optional light LED texture near edges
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
    [255, 210, 80],   // gold / yellow
    [255, 120, 180],  // pink
    [230, 50, 90],    // red
    [160, 90, 255],   // violet
    [90, 130, 255],   // blue
    [60, 220, 160],   // teal
    [80, 255, 140],   // green
  ];

  var aurora, starsC, trailC, veil, aCtx, sCtx, tCtx, cursorEl;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [], blobs = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, huePhase = 0;
  var MAX_TRAIL = 28;
  var speedMul = 1;
  var speedTimer = 0;
  var time = 0;
  var scrollDark = 0;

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

    // scroll darkening veil (main site only)
    if (!isNai) {
      veil = document.createElement('div');
      veil.id = 'scroll-veil';
      veil.setAttribute('aria-hidden', 'true');
      document.body.prepend(veil);
    }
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
    var count = Math.min(isTouch ? 40 : 90, Math.floor((W * H) / 16000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.1 + 0.2,
        a: Math.random() * 0.32 + 0.05,
        tw: Math.random() * Math.PI * 2,
        sp: 0.2 + Math.random() * 1.1,
      });
    }
  }

  function initBlobs() {
    blobs = [];
    // full-field ambient blobs for site; edge-biased for n.ai
    var n = isTouch ? 5 : 7;
    for (var i = 0; i < n; i++) {
      blobs.push({
        // position in 0..1 field (site) or perimeter t (nai)
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.04,
        vy: (Math.random() - 0.5) * 0.04,
        t: i / n,
        speed: 0.01 + Math.random() * 0.03,
        size: 0.4 + Math.random() * 0.45,
        colIndex: i % COLORS.length,
        colShift: Math.random() * COLORS.length,
        pulse: Math.random() * Math.PI * 2,
        intensity: 0.28 + Math.random() * 0.32,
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
    var fade = isNai ? 1 : 1 - scrollDark * 0.7;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.tw);
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(230,235,255,' + s.a * tw * fade + ')';
      sCtx.fill();
    }
  }

  /* ══════ MAIN SITE: full-screen soft ambient ══════ */
  function drawSiteAmbient(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    if (reduced) {
      softCorners(0.18);
      return;
    }

    speedTimer -= dt;
    if (speedTimer <= 0) {
      speedMul = 0.45 + Math.random() * 1.2;
      speedTimer = 2.5 + Math.random() * 5;
    }
    time += dt * speedMul;
    huePhase += dt * 0.15 * speedMul;

    aCtx.globalCompositeOperation = 'lighter';
    var minDim = Math.min(W, H);

    // large soft washes drifting across the whole field
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.x += b.vx * speedMul * dt;
      b.y += b.vy * speedMul * dt;
      // bounce softly in unit square
      if (b.x < -0.15 || b.x > 1.15) b.vx *= -1;
      if (b.y < -0.15 || b.y > 1.15) b.vy *= -1;
      b.x = Math.max(-0.2, Math.min(1.2, b.x));
      b.y = Math.max(-0.2, Math.min(1.2, b.y));
      b.colShift += dt * 0.08 * speedMul;
      b.pulse += dt * (0.5 + b.speed * 3);

      var cx = b.x * W;
      var cy = b.y * H;
      var col = colorAt(b.colIndex + b.colShift);
      var pulse = 0.85 + 0.15 * Math.sin(b.pulse);
      var radius = minDim * b.size * pulse * 1.15;
      // fade ambient a bit when scrolled down
      var alpha = b.intensity * (isTouch ? 0.42 : 0.55) * (1 - scrollDark * 0.35);

      var grd = aCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')');
      grd.addColorStop(0.45, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha * 0.28 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    // extra corner accents that travel (like the reference video)
    for (var c = 0; c < 4; c++) {
      var t = ((time * 0.08 + c * 0.25) % 1);
      var p = perimeterPoint(t);
      var col2 = colorAt(huePhase + c * 1.5);
      var r2 = minDim * 0.55;
      var g2 = aCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r2);
      g2.addColorStop(0, 'rgba(' + col2[0] + ',' + col2[1] + ',' + col2[2] + ',' + (0.22 * (1 - scrollDark * 0.4)) + ')');
      g2.addColorStop(1, 'transparent');
      aCtx.fillStyle = g2;
      aCtx.fillRect(p.x - r2, p.y - r2, r2 * 2, r2 * 2);
    }

    aCtx.globalCompositeOperation = 'source-over';
  }

  function softCorners(strength) {
    aCtx.globalCompositeOperation = 'lighter';
    var corners = [[0, 0], [W, 0], [W, H], [0, H]];
    var minDim = Math.min(W, H);
    for (var c = 0; c < 4; c++) {
      var col = colorAt(huePhase + c * 1.6);
      var r = minDim * 0.55;
      var g = aCtx.createRadialGradient(corners[c][0], corners[c][1], 0, corners[c][0], corners[c][1], r);
      g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + strength + ')');
      g.addColorStop(1, 'transparent');
      aCtx.fillStyle = g;
      aCtx.fillRect(corners[c][0] - r, corners[c][1] - r, r * 2, r * 2);
    }
    aCtx.globalCompositeOperation = 'source-over';
  }

  /* ══════ n.ai: EDGE glow only + light LED ══════ */
  function drawNaiEdges(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    // keep center dark
    var vg = aCtx.createRadialGradient(
      W * 0.5, H * 0.45, Math.min(W, H) * 0.15,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.75
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    aCtx.fillStyle = vg;
    aCtx.fillRect(0, 0, W, H);

    if (reduced) {
      softCorners(0.16);
      return;
    }

    speedTimer -= dt;
    if (speedTimer <= 0) {
      speedMul = 0.4 + Math.random() * 1.3;
      speedTimer = 2.2 + Math.random() * 4.5;
    }
    time += dt * speedMul;
    huePhase += dt * 0.18 * speedMul;

    aCtx.globalCompositeOperation = 'lighter';
    var minDim = Math.min(W, H);

    // blobs travel along the perimeter only
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.t += b.speed * speedMul * dt * 0.11;
      b.colShift += dt * 0.1 * speedMul;
      b.pulse += dt * (0.6 + b.speed * 4);

      var p = perimeterPoint(b.t);
      var inset = minDim * 0.015;
      var cx = Math.max(inset, Math.min(W - inset, p.x));
      var cy = Math.max(inset, Math.min(H - inset, p.y));
      var col = colorAt(b.colIndex + b.colShift);
      var pulse = 0.8 + 0.2 * Math.sin(b.pulse);
      var radius = minDim * b.size * pulse * 0.95;
      var alpha = b.intensity * (isTouch ? 0.5 : 0.68);

      var grd = aCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')');
      grd.addColorStop(0.4, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha * 0.3 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    // fixed soft corner washes
    softCorners(0.14);

    // light LED ribbons near edges only
    if (!isTouch) drawLightLed(time);

    aCtx.globalCompositeOperation = 'source-over';
  }

  function drawLightLed(t) {
    var bands = 5;
    for (var i = 0; i < bands; i++) {
      var phase = t * (0.4 + i * 0.1) + i * 1.1;
      var col = colorAt(i * 1.3 + t * 0.6);
      var side = i % 2 === 0 ? 0 : W;
      var dir = i % 2 === 0 ? 1 : -1;
      var depth = W * (0.1 + (i % 3) * 0.03);

      aCtx.beginPath();
      aCtx.moveTo(side, 0);
      for (var y = 0; y <= H; y += 8) {
        var wave =
          Math.sin(y * 0.012 + phase) * depth * 0.35 +
          Math.sin(y * 0.028 - phase * 1.2) * depth * 0.2;
        aCtx.lineTo(side + dir * (depth * 0.4 + wave), y);
      }
      aCtx.lineTo(side, H);
      aCtx.closePath();

      var grd = aCtx.createLinearGradient(side, 0, side + dir * depth, 0);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.12)');
      grd.addColorStop(0.55, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.04)');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fill();
    }
  }

  /* scroll darkening — top clearer, lower darker */
  function updateScrollVeil() {
    if (!veil) return;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    // 0 at top → ~0.72 near bottom
    scrollDark = Math.min(0.72, (y / maxScroll) * 0.85 + (y > 40 ? 0.08 : 0));
    // also a vertical gradient feel via opacity + slight stronger base mid-page
    veil.style.opacity = String(0.15 + scrollDark * 0.85);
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
  window.addEventListener('scroll', updateScrollVeil, { passive: true });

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
      if (isNai) drawNaiEdges(now, dt);
      else drawSiteAmbient(now, dt);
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
    updateScrollVeil();
    window.addEventListener('resize', function () { resize(); initBlobs(); }, { passive: true });
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
