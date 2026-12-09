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
    var mark = function () {
      if (document.body) document.body.classList.add('page-nai');
    };
    if (document.body) mark();
    else document.addEventListener('DOMContentLoaded', mark);
    return;
  }

  /* Premium ambient LED — soft particles + slow aurora, not dense matrix noise */
  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var particles = [];
  var t0 = 0, last = 0;
  var FPS = isTouch ? 20 : 30;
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
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var count = isTouch ? 80 : 140;
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.12,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.8,
        hue: Math.random() * 360
      });
    }
  }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;

    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, W, H);

    // layered aurora blobs
    function blob(cx, cy, rad, color, a) {
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, color.replace('ALPHA', String(a)));
      g.addColorStop(1, color.replace('ALPHA', '0'));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    var ax = W * (0.3 + 0.08 * Math.sin(t * 0.15));
    var ay = H * (0.25 + 0.06 * Math.cos(t * 0.12));
    blob(ax, ay, W * 0.55, 'rgba(255,180,60,ALPHA)', 0.09);

    var bx = W * (0.72 + 0.07 * Math.cos(t * 0.11));
    var by = H * (0.45 + 0.08 * Math.sin(t * 0.14));
    blob(bx, by, W * 0.5, 'rgba(120,100,255,ALPHA)', 0.08);

    var cx = W * (0.5 + 0.1 * Math.sin(t * 0.09));
    var cy = H * (0.7 + 0.05 * Math.cos(t * 0.13));
    blob(cx, cy, W * 0.45, 'rgba(50,220,180,ALPHA)', 0.07);

    blob(W * 0.15, H * 0.6, W * 0.35, 'rgba(255,90,140,ALPHA)', 0.05);

    // fine LED points floating
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10;
      if (p.y > H + 10) p.y = -10;

      var bri = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
      var hue = (p.hue + t * 8) % 360;
      // gold-cyan-violet range bias
      var col;
      if (hue < 60) col = [255, 200, 80];
      else if (hue < 140) col = [80, 230, 200];
      else if (hue < 220) col = [120, 160, 255];
      else if (hue < 300) col = [180, 120, 255];
      else col = [255, 120, 160];

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + bri.toFixed(3) + ')';
      ctx.fill();

      if (bri > 0.55) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (bri * 0.12).toFixed(3) + ')';
        ctx.fill();
      }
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
          tCtx.strokeStyle = 'rgba(255,210,100,' + a.life * 0.22 + ')';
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
