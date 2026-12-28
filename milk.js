/* The project's ordinary links remain the navigation; the reference library
 * only paints the small rail. No field, page snapshot, audio or off-site code. */
import {glass,config} from './vendor/millkivey/liquid-glass.mjs';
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
  items.forEach(([u,t,p])=>{const a=byPath(u);label(a,t,p);a.draggable=false;rail.append(a);});
  label(more,'Ещё','M5.5 11.7a.8.8 0 1 0 .1 0M12 11.7a.8.8 0 1 0 .1 0M18.5 11.7a.8.8 0 1 0 .1 0');
  const other=document.createElement('div');other.className='nx-orb';other.dataset.glass='menu';
  const list=document.createElement('div');list.id='nx-sections';list.className='nx-orb-list';list.hidden=true;
  const brand=header.querySelector('.brand'),theme=header.querySelector('.winter-switch'),home=document.createElement('a');
  home.className='nx-mobile-home';home.href='/';home.textContent='Nexus RP · Главная';
  const compact=matchMedia('(max-width:760px),(max-height:460px)');
  const syncHome=()=>{if(compact.matches)list.prepend(home);else home.remove()};
  syncHome();Array.from(old.querySelectorAll('a[href]')).forEach(a=>list.append(a));
  if(theme){let l=document.createElement('span');l.textContent='Новогодний стиль';theme.append(l);list.append(theme);}
  more.setAttribute('aria-haspopup','menu');other.append(more,list);old.hidden=trigger.hidden=true;
  header.prepend(rail,other);if(brand)header.prepend(brand);header.classList.add('nx-rail-frame');document.documentElement.classList.add('nx-with-rail');
  const access=matchMedia('(prefers-contrast: more),(prefers-reduced-transparency: reduce),(forced-colors: active)');let ctrl,menu,down=null;
  // A cloned canvas is blank. In copy-engine browsers share one decoded image
  // of our own decorative artwork only. No page, text or form rasterization.
  let image=null, token=0, floor=null;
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
      if(image)image.replaceWith(next);else c.after(next);image=next;document.documentElement.classList.add('nx-milk-copy');optics();
    }catch{ /* Native links + readable material remain fully usable. */ }
  }
  function optics(){
    if(ctrl){glass.remove(rail);ctrl=null;}if(menu){glass.remove(other);menu=null;}
    if(access.matches){more.setAttribute('aria-expanded','false');list.hidden=true;return;}
    const source=config.engine==='copy'?(image||ground()):document.querySelector('.nx-gpu-scene:not([hidden])');
    const options={source,blur:.8,depth:20,bezel:12,gap:5,saturate:1.04,rainbow:0,shine:.45,light:340,tint:'rgba(15,26,43,.46)'};
    ctrl=glass(rail,{...options,type:'tabs',drop:{kind:'loupe',frost:0,grow:1.18,zoom:1.13}});
    menu=glass(other,{...options,type:'menu',depth:18,blur:1.75,bezel:16,tint:'rgba(12,21,36,.77)'});
  }
  more.addEventListener('click',()=>{if(!menu){list.hidden=!list.hidden;more.setAttribute('aria-expanded',!list.hidden);if(!list.hidden)list.querySelector(':not(.nx-mobile-home)')?.focus();}});
  document.addEventListener('keydown',e=>{if(!menu&&e.key==='Escape'&&!list.hidden){list.hidden=true;more.setAttribute('aria-expanded','false');more.focus();}});
  document.addEventListener('pointerdown',e=>{if(!menu&&!list.hidden&&!other.contains(e.target)){list.hidden=true;more.setAttribute('aria-expanded','false');}});
  rail.addEventListener('pointerdown',e=>{down=e.pointerId},{capture:true});
  const cancel=(e)=>{if(down===null)return;window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:down}));down=null;};
  window.addEventListener('pointerup',e=>{if(down!==e.pointerId)return;const r=rail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel(e);down=null;},{capture:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel(e);});
  compact.addEventListener('change',()=>{if(menu){glass.remove(other);menu=null;}syncHome();optics()});
  access.addEventListener('change',optics);
  (document.fonts?.ready||Promise.resolve()).then(optics);
  if(config.engine==='copy' && document.querySelector('.hero')){
    const canvas=document.querySelector('canvas.nx-gpu-scene:not([hidden])');if(canvas)picture(canvas);
    document.addEventListener('nx-scene-frame',e=>picture(e.detail.canvas));
  }
}
