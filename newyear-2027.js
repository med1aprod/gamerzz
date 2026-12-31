/* New Year's Day in Tver (UTC+3). No storage: every homepage visit is a new show. */
(() => {
  'use strict';
  const start = Date.UTC(2026, 11, 31, 21), end = Date.UTC(2027, 0, 1, 21);
  const mainHost = ['play.nexusroleplay.ru', 'localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!mainHost || !['/', '/index.html'].includes(location.pathname)) return;

  function celebrate() {
    const now = Date.now();
    if (now < start || now >= end || document.querySelector('#nx-ny27')) return;

    const dialog = document.createElement('dialog');
    dialog.id = 'nx-ny27';
    dialog.setAttribute('aria-labelledby', 'ny27-title');
    dialog.innerHTML = '<canvas aria-hidden="true"></canvas><div class="ny-copy"><div class="ny-kicker">ТВЕРЬ · NEXUS RP</div><h2 id="ny27-title">С Новым <em>2027</em> годом!</h2><p class="ny-message">До встречи на улицах Твери.</p></div><button class="ny-skip" type="button" autofocus>Пропустить <span aria-hidden="true">×</span></button>';
    document.body.append(dialog);
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, timer = 0, removeTimer = 0, leaving = false;
    let resize = () => {};
    function dispose() {
      clearTimeout(timer);
      clearTimeout(removeTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pagehide', dispose);
      if (dialog.open && dialog.close) dialog.close();
      dialog.remove();
    }
    function dismiss() {
      if (leaving) return;
      leaving = true;
      dialog.classList.add('ny-leave');
      clearTimeout(timer);
      removeTimer = setTimeout(dispose, reduced ? 155 : 435);
    }
    dialog.querySelector('button').addEventListener('click', dismiss);
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    window.addEventListener('pagehide', dispose, {once:true});
    const remaining = end - now;
    timer = remaining < 4800 ? setTimeout(dispose, remaining) : setTimeout(dismiss, reduced ? 2800 : 4260);
    if (reduced) return;

    const canvas = dialog.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width, height, scale;
    resize = () => {
      width = Math.max(1, dialog.clientWidth);
      height = Math.max(1, dialog.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 1800 / Math.max(width, height));
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      scale = Math.min(width * .29, height * .23, 165);
    };
    resize();
    window.addEventListener('resize', resize, {passive:true});

    // Position, ignition time, palette. Asymmetric bursts frame the greeting;
    // there are no full-screen flashes, audio assets or external dependencies.
    const cues = [[.20,.28,.04,0],[.81,.24,.46,1],[.08,.59,1.06,2],[.91,.57,1.62,0],
                  [.28,.17,2.02,1],[.76,.36,2.56,2],[.16,.39,2.96,0]];
    const palette = [['#ffdfaa','#eaa975'],['#c7e3ff','#81aaff'],['#dfc8ff','#afa8f4']];
    const bursts = cues.map(([x,y,time,color]) => {
      const count = width < 650 ? 34 : 54;
      const spokes = Array.from({length:count}, (_,i) => {
        const a = 2*Math.PI*(i+Math.random()*.46)/count;
        const speed = .52+Math.random()*.64;
        return [Math.cos(a)*speed,Math.sin(a)*speed,.93+Math.random()*.48];
      });
      return {x,y,time,color,spokes};
    });
    const stars = Array.from({length:width<650?26:54}, () => [Math.random(),Math.random(),.45+Math.random()*.8]);
    const base = performance.now();
    function frame(ms) {
      const t = (ms-base)/1000;
      ctx.clearRect(0,0,width,height);
      ctx.fillStyle = '#c3d4ee'; ctx.globalAlpha = .48;
      for (const [x,y,r] of stars) ctx.fillRect(x*width,y*height,r,r);
      ctx.lineCap = 'round';
      for (const b of bursts) {
        const age = t-b.time;
        if (age<0 || age>1.9) continue;
        const cx = b.x*width, cy = b.y*height, colors = palette[b.color];
        if (age<.34) {
          const rise = 1-age/.34;
          ctx.globalAlpha = .78; ctx.lineWidth = 1.4; ctx.strokeStyle = colors[0];
          ctx.beginPath(); ctx.moveTo(cx,cy+scale*rise*rise);
          ctx.lineTo(cx-1,cy+scale*rise*rise+5+7*rise); ctx.stroke();
          continue;
        }
        const s = age-.34, prev = Math.max(0,s-.09), range = 1-Math.exp(-2.2*s), tail = 1-Math.exp(-2.2*prev);
        b.spokes.forEach(([vx,vy,life],i) => {
          if (s>=life) return;
          ctx.globalAlpha = Math.min(1,.95*(1-s/life)*2);
          ctx.strokeStyle = colors[i%2]; ctx.lineWidth = i%4===0 ? 1.7 : 1.05;
          ctx.beginPath(); ctx.moveTo(cx+vx*scale*tail, cy+(vy*tail+.15*prev*prev)*scale);
          ctx.lineTo(cx+vx*scale*range, cy+(vy*range+.15*s*s)*scale); ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;
      if (t<4.75) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  celebrate();
  window.addEventListener('pageshow', e => { if (e.persisted) celebrate(); });
})();
