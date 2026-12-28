/* The project's ordinary links remain the navigation; the reference library
 * only paints the small rail. No field, page snapshot, audio or off-site code. */
import {glass,config} from './vendor/millkivey/liquid-glass.mjs?v=2';
const header=document.querySelector('.site-header'), old=header?.querySelector('#menu'), trigger=header?.querySelector('.menu-toggle');
if(header && old && trigger) init();
function init(){
  const svg=(path)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const items=[
    ['/', 'Главная','M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z'],
    ['/news.html','Новости','M5 4h12v15a1.5 1.5 0 0 0 3 0V8h-3M5 4v15q0 1.5 1.5 1.5H18M8 8h6M8 12h6M8 16h3.5'],
    ['/team.html','Команда','M3 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M9.5 3.5a3.5 3.5 0 1 0 .01 0M16 4.5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4.6v1.4'],
    ['/my/nai','N.AI','m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9zM19 3v3m-1.5-1.5h3']
  ];
  const byPath=(path)=>[...old.querySelectorAll('a[href]')].find(a=>a.origin===location.origin&&a.pathname.replace(/\/$/,'')===path.replace(/\/$/,''));
  if(items.some(([u])=>!byPath(u)))return;
  const rail=document.createElement('nav');rail.className='nx-rail';rail.setAttribute('aria-label','Разделы Nexus RP');
  const more=document.createElement('button');more.type='button';more.className='nx-rail-more';more.setAttribute('aria-label','Ещё разделы');more.setAttribute('aria-haspopup','dialog');more.setAttribute('aria-controls','nx-sections');
  const label=(el,txt,path)=>{el.replaceChildren();el.insertAdjacentHTML('beforeend',svg(path));const tag=document.createElement('span');tag.textContent=txt;el.append(tag);};
  const allLinks=[...old.querySelectorAll('a[href]')];
  const direct=items.map(([u,t,path])=>{const a=byPath(u);label(a,t,path);a.draggable=false;return a});
  const mobileLabel=()=>label(more,'Ещё','M5.5 11.7a.8.8 0 1 0 .1 0M12 11.7a.8.8 0 1 0 .1 0M18.5 11.7a.8.8 0 1 0 .1 0');
  const other=document.createElement('div');other.className='nx-orb';
  const list=document.createElement('div');list.id='nx-sections';list.className='nx-orb-list';list.hidden=true;
  const brand=header.querySelector('.brand'),theme=header.querySelector('.winter-switch'),home=document.createElement('a');
  home.className='nx-mobile-home';home.href='/';home.textContent='Nexus RP · Главная';
  const compact=matchMedia('(max-width:760px),(max-height:460px)');
  const syncLayout=()=>{
    const small=compact.matches;
    header.classList.toggle('nx-logo-only',!small);rail.hidden=!small;
    home.remove();
    if(small){mobileLabel();more.setAttribute('aria-label','Ещё разделы');list.append(home);direct.forEach(a=>rail.append(a));}
    else{
      const logo=document.createElement('span');logo.className='brand nx-logo-mark';
      if(brand)logo.replaceChildren(...Array.from(brand.childNodes,n=>n.cloneNode(true)));else logo.textContent='Nexus RP';
      more.replaceChildren(logo);more.setAttribute('aria-label','Nexus RP — разделы сайта');
    }
    for(const a of allLinks){if(!small||!direct.includes(a))list.append(a);}
    if(theme)list.append(theme);
  };
  if(theme){let l=document.createElement('span');l.textContent='Новогодний стиль';theme.append(l);}
  more.setAttribute('aria-haspopup','menu');other.append(more,list);old.hidden=trigger.hidden=true;if(brand)brand.hidden=true;
  header.prepend(rail,other);header.classList.add('nx-rail-frame');document.documentElement.classList.add('nx-with-rail');syncLayout();
  const access=matchMedia('(prefers-contrast: more),(prefers-reduced-transparency: reduce),(forced-colors: active)');let ctrl,menu,down=null;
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
      if(railNeedsSource&&down===null){ctrl?.set({source:image});railNeedsSource=false;}
      schedulePanels();
    }catch{ /* Native links + readable material remain fully usable. */ }
  }
  function optics(){
    if(ctrl){glass.remove(rail);ctrl=null;}if(menu){glass.remove(other);menu=null;}
    if(access.matches){more.setAttribute('aria-expanded','false');list.hidden=true;schedulePanels();return;}
    const source=config.engine==='copy'?(image||ground()):document.querySelector('.nx-gpu-scene:not([hidden])');
    const options={source,profile:'soft',blur:compact.matches?1.45:.6,depth:16,bezel:12,gap:5,saturate:1.04,rainbow:0,shine:.45,light:340,tint:'rgba(15,26,43,.33)'};
    if(compact.matches)ctrl=glass(rail,{...options,type:'tabs',drop:{kind:'loupe',frost:0,grow:.085,wide:1.04,zoom:1.05,stretch:.65,rainbow:.12,rush:1.15,speed:22,depth:3.8,bezel:18}});
    menu=glass(other,{...options,type:'menu',source:null,depth:16,bezel:12});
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
    updates=setTimeout(()=>{if(down!==null||performance.now()-lastScroll<170){schedulePanels();return}panels();},125);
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
  more.addEventListener('click',()=>{if(!menu){list.hidden=!list.hidden;more.setAttribute('aria-expanded',!list.hidden);if(!list.hidden)list.querySelector('a[href],button')?.focus();}});
  document.addEventListener('keydown',e=>{if(!menu&&e.key==='Escape'&&!list.hidden){list.hidden=true;more.setAttribute('aria-expanded','false');more.focus();}});
  document.addEventListener('pointerdown',e=>{if(!menu&&!list.hidden&&!other.contains(e.target)){list.hidden=true;more.setAttribute('aria-expanded','false');}});
  window.addEventListener('pointerdown',e=>{if(e.target.closest?.('.nx-rail,.nx-orb,.nx-milk-surface'))down=e.pointerId;},{capture:true});
  const cancel=(e)=>{if(down===null)return;const id=down;down=null;window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id}));};
  window.addEventListener('pointerup',e=>{if(down!==e.pointerId)return;const r=rail.getBoundingClientRect();if(ctrl?.p?.id===e.pointerId&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))cancel(e);down=null;if(railNeedsSource&&image){ctrl?.set({source:image});railNeedsSource=false;}schedulePanels();},{capture:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel(e);});
  window.addEventListener('pointercancel',e=>{if(e.pointerId===down){down=null;schedulePanels()}},{capture:true});
  compact.addEventListener('change',()=>{if(menu){glass.remove(other);menu=null;}syncLayout();optics()});
  access.addEventListener('change',optics);
  (document.fonts?.ready||Promise.resolve()).then(optics);
  if(config.engine==='copy' && document.querySelector('.hero')){
    const canvas=document.querySelector('canvas.nx-gpu-scene:not([hidden])');if(canvas)picture(canvas);
    document.addEventListener('nx-scene-frame',e=>picture(e.detail.canvas));
  }
}
