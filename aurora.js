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

  /* n.ai uses own soft CSS background + rainbow panel border — no LED canvas */
  if (isNai) {
    if (document.body) document.body.classList.add('page-nai');
    else document.addEventListener('DOMContentLoaded', function () {
      document.body.classList.add('page-nai');
    });
    return;
  }

  var useCursor = isIndex && !isTouch;

  var HUE = [
    [255, 200, 60],
    [255, 100, 160],
    [220, 40, 90],
    [150, 80, 255],
    [80, 120, 255],
    [40, 220, 180],
    [90, 255, 130],
  ];

  var aurora, starsC, trailC, veil, aCtx, sCtx, tCtx, cursorEl;
  var off, oCtx, oW = 0, oH = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, time = 0, huePhase = 0, scrollDark = 0;
  var MAX_TRAIL = 22;
  var lastFrame = 0;
  var TARGET_FPS = isTouch ? 28 : 40;
  var FRAME_MS = 1000 / TARGET_FPS;

  function makeCanvas(id) {
    var c = document.createElement('canvas');
    c.id = id;
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;border:0;outline:none;';
    document.body.prepend(c);
    return c;
  }

  function ensureCanvases() {
    if (aurora || !document.body) return;
    aurora = makeCanvas('aurora-canvas');
    aurora.style.zIndex = '-3';
    starsC = makeCanvas('stars-canvas');
    starsC.style.zIndex = '-2';
    if (useCursor) {
      trailC = makeCanvas('trail-canvas');
      trailC.style.zIndex = '9990';
    }
    aCtx = aurora.getContext('2d', { alpha: true });
    sCtx = starsC.getContext('2d', { alpha: true });
    if (trailC) tCtx = trailC.getContext('2d', { alpha: true });
    off = document.createElement('canvas');
    oCtx = off.getContext('2d', { alpha: true, willReadFrequently: true });

    veil = document.createElement('div');
    veil.id = 'scroll-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.prepend(veil);
  }

  function ensureCursor() {
    if (!useCursor || cursorEl || !document.body) return;
    document.body.classList.add('custom-cursor-on');
    cursorEl = document.createElement('div');
    cursorEl.id = 'custom-cursor';
    var img = document.createElement('img');
    img.src = 'cursor-logo.png';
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

    /* medium res for texture quality + speed */
    var scale = isTouch ? 0.22 : 0.32;
    oW = Math.max(160, Math.floor(W * scale));
    oH = Math.max(100, Math.floor(H * scale));
    off.width = oW;
    off.height = oH;
    initStars();
  }

  function initStars() {
    var count = Math.min(isTouch ? 28 : 55, Math.floor((W * H) / 22000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.15 + 0.25,
        a: Math.random() * 0.4 + 0.08,
        tw: Math.random() * Math.PI * 2,
        sp: 0.25 + Math.random() * 1.1,
      });
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function colorAt(idx) {
    var n = HUE.length;
    var i = ((idx % n) + n) % n;
    var j = (Math.floor(i) + 1) % n;
    var f = i - Math.floor(i);
    var c1 = HUE[Math.floor(i)], c2 = HUE[j];
    return [
      Math.round(lerp(c1[0], c2[0], f)),
      Math.round(lerp(c1[1], c2[1], f)),
      Math.round(lerp(c1[2], c2[2], f)),
    ];
  }

  function drawStars(now) {
    sCtx.clearRect(0, 0, W, H);
    var fade = 1 - scrollDark * 0.7;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.tw);
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(230,235,255,' + (s.a * tw * fade) + ')';
      sCtx.fill();
    }
  }

  /*
   * LED fabric blob — matches reference video:
   * dark void outside, bright silver diagonal-hatch fabric inside,
   * rainbow chromatic fringe only on the organic edge.
   */
  function renderFabric(t) {
    var w = oW, h = oH;
    if (!oCtx || !w) return;
    var img = oCtx.createImageData(w, h);
    var d = img.data;

    /* 4 moving centers → one organic mass */
    var c1x = 0.55 + 0.28 * Math.sin(t * 0.31);
    var c1y = 0.38 + 0.30 * Math.cos(t * 0.27);
    var c2x = 0.38 + 0.30 * Math.cos(t * 0.23 + 1.2);
    var c2y = 0.58 + 0.28 * Math.sin(t * 0.29 + 0.7);
    var c3x = 0.70 + 0.22 * Math.sin(t * 0.19 + 2.1);
    var c3y = 0.62 + 0.24 * Math.cos(t * 0.33 + 0.4);
    var c4x = 0.28 + 0.20 * Math.sin(t * 0.35 + 0.8);
    var c4y = 0.30 + 0.22 * Math.cos(t * 0.21 + 1.6);

    var r1 = 0.58 + 0.07 * Math.sin(t * 0.41);
    var r2 = 0.50 + 0.06 * Math.cos(t * 0.37);
    var r3 = 0.44 + 0.05 * Math.sin(t * 0.44 + 1);
    var r4 = 0.42 + 0.05 * Math.cos(t * 0.39 + 0.6);

    /* diagonal hatch directions */
    var a1 = 0.85 + t * 0.02;
    var hx = Math.cos(a1), hy = Math.sin(a1);
    var a2 = -0.55 + t * 0.015;
    var hx2 = Math.cos(a2), hy2 = Math.sin(a2);
    var fringe = t * 0.45;

    for (var y = 0; y < h; y++) {
      var ny = y / h;
      for (var x = 0; x < w; x++) {
        var nx = x / w;
        var i = (y * w + x) * 4;

        var dx1 = (nx - c1x) / r1, dy1 = (ny - c1y) / r1;
        var dx2 = (nx - c2x) / r2, dy2 = (ny - c2y) / r2;
        var dx3 = (nx - c3x) / r3, dy3 = (ny - c3y) / r3;
        var dx4 = (nx - c4x) / r4, dy4 = (ny - c4y) / r4;

        var field =
          1.2 / (dx1 * dx1 + dy1 * dy1 + 0.0006) +
          1.05 / (dx2 * dx2 + dy2 * dy2 + 0.0006) +
          0.95 / (dx3 * dx3 + dy3 * dy3 + 0.0006) +
          0.9 / (dx4 * dx4 + dy4 * dy4 + 0.0006);

        /* lower threshold → larger visible area like video */
        var thr = 1.35;
        var edgeBand = 0.85;
        var mask = (field - thr) / edgeBand;

        if (mask < -1.2) {
          d[i + 3] = 0;
          continue;
        }

        var m = Math.max(0, Math.min(1, (mask + 1.2) / 2.2));
        m = m * m * (3 - 2 * m); /* smoothstep */

        /* edge strength for rainbow fringe */
        var edge = 1 - Math.min(1, Math.abs(mask) / 1.1);
        edge = Math.max(0, edge);
        edge = edge * edge;

        /* fabric hatch — diagonal moiré */
        var p1 = x * hx + y * hy;
        var p2 = x * hx2 + y * hy2;
        var hatch = 0.5 + 0.5 * Math.sin(p1 * 1.4) * Math.sin(p2 * 1.55 + t * 0.55);
        var fine = 0.5 + 0.5 * Math.sin((x + y) * 1.1) * Math.sin((x - y) * 1.3);
        var tex = 0.32 + 0.68 * (hatch * 0.62 + fine * 0.38);

        /* bright silver body like video */
        var base = 185 + tex * 65;
        var rr = base;
        var gg = base * 0.96;
        var bb = base * 1.05;

        if (edge > 0.03) {
          var e = edge * edge;
          var col = colorAt(fringe + nx * 2.8 + ny * 1.6);
          rr = rr * (1 - e * 0.7) + col[0] * e;
          gg = gg * (1 - e * 0.55) + col[1] * e;
          bb = bb * (1 - e * 0.35) + col[2] * e * 1.15;
          rr = Math.min(255, rr + e * 60);
          bb = Math.min(255, bb + e * 55);
        }

        /* high visibility; darken only when scrolled */
        var alpha = m * (0.78 + tex * 0.22) * (1 - scrollDark * 0.55);
        alpha = Math.min(1, alpha * (0.9 + edge * 0.2));

        d[i] = rr | 0;
        d[i + 1] = gg | 0;
        d[i + 2] = bb | 0;
        d[i + 3] = (alpha * 255) | 0;
      }
    }
    oCtx.putImageData(img, 0, 0);
  }

  function drawLed(dt) {
    aCtx.clearRect(0, 0, W, H);
    if (reduced) {
      /* static soft corner glow fallback */
      aCtx.globalCompositeOperation = 'lighter';
      softCorner(0, 0, 0.2);
      softCorner(W, 0, 0.15);
      softCorner(W, H, 0.18);
      softCorner(0, H, 0.16);
      aCtx.globalCompositeOperation = 'source-over';
      return;
    }

    time += dt * 0.55;
    huePhase += dt * 0.16;

    renderFabric(time);

    aCtx.save();
    aCtx.imageSmoothingEnabled = true;
    aCtx.imageSmoothingQuality = 'high';
    aCtx.globalCompositeOperation = 'source-over';
    aCtx.drawImage(off, 0, 0, W, H);

    /* holographic glow pass */
    aCtx.globalCompositeOperation = 'lighter';
    aCtx.globalAlpha = 0.32;
    if (!isTouch) aCtx.filter = 'blur(10px)';
    aCtx.drawImage(off, 0, 0, W, H);
    aCtx.filter = 'none';
    aCtx.globalAlpha = 0.12;
    if (!isTouch) aCtx.filter = 'blur(24px)';
    aCtx.drawImage(off, 0, 0, W, H);
    aCtx.filter = 'none';
    aCtx.globalAlpha = 1;
    aCtx.globalCompositeOperation = 'source-over';
    aCtx.restore();
  }

  function softCorner(cx, cy, strength) {
    var col = colorAt(huePhase + cx * 0.001 + cy * 0.001);
    var r = Math.min(W, H) * 0.5;
    var g = aCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + strength + ')');
    g.addColorStop(1, 'transparent');
    aCtx.fillStyle = g;
    aCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  function updateScrollVeil() {
    if (!veil) return;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    scrollDark = Math.min(0.9, (y / maxScroll) * 0.95);
    /* 0 at top → ~0.9 at bottom */
    veil.style.opacity = String(0.05 + scrollDark * 0.92);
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
      clicks.push({ x: e.clientX, y: e.clientY, t: 0, max: 0.55 });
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
    for (var i = 0; i < trail.length; i++) trail[i].life *= 0.94;
    if (cursorEl) {
      var angle = Math.atan2(mouse.vy, mouse.vx) * (180 / Math.PI) * 0.1;
      angle = Math.max(-10, Math.min(10, angle));
      cursorEl.style.transform =
        'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%) rotate(' + angle + 'deg)';
      var c = colorAt(huePhase * 0.4);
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
      tCtx.arc(cl.x, cl.y, 10 + p * 50, 0, Math.PI * 2);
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
      drawLed(dt);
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
    updateScrollVeil();
    window.addEventListener('resize', resize, { passive: true });
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
