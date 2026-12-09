(function () {
  'use strict';

  /*
    SITE  → full-screen LED / moiré (first video)
            textured organic edges + chromatic fringe, multi-color
            + scroll darkening (lower = darker)
    n.ai  → soft rainbow corner/edge glow (second video) + light LED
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
    [80, 220, 255],
    [180, 120, 255],
    [255, 120, 200],
    [255, 200, 90],
    [100, 255, 170],
    [255, 90, 120],
    [120, 160, 255],
  ];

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
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [], blobs = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, huePhase = 0;
  var MAX_TRAIL = 28;
  var speedMul = 1;
  var speedTimer = 0;
  var time = 0;
  var scrollDark = 0;
  var ledOff = null, ledCtx = null, ledW = 0, ledH = 0;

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
    ledOff = document.createElement('canvas');
    ledCtx = ledOff.getContext('2d', { alpha: true });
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
    ledW = Math.max(140, Math.floor(W * (isTouch ? 0.26 : 0.4)));
    ledH = Math.max(80, Math.floor(H * (isTouch ? 0.26 : 0.4)));
    ledOff.width = ledW;
    ledOff.height = ledH;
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
    var n = isTouch ? 5 : 7;
    for (var i = 0; i < n; i++) {
      blobs.push({
        t: i / n + Math.random() * 0.04,
        speed: 0.012 + Math.random() * 0.03,
        size: 0.35 + Math.random() * 0.35,
        colIndex: i % SOFT.length,
        colShift: Math.random() * SOFT.length,
        pulse: Math.random() * Math.PI * 2,
        intensity: 0.3 + Math.random() * 0.3,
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

  function colorAt(palette, idx) {
    var P = palette || COLORS;
    var i = ((idx % P.length) + P.length) % P.length;
    var j = (Math.floor(i) + 1) % P.length;
    var f = i - Math.floor(i);
    var c1 = P[Math.floor(i)];
    var c2 = P[j];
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

  /* ═══ SITE: full LED moiré (video 1) ═══ */
  function renderLedField(t) {
    var ctx = ledCtx;
    var w = ledW, h = ledH;
    ctx.clearRect(0, 0, w, h);
    var img = ctx.createImageData(w, h);
    var data = img.data;

    var t1 = t * 0.55, t2 = t * 0.38, t3 = t * 0.72;
    var colA = colorAt(COLORS, huePhase * 0.3);
    var colB = colorAt(COLORS, huePhase * 0.3 + 2.3);
    var colC = colorAt(COLORS, huePhase * 0.3 + 4.2);
    // cover more of the screen — full field feel
    var reach = isTouch ? 0.48 : 0.55;

    for (var y = 0; y < h; y++) {
      var ny = y / h;
      var waveL =
        0.55 * Math.sin(ny * 6.2 + t1) +
        0.28 * Math.sin(ny * 13.5 - t2 * 1.3) +
        0.18 * Math.sin(ny * 3.1 + t3) +
        0.12 * Math.sin(ny * 22 + t1 * 2.1);
      var waveR =
        0.55 * Math.sin(ny * 5.7 - t1 * 0.9) +
        0.3 * Math.sin(ny * 12.2 + t2) +
        0.16 * Math.sin(ny * 2.8 - t3 * 1.1) +
        0.12 * Math.sin(ny * 19 - t2 * 1.7);
      // also top/bottom organic coverage
      var waveT =
        0.4 * Math.sin(ny * 0 + t1) + 0.25 * Math.sin(t2 + ny * 8);

      var edgeL = (0.02 + (waveL * 0.5 + 0.5) * reach) * w;
      var edgeR = w - (0.02 + (waveR * 0.5 + 0.5) * reach) * w;

      var rMix = Math.round(colA[0] * (1 - ny) + colB[0] * ny);
      var gMix = Math.round(colA[1] * (1 - ny) + colC[1] * ny);
      var bMix = Math.round(colB[2] * (1 - ny) + colA[2] * ny);

      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        var dL = edgeL - x;
        var dR = x - edgeR;
        var d = Math.max(dL, dR);

        // also fill more toward center with weaker field
        var nx = x / w;
        var centerDist = Math.abs(nx - 0.5) * 2; // 0 center, 1 edge
        var field = Math.pow(centerDist, 1.15);

        if (d < -12 && field < 0.35) {
          data[i + 3] = 0;
          continue;
        }

        var depth = Math.max(0, d);
        var fringe = Math.exp(-Math.abs(d) * 0.32) * 1.15;
        var inside = d > 0 ? Math.min(1, depth / (w * 0.14)) : 0;
        inside = Math.max(inside, field * 0.45);

        var hatch =
          Math.sin((x * 0.85 + y * 1.15) * 1.8 + t1 * 2) *
          Math.sin((x * 1.1 - y * 0.7) * 2.4 - t2 * 1.5);
        var mesh = 0.55 + 0.45 * hatch;
        var grid =
          0.5 +
          0.5 * Math.sin(x * 0.55 + y * 0.55 + t3) * Math.sin(x * 0.35 - y * 0.9);
        var tex = mesh * 0.65 + grid * 0.35;

        var r = rMix, g = gMix, b = bMix;
        if (fringe > 0.05) {
          r = Math.min(255, r + fringe * 90);
          g = Math.min(255, g + fringe * 40);
          b = Math.min(255, b + fringe * 110);
          r = Math.min(255, r + Math.sin(t1 + ny * 4) * fringe * 40);
          b = Math.min(255, b + Math.cos(t2 + ny * 3) * fringe * 35);
        }

        var alphaIn = inside * tex * 0.5;
        var alphaEdge = fringe * 0.8;
        var a = Math.min(1, alphaIn + alphaEdge) * 255 * (1 - scrollDark * 0.25);
        var boost = 0.7 + 0.3 * fringe + 0.25 * tex;
        data[i] = Math.min(255, r * boost);
        data[i + 1] = Math.min(255, g * boost);
        data[i + 2] = Math.min(255, b * boost);
        data[i + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (!isTouch) {
      ctx.globalAlpha = 0.32;
      ctx.filter = 'blur(1.1px)';
      ctx.drawImage(ledOff, 0, 0);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
    }
  }

  function drawSiteLed(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    // soft center dark so text stays readable
    var vg = aCtx.createRadialGradient(
      W * 0.5, H * 0.4, Math.min(W, H) * 0.08,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.7
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.5, 'rgba(0,0,0,0.12)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    aCtx.fillStyle = vg;
    aCtx.fillRect(0, 0, W, H);

    if (reduced) {
      aCtx.globalCompositeOperation = 'lighter';
      renderLedField(time);
      aCtx.globalAlpha = 0.35;
      aCtx.drawImage(ledOff, 0, 0, W, H);
      aCtx.globalAlpha = 1;
      aCtx.globalCompositeOperation = 'source-over';
      return;
    }

    speedTimer -= dt;
    if (speedTimer <= 0) {
      speedMul = 0.5 + Math.random() * 1.4;
      speedTimer = 1.8 + Math.random() * 4;
    }
    time += dt * speedMul;
    huePhase += dt;

    renderLedField(time);
    aCtx.save();
    aCtx.globalCompositeOperation = 'lighter';
    aCtx.imageSmoothingEnabled = true;
    aCtx.drawImage(ledOff, 0, 0, W, H);
    aCtx.restore();
  }

  /* ═══ n.ai: soft edge glow (video 2) ═══ */
  function drawNaiSoft(now, dt) {
    aCtx.clearRect(0, 0, W, H);

    var vg = aCtx.createRadialGradient(
      W * 0.5, H * 0.45, Math.min(W, H) * 0.15,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.78
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.38)');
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

    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      b.t += b.speed * speedMul * dt * 0.11;
      b.colShift += dt * 0.1 * speedMul;
      b.pulse += dt * (0.6 + b.speed * 4);

      var p = perimeterPoint(b.t);
      var inset = minDim * 0.015;
      var cx = Math.max(inset, Math.min(W - inset, p.x));
      var cy = Math.max(inset, Math.min(H - inset, p.y));
      var col = colorAt(SOFT, b.colIndex + b.colShift);
      var pulse = 0.8 + 0.2 * Math.sin(b.pulse);
      var radius = minDim * b.size * pulse * 0.95;
      var alpha = b.intensity * (isTouch ? 0.5 : 0.7);

      var grd = aCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')');
      grd.addColorStop(0.4, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha * 0.28 + ')');
      grd.addColorStop(1, 'transparent');
      aCtx.fillStyle = grd;
      aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    softCorners(0.14);

    // light LED near edges
    if (!isTouch) {
      renderLedField(time * 0.65);
      aCtx.globalAlpha = 0.28;
      aCtx.drawImage(ledOff, 0, 0, W, H);
      aCtx.globalAlpha = 1;
    }

    aCtx.globalCompositeOperation = 'source-over';
  }

  function softCorners(strength) {
    aCtx.globalCompositeOperation = 'lighter';
    var corners = [[0, 0], [W, 0], [W, H], [0, H]];
    var minDim = Math.min(W, H);
    for (var c = 0; c < 4; c++) {
      var col = colorAt(SOFT, huePhase + c * 1.6);
      var r = minDim * 0.55;
      var g = aCtx.createRadialGradient(corners[c][0], corners[c][1], 0, corners[c][0], corners[c][1], r);
      g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + strength + ')');
      g.addColorStop(1, 'transparent');
      aCtx.fillStyle = g;
      aCtx.fillRect(corners[c][0] - r, corners[c][1] - r, r * 2, r * 2);
    }
    aCtx.globalCompositeOperation = 'source-over';
  }

  function updateScrollVeil() {
    if (!veil) return;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    scrollDark = Math.min(0.7, (y / maxScroll) * 0.85 + (y > 40 ? 0.08 : 0));
    veil.style.opacity = String(0.12 + scrollDark * 0.88);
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
      var c = colorAt(COLORS, huePhase * 0.4);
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
      if (isNai) drawNaiSoft(now, dt);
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
    updateScrollVeil();
    window.addEventListener('resize', function () { resize(); initBlobs(); }, { passive: true });
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
