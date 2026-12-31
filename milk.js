/* The project's ordinary links remain the navigation; the reference library
 * only paints the small rail. No field, page snapshot, audio or off-site code. */
import {glass,config} from './vendor/millkivey/liquid-glass.mjs?v=2';
const header=document.querySelector('.site-header'), old=header?.querySelector('#menu'), trigger=header?.querySelector('.menu-toggle');
if(header && old && trigger) init();
function init(){
  // Move the real header anchors, rather than maintaining a second route table.
  // This keeps clean URLs, link previews, middle-click and the legal pages intact.
  const pathKey = path => path.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '').replace(/\/$/, '') || '/';
  const compact = matchMedia('(max-width: 760px), (pointer: coarse) and (hover: none) and (max-width: 1024px) and (max-height: 600px)');
  const access = matchMedia('(prefers-contrast: more),(prefers-reduced-transparency: reduce),(forced-colors: active)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paths = {
    '/': 'm3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4.5v-6.5h-5V21H5a2 2 0 0 1-2-2z',
    '/news': 'M4 4.5h13v13.8a2.2 2.2 0 0 0 4.4 0V8.5H17M4 4.5v13.8A2.2 2.2 0 0 0 6.2 20.5h13M7.5 8.5h6M7.5 12h6M7.5 15.5h3.5',
    '/team': 'M15 20v-1.5a4.5 4.5 0 0 0-4.5-4.5h-3A4.5 4.5 0 0 0 3 18.5V20m9.5-12.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 4.5a3.2 3.2 0 0 1 0 6.2M21 20v-1.5a4.5 4.5 0 0 0-3.5-4.4',
    '/rules': 'M12 6.4C9.4 4.4 5.3 4.2 2.5 5.2v13.2c3-.9 6.7-.7 9.5 1.3 2.8-2 6.5-2.2 9.5-1.3V5.2c-2.8-1-6.9-.8-9.5 1.2Zm0 0v13.3',
    '/donate': 'm2.5 7 5.4 3.8L12 4l4.1 6.8L21.5 7l-2.2 11H4.7zM6.5 21h11',
    '/faq': 'M20.5 13.7a4 4 0 0 1-4 4h-5L6 21v-3.3a3.7 3.7 0 0 1-3-3.8V7a4 4 0 0 1 4-4h9.5a4 4 0 0 1 4 4zM9.6 8a2.4 2.4 0 0 1 4.7.4c0 1.8-2.3 1.8-2.3 3.2m0 2.2v.1',
    '/my/nai': 'm10.5 3 1.9 5.9 5.9 2-5.9 1.9-1.9 5.9-2-5.9-5.9-1.9 5.9-2zM19 2v4m-2-2h4M19 16v5m-2.5-2.5h5'
  };
  const make = (name, cls) => Object.assign(document.createElement(name), {className: cls});
  const icon = d => {
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:24,height:24,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    path.setAttribute('d',d); svg.append(path); return svg;
  };
  const links = [...old.querySelectorAll('a[href]')], keyOf = a => a.origin === location.origin ? pathKey(a.pathname) : a.href;
  const primary = new Set(['/','/news','/team','/my/nai']);
  const dock = make('nav','nx-tab-dock'), rail = make('div','nx-rail'), list = make('div','nx-tab-sheet');
  dock.setAttribute('aria-label','Разделы Nexus RP');
  const more = make('button','nx-tab'), title = make('span','nx-tab-sheet-title'), theme = header.querySelector('.winter-switch');
  title.textContent='Ещё разделы'; title.id='nx-sections-title';
  list.id='nx-sections'; list.hidden=true; list.setAttribute('role','group'); list.setAttribute('aria-labelledby',title.id); list.append(title);
  function putLabel(el,label,svg) {
    const text=make('span','nx-tab-label'); text.textContent=label;
    el.replaceChildren(svg,text); el.classList.add('nx-tab');
  }
  for(const a of links) {
    const svg=a.querySelector('svg') || icon(paths[keyOf(a)] || 'M12 3 3 12l9 9 9-9z');
    svg.setAttribute('aria-hidden','true'); a.draggable=false;
    putLabel(a,a.textContent.trim(),svg);
  }
  more.type='button'; more.setAttribute('aria-controls',list.id); more.setAttribute('aria-expanded','false');
  putLabel(more,'Ещё',icon('M4 12h.2M12 12h.2M20 12h.2'));
  more.querySelector('svg').setAttribute('stroke-width','3.8');
  const themeLabel=make('span','nx-theme-label');themeLabel.textContent='Новогодний стиль';theme?.append(themeLabel);
  // One glass host behind every tab, including More. The sheet has its own surface only when open.
  old.hidden=trigger.hidden=true; header.classList.add('nx-brand-strip'); dock.append(rail,list);
  header.after(dock); document.documentElement.classList.add('nx-with-rail');
  let ctrl,down=null,flight=null,returnFrom=null,visualTab=null;
  const memoryKey='nexus-tab-departed';
  const actualTab=()=>rail.querySelector('.nx-tab[aria-current="page"],.nx-tab[data-overflow-current]');
  const tabFor=link=>rail.contains(link)?link:compact.matches&&list.contains(link)?more:null;
  const tabKey=tab=>tab===more?'@more':tab?keyOf(tab):null;
  function showLens(tab,instant=false) {
    visualTab=tab;
    if(!ctrl)return;
    const i=ctrl.items.findIndex(t=>t.el===tab);
    if(i<0){ctrl.drop.lift(false);ctrl.go(-1,true);ctrl.on=-1;ctrl.items.forEach(t=>t.el.removeAttribute('data-lg-on'));return;}
    ctrl.go(i,instant);
  }
  function stopFlight(){
    if(!flight)return;
    cancelAnimationFrame(flight.frame);clearTimeout(flight.timer);
    flight=null;
  }
  function setOpen(open,focus=false,keepLens=false) {
    open=!!open&&compact.matches;
    const changed=list.hidden===open;
    list.hidden=!open; more.setAttribute('aria-expanded',String(open));
    if(changed&&!keepLens)showLens(open?more:actualTab(),motion.matches);
    if(focus) (open?(list.querySelector('a[aria-current="page"]')||list.querySelector('a[href]')):more)?.focus({preventScroll:true});
  }
  function markRoute() {
    const here=pathKey(location.pathname);
    const active=links.filter(a=>a.origin===location.origin && (keyOf(a)===here || (keyOf(a)!=='/' && here.startsWith(keyOf(a)+'/'))))
      .sort((a,b)=>keyOf(b).length-keyOf(a).length)[0];
    for(const a of links) {if(a===active) a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
    more.removeAttribute('aria-current');
    const inside=!!active&&list.contains(active);
    more.toggleAttribute('data-overflow-current',inside);
    if(inside) more.dataset.active='true'; else delete more.dataset.active;
    more.setAttribute('aria-label',inside?'Ещё разделы: '+active.textContent:'Ещё разделы');
  }
  function syncLayout() {
    setOpen(false);
    for(const a of links) (compact.matches&&!primary.has(keyOf(a))?list:rail).append(a);
    if(compact.matches){rail.append(more);if(theme)list.append(theme);}
    else {more.remove();if(theme)header.append(theme);}
    markRoute(); visualTab=actualTab();
  }
  syncLayout();
  const surfaceSelector='.ny-clock,.lens,.nx-glass,.glass,.card,.feat,.faq-item,.elite,.nai-composer,.nx-member';
  const surfaces=new Set(),shown=new Set(),mounted=new Set();let updates=0,watch,lastScroll=-Infinity;
  addEventListener('scroll',()=>{lastScroll=performance.now();},{passive:true});
  // A cloned canvas is blank. In copy-engine browsers share one decoded image
  // of our own decorative artwork only. No page, text or form rasterization.
  let image=null, token=0, floor=null, railNeedsSource=false;
  function ground(){
    if(floor||document.querySelector('.hero'))return floor;
    const c=getComputedStyle(document.body,'::before');if(c.display==='none'||c.backgroundImage==='none')return null;
    floor=document.createElement('div');floor.className='nx-milk-floor';floor.inert=true;floor.setAttribute('aria-hidden','true');
    for(const k of ['background-image','background-color','background-position','background-repeat','background-size','opacity','z-index'])floor.style.setProperty(k,c.getPropertyValue(k));
    document.body.prepend(floor);document.body.classList.add('nx-source-floor');return floor;
  }
  async function picture(c){
    if(access.matches||!c||c.hidden||!c.width||!c.height)return;
    const generation=++token, scale=Math.min(1,Math.sqrt(1500000/(c.width*c.height))), shot=document.createElement('canvas');
    shot.width=Math.max(1,Math.round(c.width*scale));shot.height=Math.max(1,Math.round(c.height*scale));
    const pen=shot.getContext('2d',{alpha:false});if(!pen)return;pen.drawImage(c,0,0,shot.width,shot.height);
    try{
      const blob=await new Promise(r=>shot.toBlob(r,'image/webp',.94));shot.width=shot.height=1;if(!blob)return;
      const url=await new Promise((ok,no)=>{const a=new FileReader();a.onload=()=>ok(a.result);a.onerror=no;a.readAsDataURL(blob)});
      const next=new Image();next.className='nx-milk-picture';next.alt='';next.inert=true;next.setAttribute('aria-hidden','true');next.src=url;await next.decode();
      if(generation!==token||!c.isConnected||c.hidden||access.matches)return;next.style.height=c.style.height;
      if(image){image.style.height=next.style.height;image.src=url;}
      else {image=next;c.after(image);railNeedsSource=true;}
      document.documentElement.classList.add('nx-milk-copy');
      // Keep the live Menu and Tabs instance across browser-toolbar / scene resizes.
      if(railNeedsSource&&down===null&&!flight){ctrl?.set({source:image});railNeedsSource=false;}
      schedulePanels();
    }catch{ /* Native links + readable material remain fully usable. */ }
  }
  function optics(){
    if(ctrl){glass.remove(rail);ctrl=null;}
    if(access.matches||motion.matches){schedulePanels();return;}
    const source=config.engine==='copy'?(image||ground()):document.querySelector('.nx-gpu-scene:not([hidden])');
    try {
      ctrl=glass(rail,{type:'tabs',source,profile:'soft',depth:15,bezel:12,gap:5,blur:2,saturate:1.13,
        rainbow:0,shine:.51,light:335,tint:'rgba(16,28,47,.57)',
        drop:{kind:'loupe',frost:0,grow:.08,wide:1.035,zoom:1.07,stretch:.65,rainbow:.12,rush:1.12,speed:31,depth:3.8,bezel:18}});
      restoreLens();
    } catch { /* The same native links and a CSS glass selection remain available. */ }
    schedulePanels();

  }
  // Static public glass uses one lens per visible, suitably sized surface.
  // Never clone page content. Stop expensive old tile/map effects on this layout.
  function inspectSurfaces(){
    for(const el of document.querySelectorAll(surfaceSelector)){
      if(el.closest('.site-header,.popup,.modal-bg,.rule-modal')||surfaces.has(el))continue;
      if(el.parentElement.closest(surfaceSelector))continue;
      if(el.matches('html,body')||el.offsetWidth*el.offsetHeight>340000)continue;
      surfaces.add(el);el.classList.add('nx-milk-surface');watch.observe(el);
    }
  }
  function schedulePanels(){
    clearTimeout(updates);
    updates=setTimeout(()=>{if(down!==null||flight||performance.now()-lastScroll<170){schedulePanels();return}panels();},125);
  }
  function panels(){
    const sourceFor=e=>config.engine==='copy'?(e.closest('.hero')?(image||null):ground()):document.querySelector('.nx-gpu-scene:not([hidden])');
    let choices=access.matches?[]:[...shown].filter(e=>e.isConnected&&e.offsetWidth&&e.offsetHeight&&e.offsetWidth*e.offsetHeight<=300000).sort((a,b)=>{
      const priority=e=>e.matches('.ny-clock,.dock,.actions .lens')?0:1,dist=e=>Math.abs(e.getBoundingClientRect().top-innerHeight*.45);
      return priority(a)-priority(b)||dist(a)-dist(b);
    }).slice(0,compact.matches?2:3);
    let area=0;choices=choices.filter(e=>{const a=e.offsetWidth*e.offsetHeight;if(area+a>(compact.matches?110000:240000)&&area>0)return false;area+=a;return true;});
    for(const e of mounted){if(!choices.includes(e)){glass.remove(e);e.classList.remove('nx-milk-native');mounted.delete(e);}}
    for(const e of choices){const source=sourceFor(e);const size=Math.min(e.offsetHeight,e.offsetWidth),tint=e.matches('.nai-composer')?'rgba(15,26,43,.38)':'rgba(15,26,43,.09)';
      if(!mounted.has(e)){
        e.classList.add('nx-milk-native');glass(e,{source,type:'panel',profile:'soft',depth:Math.min(17,size*.24),bezel:Math.min(18,size*.23),gap:5,blur:.35,saturate:1.04,contrast:1,bright:1,shine:.42,light:340,rainbow:0,tint});
        mounted.add(e);
      }else if(config.engine==='copy'&&glass.get(e)?.own?.source!==source)glass.get(e)?.set({source});
    }
  }
  if(window.IntersectionObserver){
    watch=new IntersectionObserver(entries=>{for(const r of entries){if(r.isIntersecting)shown.add(r.target);else shown.delete(r.target);}schedulePanels();},{threshold:.03});
    inspectSurfaces();const roster=document.querySelector('.nx-team-grid');if(roster)new MutationObserver(inspectSurfaces).observe(roster,{childList:true});
  }
  // Preserve native page navigation and browser history. The destination is
  // requested only after the spring has visibly reached its tab, rather than
  // unloading the old document during the first frame of the animation.
  function restoreLens(){
    if(!ctrl)return;
    const destination=actualTab();
    if(returnFrom&&destination){
      const from=returnFrom==='@more'?(rail.contains(more)?more:null):links.find(a=>keyOf(a)===returnFrom);
      const oldTab=from&&tabFor(from);returnFrom=null;
      if(oldTab&&oldTab!==destination&&!motion.matches&&!access.matches){
        showLens(oldTab,true);
        requestAnimationFrame(()=>{if(!flight&&list.hidden)showLens(destination);});
        return;
      }
    }
    showLens(list.hidden?destination:more,true);
  }
  function finishFlight(task){
    if(flight!==task)return;
    stopFlight();
    // Complete at the actual tab so a fresh document starts at the same place.
    showLens(task.tab,true);
    location.assign(task.href);
  }
  function navigate(link,tab){
    stopFlight();
    const previous=visualTab;
    setOpen(false,list.contains(link),true);
    showLens(tab);
    if(!ctrl||motion.matches||access.matches||!tab||!previous||previous===tab){
      location.assign(link.href);return;
    }
    const task=flight={tab,href:link.href,frame:0,timer:0}, start=performance.now();
    let settledAt=0;
    const tick=now=>{
      if(flight!==task)return;
      const elapsed=now-start,drop=ctrl?.drop;
      // Let the lens land after it has moved, but don't wait on network, a
      // suspended animation frame or a reduced-motion preference indefinitely.
      if(drop&&drop.left<2.5&&!drop.lifted){
        if(!settledAt)settledAt=now;
        if(elapsed>=170&&now-settledAt>=30){finishFlight(task);return;}
      }else settledAt=0;
      if(!drop||elapsed>=430){finishFlight(task);return;}
      task.frame=requestAnimationFrame(tick);
    };
    task.frame=requestAnimationFrame(tick);
    task.timer=setTimeout(()=>finishFlight(task),460);
  }
  more.addEventListener('click',e=>{e.stopPropagation();stopFlight();setOpen(list.hidden,e.detail===0);});
  for(const a of links) a.addEventListener('click',e=>{
    if(e.defaultPrevented)return;
    if(a.target==='_blank'||a.hasAttribute('download')||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0){
      e.stopPropagation();stopFlight();setOpen(false,list.contains(a));showLens(actualTab());return;
    }
    if(a.origin!==location.origin||pathKey(a.pathname)===pathKey(location.pathname)){
      e.stopPropagation();setOpen(false,false);showLens(actualTab());return;
    }
    e.preventDefault();e.stopPropagation();
    navigate(a,tabFor(a));
  });
  document.addEventListener('pointerdown',e=>{if(!list.hidden&&!dock.contains(e.target))setOpen(false);});
  dock.addEventListener('focusout',e=>{if(!list.hidden && e.relatedTarget && !dock.contains(e.relatedTarget))setOpen(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden){e.preventDefault();setOpen(false,true);}});
  dock.addEventListener('keydown',e=>{
    const inSheet=list.contains(e.target), parent=inSheet?list:rail;
    const nodes=[...parent.children].filter(n=>n.matches('a,button')&&!n.hidden);
    const at=nodes.indexOf(e.target);if(at<0)return;
    const step=inSheet?{ArrowUp:-1,ArrowDown:1}:{ArrowLeft:-1,ArrowRight:1};
    const to=e.key==='Home'?0:e.key==='End'?nodes.length-1:e.key in step?(at+step[e.key]+nodes.length)%nodes.length:-1;
    if(to>=0){e.preventDefault();nodes[to].focus();}
    else if(e.key==='ArrowUp'&&e.target===more){e.preventDefault();setOpen(true,true);}
  });
  window.addEventListener('pagehide',()=>{
    try {const key=tabKey(flight?.tab||visualTab||actualTab());if(key)sessionStorage.setItem(memoryKey,key);else sessionStorage.removeItem(memoryKey);}catch{}
    stopFlight();
  });
  window.addEventListener('pageshow',event=>{
    if(!event.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
    setOpen(false,false,true);markRoute();stopFlight();
    try {returnFrom=sessionStorage.getItem(memoryKey);}catch{}
    restoreLens();
  });
  window.addEventListener('pointerdown',e=>{if(e.target.closest?.('.nx-rail,.nx-milk-surface')&&e.isPrimary&&e.button===0)down=e.pointerId;},{capture:true});
  const cancel=(e)=>{if(down===null)return;const id=down;down=null;window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id}));};
  window.addEventListener('pointerup',e=>{if(down!==e.pointerId)return;const r=rail.getBoundingClientRect();if(ctrl?.p?.id===e.pointerId&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))cancel(e);down=null;if(railNeedsSource&&image&&!flight){ctrl?.set({source:image});railNeedsSource=false;}schedulePanels();},{capture:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){cancel(e);if(flight){stopFlight();showLens(actualTab());}}});
  window.addEventListener('pointercancel',e=>{if(e.pointerId===down){down=null;schedulePanels()}},{capture:true});
  compact.addEventListener('change',()=>{if(flight){finishFlight(flight);return;}if(ctrl){glass.remove(rail);ctrl=null;}syncLayout();optics()});
  motion.addEventListener('change',()=>{if(flight)finishFlight(flight);optics();});
  access.addEventListener('change',()=>{if(flight)finishFlight(flight);optics();});
  (document.fonts?.ready||Promise.resolve()).then(optics);
  if(config.engine==='copy' && document.querySelector('.hero')){
    const canvas=document.querySelector('canvas.nx-gpu-scene:not([hidden])');if(canvas)picture(canvas);
    document.addEventListener('nx-scene-frame',e=>picture(e.detail.canvas));
  }
}
