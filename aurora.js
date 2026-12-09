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

  /* Premium mesh aurora — liquid light, cinematic */
  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var t0 = 0, last = 0;
  var FPS = isTouch ? 22 : 30;
  var FRAME = 1000 / FPS;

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
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function orb(x, y, r, rgb, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.4, 'rgba(' + rgb + ',' + (a * 0.35) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;

    // deep base
    ctx.fillStyle = '#06050e';
    ctx.fillRect(0, 0, W, H);

    // slow mesh blobs
    var s = Math.min(W, H);

    // amber top-left
    orb(
      W * (0.2 + 0.06 * Math.sin(t * 0.17)),
      H * (0.22 + 0.05 * Math.cos(t * 0.14)),
      s * 0.55,
      '255,170,55',
      0.16
    );

    // indigo center-right
    orb(
      W * (0.72 + 0.05 * Math.cos(t * 0.13)),
      H * (0.4 + 0.06 * Math.sin(t * 0.11)),
      s * 0.6,
      '100,80,255',
      0.15
    );

    // cyan bottom
    orb(
      W * (0.45 + 0.07 * Math.sin(t * 0.1)),
      H * (0.78 + 0.04 * Math.cos(t * 0.16)),
      s * 0.5,
      '40,210,200',
      0.12
    );

    // violet mid
    orb(
      W * (0.55 + 0.04 * Math.cos(t * 0.19)),
      H * (0.3 + 0.05 * Math.sin(t * 0.12)),
      s * 0.4,
      '160,100,255',
      0.1
    );

    // rose accent
    orb(
      W * (0.15 + 0.03 * Math.sin(t * 0.21)),
      H * (0.65 + 0.04 * Math.cos(t * 0.15)),
      s * 0.35,
      '255,90,140',
      0.08
    );

    // central dark chrome core
    var cx = W * 0.5 + Math.sin(t * 0.12) * W * 0.03;
    var cy = H * 0.42 + Math.cos(t * 0.1) * H * 0.02;
    var cr = s * (0.22 + 0.03 * Math.sin(t * 0.3));
    var core = ctx.createRadialGradient(cx - cr * 0.2, cy - cr * 0.25, 0, cx, cy, cr);
    core.addColorStop(0, 'rgba(80,70,110,0.35)');
    core.addColorStop(0.45, 'rgba(25,20,45,0.25)');
    core.addColorStop(1, 'rgba(8,6,16,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    // specular highlight on core
    var hi = ctx.createRadialGradient(cx - cr * 0.3, cy - cr * 0.35, 0, cx, cy, cr * 0.7);
    hi.addColorStop(0, 'rgba(220,210,255,0.12)');
    hi.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(cx, cy, cr * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // fine dust particles
    var n = isTouch ? 28 : 48;
    for (var i = 0; i < n; i++) {
      var px = (Math.sin(i * 17.13 + t * 0.07) * 0.5 + 0.5) * W;
      var py = (Math.cos(i * 43.77 + t * 0.05) * 0.5 + 0.5) * H;
      var a = 0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.4 + i));
      var amber = i % 3 === 0;
      ctx.beginPath();
      ctx.arc(px, py, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = amber
        ? 'rgba(255,190,90,' + a + ')'
        : 'rgba(150,130,255,' + a + ')';
      ctx.fill();
    }
  }

  function frame(now) {
    if (now - last >= FRAME) {
      last = now;
      if (!reduced) draw(now);
    }
    requestAnimationFrame(frame);
  }

  var cursorEl, trailC, tCtx, mouse = { x: 0, y: 0, tx: 0, ty: 0 }, trail = [];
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
      mouse.tx = e.clientX; mouse.ty = e.clientY;
      cursorEl.classList.add('is-visible');
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
      cursorEl.classList.remove('is-visible');
    });
    (function loop() {
      mouse.x += (mouse.tx - mouse.x) * 0.22;
      mouse.y += (mouse.ty - mouse.y) * 0.22;
      cursorEl.style.transform = 'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%)';
      trail.push({ x: mouse.x, y: mouse.y, life: 1 });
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
