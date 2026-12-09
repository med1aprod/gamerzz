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
  var FPS = isTouch ? 24 : 32;
  var FRAME = 1000 / FPS;
  var orbs = [];
  var blob = { cx: 0.5, cy: 0.42, r: 0.28 };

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
    orbs = [
      { x: 0.22, y: 0.28, r: 0.22, c: [70, 60, 180], a: 0.18, sp: 0.12, ph: 0 },
      { x: 0.78, y: 0.35, r: 0.2, c: [255, 160, 50], a: 0.14, sp: 0.1, ph: 1.2 },
      { x: 0.55, y: 0.72, r: 0.24, c: [90, 50, 200], a: 0.12, sp: 0.09, ph: 2.4 },
      { x: 0.35, y: 0.6, r: 0.16, c: [255, 120, 60], a: 0.1, sp: 0.14, ph: 0.7 },
      { x: 0.7, y: 0.2, r: 0.14, c: [120, 100, 255], a: 0.11, sp: 0.11, ph: 3.1 }
    ];
  }

  function morphRadius(t, base) {
    return base * (1 + 0.08 * Math.sin(t * 0.35) + 0.05 * Math.sin(t * 0.61 + 1.3));
  }

  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;
    ctx.fillStyle = '#06050c';
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < 4; i++) {
      var yy = H * (0.15 + i * 0.2) + Math.sin(t * 0.2 + i) * 18;
      var g = ctx.createLinearGradient(0, yy - 40, 0, yy + 40);
      g.addColorStop(0, 'rgba(20,18,35,0)');
      g.addColorStop(0.5, 'rgba(40,35,70,' + (0.06 + i * 0.01) + ')');
      g.addColorStop(1, 'rgba(20,18,35,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, yy - 50, W, 100);
    }

    for (var o = 0; o < orbs.length; o++) {
      var orb = orbs[o];
      var ox = W * (orb.x + 0.04 * Math.sin(t * orb.sp + orb.ph));
      var oy = H * (orb.y + 0.035 * Math.cos(t * orb.sp * 0.9 + orb.ph));
      var rr = Math.min(W, H) * orb.r;
      var grd = ctx.createRadialGradient(ox, oy, 0, ox, oy, rr);
      var col = orb.c;
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + orb.a + ')');
      grd.addColorStop(0.45, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (orb.a * 0.35) + ')');
      grd.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
      ctx.fillStyle = grd;
      ctx.fillRect(ox - rr, oy - rr, rr * 2, rr * 2);
    }

    var bcx = W * (blob.cx + 0.02 * Math.sin(t * 0.18));
    var bcy = H * (blob.cy + 0.015 * Math.cos(t * 0.22));
    var br = Math.min(W, H) * morphRadius(t, blob.r);

    var glow = ctx.createRadialGradient(bcx, bcy, br * 0.2, bcx, bcy, br * 1.35);
    glow.addColorStop(0, 'rgba(90,80,140,0.12)');
    glow.addColorStop(0.5, 'rgba(40,30,70,0.06)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bcx, bcy, br * 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bcx, bcy);
    ctx.rotate(t * 0.05);
    for (var k = 0; k < 5; k++) {
      var ang = (k / 5) * Math.PI * 2 + t * 0.15;
      var rx = br * (0.55 + 0.2 * Math.sin(t * 0.4 + k));
      var ry = br * (0.45 + 0.18 * Math.cos(t * 0.35 + k * 0.8));
      var eg = ctx.createRadialGradient(
        Math.cos(ang) * br * 0.15, Math.sin(ang) * br * 0.1, 0,
        0, 0, Math.max(rx, ry)
      );
      eg.addColorStop(0, 'rgba(55,50,75,0.55)');
      eg.addColorStop(0.4, 'rgba(25,22,40,0.4)');
      eg.addColorStop(1, 'rgba(10,8,18,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(ang) * br * 0.12,
        Math.sin(ang) * br * 0.1,
        rx, ry, ang * 0.3, 0, Math.PI * 2
      );
      ctx.fill();
    }
    var hi = ctx.createRadialGradient(-br * 0.25, -br * 0.3, 0, 0, 0, br * 0.7);
    hi.addColorStop(0, 'rgba(200,190,255,0.14)');
    hi.addColorStop(0.35, 'rgba(140,130,180,0.05)');
    hi.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(0, 0, br * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (var p = 0; p < 40; p++) {
      var px = (Math.sin(p * 12.9898 + t * 0.08) * 0.5 + 0.5) * W;
      var py = (Math.cos(p * 78.233 + t * 0.06) * 0.5 + 0.5) * H;
      var pr = 1 + (p % 3) * 0.6;
      var pa = 0.08 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.5 + p));
      var isAmber = p % 3 === 0;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = isAmber
        ? 'rgba(255,170,70,' + pa + ')'
        : 'rgba(140,120,255,' + pa + ')';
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
