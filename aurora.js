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

  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var cols = 0, rows = 0, gap = 14;
  var dots = [];
  var t0 = 0, last = 0;
  var FPS = isTouch ? 20 : 28;
  var FRAME = 1000 / FPS;

  var PAL = [
    [255, 196, 80],
    [90, 220, 240],
    [150, 120, 255],
    [255, 100, 150],
    [70, 230, 170]
  ];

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

    gap = isTouch ? 16 : 14;
    cols = Math.ceil(W / gap) + 1;
    rows = Math.ceil(H / gap) + 1;
    dots = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        dots.push({
          x: x * gap + (y % 2 ? gap * 0.15 : 0),
          y: y * gap,
          phase: Math.random() * Math.PI * 2,
          speed: 0.25 + Math.random() * 0.7,
          pi: (x + y) % PAL.length,
          base: 0.08 + Math.random() * 0.28
        });
      }
    }
  }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;

    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, W, H);

    // soft ambient
    var g = ctx.createRadialGradient(W * 0.25, H * 0.2, 0, W * 0.25, H * 0.2, W * 0.6);
    g.addColorStop(0, 'rgba(255,170,50,0.05)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(W * 0.8, H * 0.5, 0, W * 0.8, H * 0.5, W * 0.55);
    g2.addColorStop(0, 'rgba(100,90,255,0.04)');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    var r = isTouch ? 1.4 : 1.7;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var wave = 0.5 + 0.5 * Math.sin(t * d.speed + d.phase + d.x * 0.012 + d.y * 0.01);
      var bri = d.base * (0.4 + wave * 0.6);

      // rare sparkle
      if (Math.sin(t * 1.2 + d.phase * 4) > 0.97) bri = Math.min(0.85, bri + 0.35);

      if (bri < 0.04) continue;

      var col = PAL[d.pi];
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + bri.toFixed(3) + ')';
      ctx.fill();

      if (bri > 0.45) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, r * 2.2, 0, Math.PI * 2);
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
    if (!canvas) {
      requestAnimationFrame(start);
      return;
    }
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
