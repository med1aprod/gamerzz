(function () {
  'use strict';

  var path = (location.pathname || '').toLowerCase();
  var isIndex =
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path.split('/').pop() === '' ||
    path.split('/').pop() === 'index.html';
  var isNai =
    path.indexOf('intelligence') !== -1 ||
    path.indexOf('/m/nexus') !== -1;
  var isTouch =
    matchMedia('(hover: none), (pointer: coarse)').matches;

  if (isNai) {
    if (document.body) document.body.classList.add('page-nai');
    else document.addEventListener('DOMContentLoaded', function () {
      document.body.classList.add('page-nai');
    });
    return;
  }

  function injectLed() {
    if (!document.body || document.getElementById('led-root')) return;

    var root = document.createElement('div');
    root.id = 'led-root';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML =
      '<div class="led-orb o1"></div>' +
      '<div class="led-orb o2"></div>' +
      '<div class="led-orb o3"></div>' +
      '<div class="led-blob"></div>' +
      '<div class="led-blob b2"></div>' +
      '<div class="led-blob b3"></div>';
    document.body.prepend(root);

    if (!document.getElementById('scroll-veil')) {
      var veil = document.createElement('div');
      veil.id = 'scroll-veil';
      veil.setAttribute('aria-hidden', 'true');
      document.body.prepend(veil);
    }
  }

  /* optional cursor only on index desktop */
  var useCursor = isIndex && !isTouch;
  var cursorEl, trailC, tCtx, mouse = { x: 0, y: 0, tx: 0, ty: 0 }, trail = [], W = 0, H = 0;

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
    trailC.setAttribute('aria-hidden', 'true');
    document.body.prepend(trailC);
    tCtx = trailC.getContext('2d');
    resizeTrail();
    window.addEventListener('resize', resizeTrail, { passive: true });

    window.addEventListener('pointermove', function (e) {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
      cursorEl.classList.add('is-visible');
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
      cursorEl.classList.remove('is-visible');
    });

    requestAnimationFrame(cursorFrame);
  }

  function resizeTrail() {
    if (!trailC) return;
    W = window.innerWidth;
    H = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    trailC.width = Math.floor(W * dpr);
    trailC.height = Math.floor(H * dpr);
    trailC.style.width = W + 'px';
    trailC.style.height = H + 'px';
    tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function cursorFrame() {
    if (!cursorEl) return;
    mouse.x += (mouse.tx - mouse.x) * 0.22;
    mouse.y += (mouse.ty - mouse.y) * 0.22;
    cursorEl.style.transform =
      'translate(' + mouse.x + 'px,' + mouse.y + 'px) translate(-50%,-50%)';
    trail.push({ x: mouse.x, y: mouse.y, life: 1 });
    while (trail.length > 20) trail.shift();
    if (tCtx) {
      tCtx.clearRect(0, 0, W, H);
      tCtx.globalCompositeOperation = 'lighter';
      for (var i = 1; i < trail.length; i++) {
        var a = trail[i - 1], b = trail[i];
        a.life *= 0.94;
        if (a.life < 0.05) continue;
        tCtx.beginPath();
        tCtx.moveTo(a.x, a.y);
        tCtx.lineTo(b.x, b.y);
        tCtx.strokeStyle = 'rgba(255,210,100,' + a.life * 0.28 + ')';
        tCtx.lineWidth = 2 * a.life;
        tCtx.stroke();
      }
      tCtx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(cursorFrame);
  }

  function start() {
    injectLed();
    ensureCursor();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
