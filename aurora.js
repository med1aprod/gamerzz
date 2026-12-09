(function () {
  'use strict';

  var path = (location.pathname || '').toLowerCase();
  var isIndex =
    path.endsWith('/') || path.endsWith('/index.html') ||
    path.split('/').pop() === '' || path.split('/').pop() === 'index.html';
  var isNai = path.indexOf('intelligence') !== -1 || path.indexOf('/m/nexus') !== -1;
  var isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isNai) {
    var mark = function () { if (document.body) document.body.classList.add('page-nai'); };
    if (document.body) mark();
    else document.addEventListener('DOMContentLoaded', mark);
    return;
  }

  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var t0 = 0, last = 0;
  var FPS = isTouch ? 28 : 40;
  var FRAME = 1000 / FPS;
  var mouse = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4 };
  var sparks = [];

  function ensure() {
    if (canvas || !document.body) return;
    canvas = document.createElement('canvas');
    canvas.id = 'led-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    ctx = canvas.getContext('2d', { alpha: false });
    if (!document.getElementById('scroll-veil')) {
      var v = document.createElement('div');
      v.id = 'scroll-veil';
      v.setAttribute('aria-hidden', 'true');
      document.body.prepend(v);
    }
  }

  function resize() {
    if (!canvas) return;
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var n = isTouch ? 60 : 110;
    sparks = [];
    for (var i = 0; i < n; i++) {
      sparks.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: 0.3 + Math.random() * 0.7,
        s: 0.6 + Math.random() * 1.8,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.2,
        kind: Math.random() < 0.35 ? 'amber' : (Math.random() < 0.5 ? 'indigo' : 'cyan')
      });
    }
  }

  function blob(cx, cy, r, rgba0, rgba1) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba0);
    g.addColorStop(1, rgba1);
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;

    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;

    ctx.fillStyle = '#06050d';
    ctx.fillRect(0, 0, W, H);

    var baseG = ctx.createLinearGradient(0, 0, W, H);
    baseG.addColorStop(0, 'rgba(20,16,40,0.55)');
    baseG.addColorStop(0.5, 'rgba(8,6,18,0.2)');
    baseG.addColorStop(1, 'rgba(18,12,28,0.5)');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, W, H);

    var mx = mouse.x * W;
    var my = mouse.y * H;

    blob(
      W * 0.28 + Math.sin(t * 0.17) * 40 + (mx - W * 0.5) * 0.04,
      H * 0.3 + Math.cos(t * 0.14) * 30 + (my - H * 0.5) * 0.03,
      Math.min(W, H) * 0.55,
      'rgba(72, 55, 200, 0.22)',
      'rgba(72, 55, 200, 0)'
    );
    blob(
      W * 0.72 + Math.cos(t * 0.13) * 50 + (mx - W * 0.5) * 0.03,
      H * 0.38 + Math.sin(t * 0.11) * 35,
      Math.min(W, H) * 0.5,
      'rgba(255, 150, 55, 0.16)',
      'rgba(255, 150, 55, 0)'
    );
    blob(
      W * 0.5 + Math.sin(t * 0.09) * 30,
      H * 0.72 + Math.cos(t * 0.12) * 25,
      Math.min(W, H) * 0.48,
      'rgba(40, 200, 190, 0.12)',
      'rgba(40, 200, 190, 0)'
    );
    blob(
      W * 0.15 + Math.sin(t * 0.2) * 20,
      H * 0.65,
      Math.min(W, H) * 0.35,
      'rgba(180, 70, 160, 0.1)',
      'rgba(180, 70, 160, 0)'
    );

    var cx = W * 0.5 + Math.sin(t * 0.15) * 18 + (mx - W * 0.5) * 0.06;
    var cy = H * 0.42 + Math.cos(t * 0.12) * 14 + (my - H * 0.5) * 0.05;
    var R = Math.min(W, H) * (0.26 + 0.02 * Math.sin(t * 0.4));

    blob(cx, cy, R * 1.6, 'rgba(100, 90, 180, 0.1)', 'rgba(0,0,0,0)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.06);
    for (var k = 0; k < 6; k++) {
      var ang = (k / 6) * Math.PI * 2 + t * 0.2;
      var rx = R * (0.5 + 0.22 * Math.sin(t * 0.5 + k * 1.1));
      var ry = R * (0.38 + 0.2 * Math.cos(t * 0.45 + k * 0.9));
      var ox = Math.cos(ang) * R * 0.18;
      var oy = Math.sin(ang) * R * 0.14;
      var lg = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(rx, ry));
      lg.addColorStop(0, 'rgba(70, 62, 100, 0.55)');
      lg.addColorStop(0.45, 'rgba(30, 26, 48, 0.35)');
      lg.addColorStop(1, 'rgba(10, 8, 20, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rx, ry, ang * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    var hi = ctx.createRadialGradient(-R * 0.28, -R * 0.32, 0, 0, 0, R * 0.85);
    hi.addColorStop(0, 'rgba(220, 210, 255, 0.18)');
    hi.addColorStop(0.3, 'rgba(140, 130, 200, 0.06)');
    hi.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (var i = 0; i < sparks.length; i++) {
      var p = sparks[i];
      p.x += Math.sin(t * p.sp + p.ph) * 0.15 * p.z;
      p.y += Math.cos(t * p.sp * 0.8 + p.ph) * 0.12 * p.z;
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20;
      if (p.y > H + 20) p.y = -20;

      var bri = 0.15 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.sp * 1.5 + p.ph));
      var col =
        p.kind === 'amber' ? [255, 170, 70] :
        p.kind === 'cyan' ? [80, 230, 220] :
        [140, 120, 255];

      var sz = p.s * p.z;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + bri.toFixed(3) + ')';
      ctx.fill();

      if (bri > 0.5) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (bri * 0.12).toFixed(3) + ')';
        ctx.fill();
      }
    }

    var vig = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.2, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function frame(now) {
    if (now - last >= FRAME) {
      last = now;
      if (!reduced) draw(now);
    }
    requestAnimationFrame(frame);
  }

  var cursorEl, trailC, tCtx, cMouse = { x: 0, y: 0, tx: 0, ty: 0 }, trail = [];
  var useCursor = isIndex && !isTouch;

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
    trailC = document.createElement('canvas');
    trailC.id = 'trail-canvas';
    document.body.prepend(trailC);
    tCtx = trailC.getContext('2d');
    function rs() {
      var d = Math.min(devicePixelRatio || 1, 2);
      trailC.width = Math.floor(W * d);
      trailC.height = Math.floor(H * d);
      trailC.style.width = W + 'px';
      trailC.style.height = H + 'px';
      tCtx.setTransform(d, 0, 0, d, 0, 0);
    }
    rs();
    window.addEventListener('resize', rs, { passive: true });
    window.addEventListener('pointermove', function (e) {
      cMouse.tx = e.clientX; cMouse.ty = e.clientY;
      mouse.tx = e.clientX / Math.max(1, W);
      mouse.ty = e.clientY / Math.max(1, H);
      cursorEl.classList.add('is-visible');
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
      cursorEl.classList.remove('is-visible');
    });
    (function loop() {
      cMouse.x += (cMouse.tx - cMouse.x) * 0.22;
      cMouse.y += (cMouse.ty - cMouse.y) * 0.22;
      cursorEl.style.transform = 'translate(' + cMouse.x + 'px,' + cMouse.y + 'px) translate(-50%,-50%)';
      trail.push({ x: cMouse.x, y: cMouse.y, life: 1 });
      while (trail.length > 14) trail.shift();
      if (tCtx) {
        tCtx.clearRect(0, 0, W, H);
        tCtx.globalCompositeOperation = 'lighter';
        for (var i = 1; i < trail.length; i++) {
          var a = trail[i - 1], b = trail[i];
          a.life *= 0.92;
          if (a.life < 0.05) continue;
          tCtx.beginPath();
          tCtx.moveTo(a.x, a.y);
          tCtx.lineTo(b.x, b.y);
          tCtx.strokeStyle = 'rgba(255,200,100,' + a.life * 0.2 + ')';
          tCtx.lineWidth = 2 * a.life;
          tCtx.stroke();
        }
      }
      requestAnimationFrame(loop);
    })();
  }

  window.addEventListener('pointermove', function (e) {
    mouse.tx = e.clientX / Math.max(1, window.innerWidth);
    mouse.ty = e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  function start() {
    ensure();
    if (!canvas) { requestAnimationFrame(start); return; }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    t0 = performance.now();
    last = t0;
    requestAnimationFrame(frame);
    ensureCursor();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
