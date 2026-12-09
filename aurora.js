(function () {
  'use strict';
  var path = (location.pathname || '').toLowerCase();
  var isIndex = path.endsWith('/') || path.endsWith('/index.html') || path.split('/').pop() === '' || path.split('/').pop() === 'index.html';
  var isNai = path.indexOf('intelligence') !== -1 || path.indexOf('/m/nexus') !== -1;
  var isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isNai) {
    var mark = function () { if (document.body) document.body.classList.add('page-nai'); };
    if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark);
    return;
  }
  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var t0 = 0, last = 0;
  var FPS = isTouch ? 28 : 40;
  var FRAME = 1000 / FPS;
  var mouse = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35 };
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
    if (!document.getElementById('nexus-prism-layer')) {
      var prism = document.createElement('div');
      prism.id = 'nexus-prism-layer';
      prism.setAttribute('aria-hidden', 'true');
      document.body.prepend(prism);
    }
  }
  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = isTouch ? 70 : 120; sparks = [];
    for (var i = 0; i < n; i++) {
      sparks.push({ x: Math.random()*W, y: Math.random()*H, z: 0.25+Math.random()*0.75, s: 0.5+Math.random()*1.6, ph: Math.random()*Math.PI*2, sp: 0.3+Math.random()*1.1, kind: Math.random()<0.33?'amber':(Math.random()<0.5?'cyan':'violet') });
    }
  }
  function blob(cx, cy, r, c0, c1) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fillRect(cx-r, cy-r, r*2, r*2);
  }
  function draw(now) {
    if (!ctx) return;
    var t = (now - t0) * 0.001;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    ctx.fillStyle = '#05040b'; ctx.fillRect(0, 0, W, H);
    // Atmospheric gradient and restrained technical grid.
    var atmosphere = ctx.createLinearGradient(0, 0, W, H);
    atmosphere.addColorStop(0, 'rgba(94,82,210,0.075)');
    atmosphere.addColorStop(0.48, 'rgba(4,12,26,0)');
    atmosphere.addColorStop(1, 'rgba(34,180,168,0.055)');
    ctx.fillStyle = atmosphere; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(180,205,255,0.13)';
    var gridStep = isTouch ? 92 : 76;
    for (var gx = (t * 2 % gridStep); gx < W; gx += gridStep) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = (t * 1.2 % gridStep); gy < H; gy += gridStep) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    ctx.restore();
    // Slow translucent aurora ribbon.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = Math.max(28, Math.min(W,H) * 0.055);
    var ribbon = ctx.createLinearGradient(0, H*0.2, W, H*0.8);
    ribbon.addColorStop(0, 'rgba(95,95,255,0)');
    ribbon.addColorStop(0.32, 'rgba(104,130,255,0.035)');
    ribbon.addColorStop(0.68, 'rgba(64,220,196,0.038)');
    ribbon.addColorStop(1, 'rgba(95,95,255,0)');
    ctx.strokeStyle = ribbon;
    ctx.beginPath();
    ctx.moveTo(-W*0.12, H*(0.58 + Math.sin(t*0.12)*0.035));
    ctx.bezierCurveTo(W*0.22, H*(0.26 + Math.cos(t*0.1)*0.05), W*0.68, H*(0.82 + Math.sin(t*0.09)*0.04), W*1.12, H*(0.4 + Math.cos(t*0.11)*0.035));
    ctx.stroke();
    ctx.restore();
    var mx = mouse.x * W, my = mouse.y * H;
    blob(W*0.18+Math.sin(t*0.14)*50+(mx-W*0.5)*0.05, H*0.22+Math.cos(t*0.11)*35, Math.min(W,H)*0.55, 'rgba(70,50,190,0.28)', 'rgba(70,50,190,0)');
    blob(W*0.82+Math.cos(t*0.12)*45+(mx-W*0.5)*0.04, H*0.28+Math.sin(t*0.1)*30, Math.min(W,H)*0.5, 'rgba(255,140,50,0.18)', 'rgba(255,140,50,0)');
    blob(W*0.55+Math.sin(t*0.09)*40, H*0.78+Math.cos(t*0.13)*25, Math.min(W,H)*0.48, 'rgba(40,200,180,0.14)', 'rgba(40,200,180,0)');
    blob(W*0.08+Math.sin(t*0.16)*20, H*0.7, Math.min(W,H)*0.38, 'rgba(160,60,150,0.12)', 'rgba(160,60,150,0)');
    blob(W*0.5+(mx-W*0.5)*0.03, H*0.05, Math.min(W,H)*0.45, 'rgba(90,80,180,0.12)', 'rgba(90,80,180,0)');
    for (var i = 0; i < sparks.length; i++) {
      var p = sparks[i];
      p.x += Math.sin(t*p.sp+p.ph)*0.18*p.z; p.y += Math.cos(t*p.sp*0.85+p.ph)*0.14*p.z;
      if (p.x < -20) p.x = W+20; if (p.x > W+20) p.x = -20; if (p.y < -20) p.y = H+20; if (p.y > H+20) p.y = -20;
      var bri = 0.12 + 0.5*(0.5+0.5*Math.sin(t*p.sp*1.4+p.ph));
      var col = p.kind==='amber'?[255,170,70]:p.kind==='cyan'?[80,230,220]:[150,130,255];
      var sz = p.s * p.z;
      ctx.beginPath(); ctx.arc(p.x,p.y,sz,0,Math.PI*2);
      ctx.fillStyle = 'rgba('+col[0]+','+col[1]+','+col[2]+','+bri.toFixed(3)+')'; ctx.fill();
      if (bri > 0.45) { ctx.beginPath(); ctx.arc(p.x,p.y,sz*3.2,0,Math.PI*2); ctx.fillStyle = 'rgba('+col[0]+','+col[1]+','+col[2]+','+(bri*0.1).toFixed(3)+')'; ctx.fill(); }
    }
    var vig = ctx.createRadialGradient(W*0.5,H*0.4,Math.min(W,H)*0.25,W*0.5,H*0.5,Math.max(W,H)*0.8);
    vig.addColorStop(0,'rgba(0,0,0,0)'); vig.addColorStop(1,'rgba(0,0,0,0.5)');
    ctx.fillStyle = vig; ctx.fillRect(0,0,W,H);
  }
  function frame(now) { if (now-last>=FRAME){ last=now; if(!reduced) draw(now);} requestAnimationFrame(frame); }
  var cursorEl, trailC, tCtx, cMouse={x:0,y:0,tx:0,ty:0}, trail=[];
  var useCursor = isIndex && !isTouch;
  function ensureCursor() {
    if (!useCursor || cursorEl || !document.body) return;
    document.body.classList.add('custom-cursor-on');
    cursorEl = document.createElement('div'); cursorEl.id='custom-cursor';
    var img=document.createElement('img'); img.src='cursor-logo.png'; img.alt=''; img.draggable=false; cursorEl.appendChild(img);
    document.body.appendChild(cursorEl);
    trailC=document.createElement('canvas'); trailC.id='trail-canvas'; document.body.prepend(trailC); tCtx=trailC.getContext('2d');
    function rs(){ var d=Math.min(devicePixelRatio||1,2); trailC.width=Math.floor(W*d); trailC.height=Math.floor(H*d); trailC.style.width=W+'px'; trailC.style.height=H+'px'; tCtx.setTransform(d,0,0,d,0,0); }
    rs(); window.addEventListener('resize',rs,{passive:true});
    window.addEventListener('pointermove',function(e){ cMouse.tx=e.clientX; cMouse.ty=e.clientY; mouse.tx=e.clientX/Math.max(1,W); mouse.ty=e.clientY/Math.max(1,H); cursorEl.classList.add('is-visible'); },{passive:true});
    document.addEventListener('mouseleave',function(){ cursorEl.classList.remove('is-visible'); });
    (function loop(){ cMouse.x+=(cMouse.tx-cMouse.x)*0.22; cMouse.y+=(cMouse.ty-cMouse.y)*0.22; cursorEl.style.transform='translate('+cMouse.x+'px,'+cMouse.y+'px) translate(-50%,-50%)'; trail.push({x:cMouse.x,y:cMouse.y,life:1}); while(trail.length>14) trail.shift(); if(tCtx){ tCtx.clearRect(0,0,W,H); tCtx.globalCompositeOperation='lighter'; for(var i=1;i<trail.length;i++){ var a=trail[i-1],b=trail[i]; a.life*=0.92; if(a.life<0.05) continue; tCtx.beginPath(); tCtx.moveTo(a.x,a.y); tCtx.lineTo(b.x,b.y); tCtx.strokeStyle='rgba(255,200,100,'+a.life*0.2+')'; tCtx.lineWidth=2*a.life; tCtx.stroke(); } } requestAnimationFrame(loop); })();
  }
  window.addEventListener('pointermove',function(e){ mouse.tx=e.clientX/Math.max(1,window.innerWidth); mouse.ty=e.clientY/Math.max(1,window.innerHeight); },{passive:true});
  function start(){ ensure(); if(!canvas){ requestAnimationFrame(start); return; } resize(); window.addEventListener('resize',resize,{passive:true}); t0=performance.now(); last=t0; requestAnimationFrame(frame); ensureCursor(); }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
