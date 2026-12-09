(function () {
  'use strict';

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

  var SOFT = [
    [255, 210, 80],
    [255, 120, 180],
    [230, 50, 90],
    [160, 90, 255],
    [90, 130, 255],
    [60, 220, 160],
    [80, 255, 140],
  ];

  var aurora, starsC, trailC, veil, aCtx, sCtx, tCtx, cursorEl;
  var off, oCtx, oW = 0, oH = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [], blobs = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, time = 0, huePhase = 0, scrollDark = 0;
  var MAX_TRAIL = 24;
  var lastFrame = 0;
  var TARGET_FPS = isTouch ? 30 : 42;
  var FRAME_MS = 1000 / TARGET_FPS;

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
    off = document.createElement('canvas');
    oCtx = off.getContext('2d', { alpha: true, willReadFrequently: true });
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
    img.src = (path.indexOf('/m/') !== -1 ? '../../' : '') + 'cursor-logo.png';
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

    var scale = isTouch ? 0.2 : 0.26;
    oW = Math.max(140, Math.floor(W * scale));
    oH = Math.max(80, Math.floor(H * scale));
    off.width = oW;
    off.height = oH;
    initStars();
  }

  function initStars() {
    var count = Math.min(isTouch ? 30 : 60, Math.floor((W * H) / 20000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.1 + 0.2,
        a: Math.random() * 0.35 + 0.06,
        tw: Math.random() * Math.PI * 2,
        sp: 0.2 + Math.random() * 1,
      });
    }
  }

  function initEdgeBlobs() {
    blobs = [];
    var n = isTouch ? 5 : 7;
    for (var i = 0; i < n; i++) {
      blobs.push({
        t: i / n,
        speed: 0.012 + Math.random() * 0.028,
        size: 0.38 + Math.random() * 0.4,
        colIndex: i % SOFT.length,
        colShift: Math.random() * SOFT.length,
        pulse: Math.random() * Math.PI * 2,
        intensity: 0.4 + Math.random() * 0.3,
      });
    }
  }

  function perimeterPoint(t) {
    t = ((t % 1) + 1) % 1;
    var perim = 2 * (W + H), d = t * perim;
    if (d < W) return { x: d, y: 0 };
    d -= W;
    if (d < H) return { x: W, y: d };
    d -= H;
    if (d < W) return { x: W - d, y: H };
    d -= W;
    return { x: 0, y: H - d };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function colorAt(arr, idx) {
    var n = arr.length;
    var i = ((idx % n) + n) % n;
    var j = (Math.floor(i) + 1) % n;
    var f = i - Math.floor(i);
    var c1 = arr[Math.floor(i)], c2 = arr[j];
    return [
      Math.round(lerp(c1[0], c2[0], f)),
      Math.round(lerp(c1[1], c2[1], f)),
      Math.round(lerp(c1[2], c2[2], f)),
    ];
  }

  function drawStars(now) {
    sCtx.clearRect(0, 0, W, H);
    var fade = isNai ? 1 : 1 - scrollDark * 0.65;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.tw);
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(230,235,255,' + s.a * tw * fade + ')';
      sCtx.fill();
    }
  }

  /* BRIGHT organic fabric blob — matches video */
  function renderLedBlob(t) {
    var ctx = oCtx, w = oW, h = oH;
    if (!ctx || !w) return;
    var img = ctx.createImageData(w, h);
    var data = img.data;

    // large overlapping blobs so coverage is visible
    var cx1 = 0.62 + 0.30 * Math.sin(t * 0.28);
    var cy1 = 0.35 + 0.32 * Math.cos(t * 0.24);
    var cx2 = 0.30 + 0.34 * Math.cos(t * 0.21 + 1.1);
    var cy2 = 0.60 + 0.30 * Math.sin(t * 0.26 + 0.6);
    var cx3 = 0.75 + 0.22 * Math.sin(t * 0.18 + 2.0);
    var cy3 = 0.70 + 0.25 * Math.cos(t * 0.30 + 0.3);
    var cx4 = 0.20 + 0.20 * Math.sin(t * 0.33 + 0.9);
    var cy4 = 0.25 + 0.22 * Math.cos(t * 0.22 + 1.5);

    var r1 = 0.55 + 0.08 * Math.sin(t * 0.4);
    var r2 = 0.48 + 0.07 * Math.cos(t * 0.35);
    var r3 = 0.42 + 0.06 * Math.sin(t * 0.42 + 1);
    var r4 = 0.40 + 0.05 * Math.cos(t * 0.38 + 0.5);

    var hx = Math.cos(0.9 + t * 0.025);
    var hy = Math.sin(0.9 + t * 0.025);
    var hx2 = Math.cos(-0.5 + t * 0.018);
    var hy2 = Math.sin(-0.5 + t * 0.018);
    var fringePhase = t * 0.4;

    for (var y = 0; y < h; y++) {
      var ny = y / h;
      for (var x = 0; x < w; x++) {
        var nx = x / w;
        var i = (y * w + x) * 4;

        var d1x = (nx - cx1) / r1, d1y = (ny - cy1) / r1;
        var d2x = (nx - cx2) / r2, d2y = (ny - cy2) / r2;
        var d3x = (nx - cx3) / r3, d3y = (ny - cy3) / r3;
        var d4x = (nx - cx4) / r4, d4y = (ny - cy4) / r4;

        var field =
          1.15 / (d1x * d1x + d1y * d1y + 0.0008) +
          1.0 / (d2x * d2x + d2y * d2y + 0.0008) +
          0.9 / (d3x * d3x + d3y * d3y + 0.0008) +
          0.85 / (d4x * d4x + d4y * d4y + 0.0008);

        // lower threshold = bigger visible area
        var threshold = 1.55;
        var raw = field - threshold;
        var edgeW = 0.7;
        var mask = raw / edgeW;
        if (mask < -1.3) {
          data[i + 3] = 0;
          continue;
        }

        var m = Math.max(0, Math.min(1, (mask + 1.3) / 2.3));
        m = m * m * (3 - 2 * m);

        var edge = 1 - Math.abs(mask / 1.5);
        edge = Math.max(0, Math.min(1, edge));
        edge = edge * edge;

        // strong diagonal fabric
        var px = x * hx + y * hy;
        var py = x * hx2 + y * hy2;
        var hatch = 0.5 + 0.5 * Math.sin(px * 1.35) * Math.sin(py * 1.5 + t * 0.5);
        var fine = 0.5 + 0.5 * Math.sin((x + y) * 1.05) * Math.sin((x - y) * 1.25);
        var tex = 0.35 + 0.65 * (hatch * 0.65 + fine * 0.35);

        // bright silver fabric like video
        var base = 200 + tex * 50;
        var r = base;
        var g = base * 0.97;
        var b = base * 1.03;

        if (edge > 0.04) {
          var e = edge * edge;
          var fr = colorAt(SOFT, fringePhase + nx * 2.5 + ny * 1.5);
          r = r * (1 - e * 0.65) + fr[0] * e;
          g = g * (1 - e * 0.55) + fr[1] * e;
          b = b * (1 - e * 0.4) + fr[2] * e * 1.1;
          r = Math.min(255, r + e * 55);
          b = Math.min(255, b + e * 50);
        }

        // high visibility alpha
        var alpha = m * (0.72 + tex * 0.28) * (1 - scrollDark * 0.45);
        alpha *= 0.85 + 0.15 * edge;

        data[i] = Math.min(255, r);
        data[i + 1] = Math.min(255, g);
        data[i + 2] = Math.min(255, b);
        data[i + 3] = Math.min(255, alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function drawSiteLed(dt) {
    aCtx.clearRect(0, 0, W, H);
    if (reduced) {
      aCtx.globalCompositeOperation = 'lighter';
      softCorners(0.18);
      aCtx.globalCompositeOperation = 'source-over';
      return;
    }

    time += dt * 0.6;
    huePhase += dt * 0.18;

    renderLedBlob(time);

    aCtx.save();
    aCtx.imageSmoothingEnabled = true;
    aCtx.imageSmoothingQuality = 'high';
    aCtx.globalCompositeOperation = 'source-over';
    aCtx.drawImage(off, 0, 0, W, H);

    // glow pass for holographic feel
    aCtx.globalCompositeOperation = 'lighter';
    aCtx.globalAlpha = 0.35;
    aCtx.filter = isTouch ? 'none' : 'blur(12px)';
    aCtx.drawImage(off, 0, 0, W, H);
    aCtx.filter = 'none';
    aCtx.globalAlpha = 0.15;
    aCtx.filter = isTouch ? 'none' : 'blur(28px)';
    aCtx.drawImage(off, 0, 0, W, H);
    aCtx.filter = 'none';
    aCtx.globalAlpha = 1;
    aCtx.globalCompositeOperation = 'source-over';
    aCtx.restore();
  }

  function softCorners(strength) {
    var corners = [[0, 0], [W, 0], [W, H], [0, H]];
    var minDim = Math.min(W, H);
    for (var c = 0; c < 4; c++) {
      var col = colorAt(SOFT, huePhase + c * 1.5);
      var r = minDim * 0.55;
      var g = aCtx.createRadialGradient(corners[c][0], corners[c][1], 0, corners[c][0], corners[c][1], r);
      g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + strength + ')');
      g.addColorStop(1, 'transparent');
      aCtx.fillStyle = g;
      aCtx.fillRect(corners[c][0] - r, corners[c][1] - r, r * 2, r * 2);
    }
  }

  function drawNaiEdges(dt) {
    aCtx.clearRect(0, 0, W, H);
    if (reduced) {
      aCtx.globalCompositeOperation = 'lighter';
      softCorners(0.2);
      aCtx.globalCompositeOperation = 'source-over';
      return;
    }

    time += dt * 0.55;
    huePhase += dt * 0.2;

    aCtx.globalCompositeOperation = 'lighter';
    var minDim = Math.min(W, H);

    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.t += b.speed * dt * 0.11;
      b.colShift += dt * 0.1;
      b.pulse += dt * (0.6 + b.speed * 3);
      var p = perimeterPoint(b.t);
      var inset = minDim * 0.008;
      var cx = Math.max(inset, Math.min(W - inset, p.x));
      var cy = Math.max(inset, Math.min(H - inset, p.y));
      var col = colorAt(SOFT, b.colIndex + b.colShift);
      var pulse = 0.8 + 0.2 * Math.sin(b.pulse);
      var radius = minDim * b.size * pulse * 1.05;
      var alpha = b.intensity * (isTouch ? 0.55 : 0.75);
      var grd = aCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')');
      grd.addColorStop(0.4, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha * 0.3 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    softCorners(0.18);
    aCtx.globalCompositeOperation = 'source-over';
  }

  function updateScrollVeil() {
    if (!veil) return;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    scrollDark = Math.min(0.9, (y / maxScroll) * 0.95 + (y > 60 ? 0.08 : 0));
    veil.style.opacity = String(0.12 + scrollDark * 0.9);
  }

  function onMove(e) {
    mouse.tx = e.clientX; mouse.ty = e.clientY;
    if (cursorEl) cursorEl.classList.add('is-visible');
  }
  function onLeave() { if (cursorEl) cursorEl.classList.remove('is-visible'); }
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);
  window.addEventListener('scroll', updateScrollVeil, { passive: true });

  if (useCursor) {
    window.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      clicks.push({ x: e.clientX, y: e.clientY, t: 0, max: 0.6 });
    });
  }

  function updateCursor(dt) {
    if (!useCursor) return;
    var prevX = mouse.x, prevY = mouse.y;
    mouse.x = lerp(mouse.x, mouse.tx, 0.22);
    mouse.y = lerp(mouse.y, mouse.ty, 0.22);
    mouse.vx = mouse.x - prevX; mouse.vy = mouse.y - prevY;
    trail.push({ x: mouse.x, y: mouse.y, life: 1 });
    while (trail.length > MAX_TRAIL) trail.shift();
    for (var i = 0; i < trail.length; i++) trail[i].life *= 0.95;
    if (cursorEl) {
      var angle = Math.atan2(mouse.vy, mouse.vx) * (180 / Math.PI) * 0.1;
      angle = Math.max(-10, Math.min(10, angle));
      cursorEl.style.transform =
        'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%) rotate(' + angle + 'deg)';
      var c = colorAt(SOFT, huePhase * 0.4);
      cursorEl.style.filter =
        'drop-shadow(0 0 5px rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.9)) ' +
        'drop-shadow(0 0 12px rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.35))';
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
      tCtx.strokeStyle = 'rgba(255,210,100,' + a.life * 0.28 + ')';
      tCtx.lineWidth = 2 * a.life;
      tCtx.stroke();
    }
    for (var j = clicks.length - 1; j >= 0; j--) {
      var cl = clicks[j];
      cl.t += 0.016;
      if (cl.t > cl.max) { clicks.splice(j, 1); continue; }
      var p = cl.t / cl.max;
      tCtx.beginPath();
      tCtx.arc(cl.x, cl.y, 10 + p * 55, 0, Math.PI * 2);
      tCtx.strokeStyle = 'rgba(255,180,80,' + (1 - p) * 0.3 + ')';
      tCtx.lineWidth = 2 * (1 - p);
      tCtx.stroke();
    }
    tCtx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    if (now - lastFrame < FRAME_MS) {
      requestAnimationFrame(frame);
      return;
    }
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (aurora) {
      drawStars(now);
      if (isNai) drawNaiEdges(dt);
      else drawSiteLed(dt);
      updateCursor(dt);
      drawTrail();
    }
    requestAnimationFrame(frame);
  }

  function start() {
    ensureCanvases();
    ensureCursor();
    if (!aurora) { requestAnimationFrame(start); return; }
    mouse.x = mouse.tx = window.innerWidth / 2;
    mouse.y = mouse.ty = window.innerHeight / 2;
    resize();
    initEdgeBlobs();
    updateScrollVeil();
    window.addEventListener('resize', function () { resize(); initEdgeBlobs(); }, { passive: true });
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
