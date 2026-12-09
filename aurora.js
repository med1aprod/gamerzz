(function () {
  'use strict';

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  var path = (location.pathname || '').toLowerCase();
  var isIndex =
    path.endsWith('/') || path.endsWith('/index.html') ||
    path.split('/').pop() === '' || path.split('/').pop() === 'index.html';
  var isNai = path.indexOf('intelligence') !== -1 || path.indexOf('/m/nexus') !== -1;
  var useCursor = isIndex && !isTouch;

  // n.ai: only mark body, no site LED
  if (isNai) {
    function mark() {
      if (document.body) document.body.classList.add('page-nai');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark);
    else mark();
    return;
  }

  var SOFT = [
    [120, 255, 220], [180, 140, 255], [255, 130, 200],
    [255, 210, 100], [100, 180, 255], [255, 100, 140], [90, 255, 160]
  ];

  var aurora, starsC, trailC, veil, aCtx, sCtx, tCtx, cursorEl;
  var off, oCtx, oW = 0, oH = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  var trail = [], clicks = [], stars = [];
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, time = 0, huePhase = 0, scrollDark = 0;
  var lastFrame = 0, FRAME_MS = 1000 / (isTouch ? 28 : 40);

  function makeCanvas(id) {
    var c = document.createElement('canvas');
    c.id = id;
    c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    return c;
  }

  function ensure() {
    if (aurora || !document.body) return;
    aurora = makeCanvas('aurora-canvas');
    starsC = makeCanvas('stars-canvas');
    if (useCursor) trailC = makeCanvas('trail-canvas');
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
    // higher res buffer for fabric detail
    var scale = isTouch ? 0.28 : 0.34;
    oW = Math.max(160, Math.floor(W * scale));
    oH = Math.max(90, Math.floor(H * scale));
    off.width = oW;
    off.height = oH;
    stars = [];
    var n = Math.min(isTouch ? 35 : 70, Math.floor((W * H) / 18000));
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.2 + 0.25,
        a: Math.random() * 0.4 + 0.08,
        tw: Math.random() * 6.28, sp: 0.25 + Math.random()
      });
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function colorAt(idx) {
    var n = SOFT.length;
    var i = ((idx % n) + n) % n;
    var j = (Math.floor(i) + 1) % n;
    var f = i - Math.floor(i);
    var c1 = SOFT[Math.floor(i)], c2 = SOFT[j];
    return [Math.round(lerp(c1[0], c2[0], f)), Math.round(lerp(c1[1], c2[1], f)), Math.round(lerp(c1[2], c2[2], f))];
  }

  /*
    Video-accurate LED:
    - mostly black void
    - ONE organic silver fabric mass
    - fine diagonal hatch
    - rainbow chromatic fringe only on silhouette edge
  */
  function renderBlob(t) {
    var w = oW, h = oH;
    if (!oCtx || !w) return;
    var img = oCtx.createImageData(w, h);
    var data = img.data;

    // drive one coherent mass around the frame (like the video loop)
    var ang = t * 0.35;
    var cx = 0.5 + 0.38 * Math.sin(ang);
    var cy = 0.5 + 0.38 * Math.cos(ang * 0.85);
    var cx2 = 0.5 + 0.32 * Math.cos(ang * 0.7 + 1.2);
    var cy2 = 0.5 + 0.32 * Math.sin(ang * 0.9 + 0.4);

    var R = 0.62 + 0.08 * Math.sin(t * 0.5);
    var R2 = 0.48 + 0.06 * Math.cos(t * 0.4);

    // hatch direction (diagonal like fabric)
    var hx = 0.707, hy = 0.707;
    var hx2 = -0.5, hy2 = 0.866;

    for (var y = 0; y < h; y++) {
      var ny = (y + 0.5) / h;
      for (var x = 0; x < w; x++) {
        var nx = (x + 0.5) / w;
        var i = (y * w + x) * 4;

        var dx1 = (nx - cx) / R, dy1 = (ny - cy) / R;
        var dx2 = (nx - cx2) / R2, dy2 = (ny - cy2) / R2;
        // soft union of two ellipses → organic blob
        var f1 = 1 - (dx1 * dx1 + dy1 * dy1);
        var f2 = 1 - (dx2 * dx2 + dy2 * dy2);
        var field = Math.max(f1, f2);
        // smooth blend
        if (f1 > 0 && f2 > 0) field = f1 + f2 - f1 * f2 * 0.5;

        // edge band for fringe
        var edgeDist = field; // >0 inside
        if (edgeDist < -0.15) {
          data[i + 3] = 0;
          continue;
        }

        var inside = Math.max(0, Math.min(1, edgeDist / 0.35));
        inside = inside * inside * (3 - 2 * inside);

        // edge factor peaks near boundary
        var edge = 1 - Math.abs(edgeDist / 0.28);
        edge = Math.max(0, Math.min(1, edge));
        edge = edge * edge;

        // fine diagonal fabric (dense, like LED mesh)
        var p1 = x * hx + y * hy;
        var p2 = x * hx2 + y * hy2;
        var hatch = Math.sin(p1 * 2.4) * Math.sin(p2 * 2.8 + t * 0.3);
        var grid = Math.sin((x + y) * 1.6) * Math.sin((x - y) * 1.9);
        var tex = 0.55 + 0.45 * (0.65 * hatch + 0.35 * grid);

        // silver-white fabric base (video look)
        var lum = 170 + tex * 70;
        var r = lum, g = lum * 0.98, b = lum * 1.04;

        // chromatic fringe
        if (edge > 0.08) {
          var e = edge;
          var fr = colorAt(huePhase + nx * 3 + t * 0.2);
          r = r * (1 - e * 0.7) + fr[0] * e;
          g = g * (1 - e * 0.55) + fr[1] * e;
          b = b * (1 - e * 0.4) + fr[2] * e;
          r = Math.min(255, r + e * 60);
          b = Math.min(255, b + e * 55);
        }

        // strong alpha so effect is visible
        var a = inside * (0.78 + tex * 0.22) * (1 - scrollDark * 0.4);
        a *= 0.9 + 0.1 * edge;

        data[i] = Math.min(255, r | 0);
        data[i + 1] = Math.min(255, g | 0);
        data[i + 2] = Math.min(255, b | 0);
        data[i + 3] = Math.min(255, (a * 255) | 0);
      }
    }
    oCtx.putImageData(img, 0, 0);
  }

  function draw(dt, now) {
    aCtx.clearRect(0, 0, W, H);
    sCtx.clearRect(0, 0, W, H);

    // stars
    var fade = 1 - scrollDark * 0.6;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.5 + 0.5 * Math.sin(now * 0.001 * s.sp + s.tw);
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(230,235,255,' + (s.a * tw * fade) + ')';
      sCtx.fill();
    }

    if (reduced) return;

    time += dt * 0.55;
    huePhase += dt * 0.2;

    renderBlob(time);

    aCtx.imageSmoothingEnabled = true;
    aCtx.imageSmoothingQuality = 'high';
    aCtx.drawImage(off, 0, 0, W, H);

    // soft holographic bloom
    aCtx.globalCompositeOperation = 'lighter';
    aCtx.globalAlpha = 0.28;
    if (!isTouch) aCtx.filter = 'blur(14px)';
    aCtx.drawImage(off, 0, 0, W, H);
    aCtx.filter = 'none';
    aCtx.globalAlpha = 1;
    aCtx.globalCompositeOperation = 'source-over';
  }

  function updateScroll() {
    if (!veil) return;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var y = window.scrollY || 0;
    scrollDark = Math.min(0.9, (y / max) * 0.95 + (y > 50 ? 0.08 : 0));
    veil.style.opacity = String(0.15 + scrollDark * 0.9);
  }

  function onMove(e) {
    mouse.tx = e.clientX; mouse.ty = e.clientY;
    if (cursorEl) cursorEl.classList.add('is-visible');
  }
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseleave', function () {
    if (cursorEl) cursorEl.classList.remove('is-visible');
  });
  window.addEventListener('scroll', updateScroll, { passive: true });

  if (useCursor) {
    window.addEventListener('pointerdown', function (e) {
      if (e.button === 0) clicks.push({ x: e.clientX, y: e.clientY, t: 0 });
    });
  }

  function updateCursor(dt) {
    if (!useCursor) return;
    var px = mouse.x, py = mouse.y;
    mouse.x = lerp(mouse.x, mouse.tx, 0.22);
    mouse.y = lerp(mouse.y, mouse.ty, 0.22);
    mouse.vx = mouse.x - px; mouse.vy = mouse.y - py;
    trail.push({ x: mouse.x, y: mouse.y, life: 1 });
    while (trail.length > 22) trail.shift();
    for (var i = 0; i < trail.length; i++) trail[i].life *= 0.94;
    if (cursorEl) {
      cursorEl.style.transform = 'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%)';
      var c = colorAt(huePhase);
      cursorEl.style.filter = 'drop-shadow(0 0 6px rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.85))';
    }
    if (tCtx) {
      tCtx.clearRect(0, 0, W, H);
      tCtx.globalCompositeOperation = 'lighter';
      for (var j = 1; j < trail.length; j++) {
        var a = trail[j - 1], b = trail[j];
        if (a.life < 0.05) continue;
        tCtx.beginPath();
        tCtx.moveTo(a.x, a.y);
        tCtx.lineTo(b.x, b.y);
        tCtx.strokeStyle = 'rgba(255,210,100,' + a.life * 0.25 + ')';
        tCtx.lineWidth = 2 * a.life;
        tCtx.stroke();
      }
      for (var k = clicks.length - 1; k >= 0; k--) {
        var cl = clicks[k];
        cl.t += dt;
        if (cl.t > 0.55) { clicks.splice(k, 1); continue; }
        var p = cl.t / 0.55;
        tCtx.beginPath();
        tCtx.arc(cl.x, cl.y, 8 + p * 50, 0, Math.PI * 2);
        tCtx.strokeStyle = 'rgba(255,180,80,' + (1 - p) * 0.3 + ')';
        tCtx.lineWidth = 2 * (1 - p);
        tCtx.stroke();
      }
      tCtx.globalCompositeOperation = 'source-over';
    }
  }

  function frame(now) {
    if (now - lastFrame < FRAME_MS) {
      requestAnimationFrame(frame);
      return;
    }
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (aurora) {
      draw(dt, now);
      updateCursor(dt);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    ensure();
    ensureCursor();
    if (!aurora) { requestAnimationFrame(start); return; }
    mouse.x = mouse.tx = window.innerWidth / 2;
    mouse.y = mouse.ty = window.innerHeight / 2;
    resize();
    updateScroll();
    window.addEventListener('resize', resize, { passive: true });
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
