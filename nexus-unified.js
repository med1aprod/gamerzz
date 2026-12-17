(()=>{'use strict';
/* r5: querySelectorAll is required before Array.filter. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const header=$('.site-header');
if(header){
 const nav=$('.nav-links,.links',header),btn=$('.menu-toggle',header);
 if(btn&&nav){btn.addEventListener('click',()=>{const open=nav.classList.toggle('open');btn.setAttribute('aria-expanded',String(open))});$$('a',nav).forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');btn.setAttribute('aria-expanded','false')}));document.addEventListener('click',e=>{if(!header.contains(e.target)){nav.classList.remove('open');btn.setAttribute('aria-expanded','false')}})}
}
$$('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());const year=$('#year');if(year)year.textContent=new Date().getFullYear();
/* Rules: one delegated tab controller, independent panels, and complete search across cards + tables. */
const tabs=$$('.tabs .tab[data-tab]'),panels=$$('.panel[data-panel]');
function activateTab(id){tabs.forEach(t=>{const on=t.dataset.tab===id;t.classList.toggle('active',on);t.setAttribute('aria-selected',String(on))});panels.forEach(p=>{const on=p.dataset.panel===id;p.classList.toggle('active',on);p.hidden=!on});const active=tabs.find(t=>t.dataset.tab===id),indicator=$('#tabsIndicator'),wrap=active?.closest('.tabs');if(active&&indicator&&wrap){const a=active.getBoundingClientRect(),w=wrap.getBoundingClientRect();indicator.style.width=a.width+'px';indicator.style.transform='translateX('+(a.left-w.left)+'px)'}}
if(tabs.length&&panels.length){tabs.forEach(t=>t.addEventListener('click',()=>activateTab(t.dataset.tab)));activateTab(tabs.find(t=>t.classList.contains('active'))?.dataset.tab||tabs[0].dataset.tab);window.addEventListener('resize',()=>{const t=tabs.find(x=>x.classList.contains('active'));if(t)activateTab(t.dataset.tab)})}
const ruleSearch=$('#rulesSearch');
function filterRules(){const q=(ruleSearch?.value||'').trim().toLocaleLowerCase('ru');const panel=$('.panel.active');if(!panel)return;let count=0;$$('.rule-card,tbody tr',panel).forEach(el=>{const show=!q||el.textContent.toLocaleLowerCase('ru').includes(q);el.hidden=!show;if(show)count++});const empty=$('#rulesEmpty');if(empty)empty.hidden=count>0}
if(ruleSearch){ruleSearch.addEventListener('input',filterRules);tabs.forEach(t=>t.addEventListener('click',()=>setTimeout(filterRules,0)));}
/* Rules detail modal: restore click/tap details without card tilt. */
const ruleModal=$('#ruleModal');
if(ruleModal){
 const closeRule=()=>{ruleModal.classList.remove('open','active');ruleModal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open')};
 document.addEventListener('click',e=>{
  const card=e.target.closest('.rule-card');
  if(card&&!e.target.closest('a,button')){
   $('#rmKicker').textContent=$('.num',card)?.textContent||'ПРАВИЛО';
   $('#rmTitle').textContent=$('h3',card)?.textContent||'Пункт правила';
   $('#rmDesc').textContent=$('p',card)?.textContent||'';
   $('#rmPen').textContent=$('.penalty',card)?.textContent||'';
   ruleModal.classList.add('open','active');ruleModal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');
  }
  if(e.target===ruleModal||e.target.closest('#rmClose'))closeRule();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ruleModal.getAttribute('aria-hidden')==='false')closeRule()});
}
/* FAQ accordion and filtering */
const faqSearch=$('#faqSearch');if(faqSearch)faqSearch.addEventListener('input',()=>{const q=faqSearch.value.toLocaleLowerCase('ru');let n=0;$$('.nx-faq-item').forEach(item=>{const ok=item.textContent.toLocaleLowerCase('ru').includes(q);item.hidden=!ok;if(ok)n++});const empty=$('#faqEmpty');if(empty)empty.classList.toggle('show',!n)});
/* Shared SVG displacement filter: progressive enhancement for browsers supporting SVG backdrop filters. */
if(!$('#nxLiquidDefs')){
 const defs=document.createElement('div');defs.id='nxLiquidDefs';defs.setAttribute('aria-hidden','true');defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
 defs.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><filter id="nexus-liquid-prism" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="2" seed="11" result="surfaceNoise"/><feDisplacementMap in="SourceGraphic" in2="surfaceNoise" scale="10" xChannelSelector="R" yChannelSelector="G" result="warpedBackdrop"/><feColorMatrix in="warpedBackdrop" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="redChannel"/><feOffset in="redChannel" dx="-0.7" dy="0" result="redFringe"/><feColorMatrix in="warpedBackdrop" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="greenChannel"/><feColorMatrix in="warpedBackdrop" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="blueChannel"/><feOffset in="blueChannel" dx="0.7" dy="0" result="blueFringe"/><feBlend in="redFringe" in2="greenChannel" mode="screen" result="redGreen"/><feBlend in="redGreen" in2="blueFringe" mode="screen" result="spectralBackdrop"/><feColorMatrix in="spectralBackdrop" type="saturate" values="1.34"/></filter></svg>';
 document.body.prepend(defs);
}
/* Remove only the obsolete full-screen transition overlay, never page content. */
$$('#pageLoader,.page-loader,.nexus-page-loader,.page-transition').forEach(el=>el.remove());
$$('body *').filter(el=>el.children.length===0&&/Открываем страницу/i.test(el.textContent||'')).forEach(el=>{const overlay=el.closest('[class*="loader"],[class*="transition"],[id*="loader"]');if(overlay)overlay.remove();else{let p=el;for(let i=0;i<5&&p&&p!==document.body;i++,p=p.parentElement){const s=getComputedStyle(p);if((s.position==='fixed'||s.position==='sticky')&&/NEXUS RP/i.test(p.textContent||'')){p.remove();break}}}});
/* Shared New Year switch. State is deliberately shared by every page on this origin. */
const KEY='nexus-new-year-theme';let holiday=false;try{holiday=localStorage.getItem(KEY)==='true'}catch(_){}
const applyHoliday=on=>{holiday=!!on;document.documentElement.dataset.holiday=holiday?'on':'off';try{localStorage.setItem(KEY,String(holiday))}catch(_){}const b=$('.nx-holiday-toggle');if(b){b.setAttribute('aria-pressed',String(holiday));b.innerHTML=holiday?'✦ Новогодний стиль: включён':'✧ Новогодний стиль';}};
applyHoliday(holiday);
if(!$('.nx-holiday-toggle')){const b=document.createElement('button');b.type='button';b.className='nx-holiday-toggle';b.addEventListener('click',()=>applyHoliday(!holiday));(document.body||document.documentElement).appendChild(b);applyHoliday(holiday)}
if(!$('#nxSnowCanvas')){const canvas=document.createElement('canvas');canvas.id='nxSnowCanvas';canvas.setAttribute('aria-hidden','true');document.body.appendChild(canvas);const ctx=canvas.getContext('2d');if(ctx){let w=0,h=0,flakes=[];const resize=()=>{w=canvas.width=Math.floor(innerWidth*devicePixelRatio);h=canvas.height=Math.floor(innerHeight*devicePixelRatio);canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';flakes=Array.from({length:Math.min(75,Math.floor(innerWidth/18))},()=>({x:Math.random()*w,y:Math.random()*h,r:(1+Math.random()*2.2)*devicePixelRatio,v:(.25+Math.random()*.65)*devicePixelRatio,s:(-.25+Math.random()*.5)*devicePixelRatio,a:.18+Math.random()*.42}))};resize();addEventListener('resize',resize,{passive:true});let raf=0;const draw=()=>{ctx.clearRect(0,0,w,h);if(document.documentElement.dataset.holiday==='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){for(const f of flakes){f.y+=f.v;f.x+=f.s;if(f.y>h+8){f.y=-8;f.x=Math.random()*w}if(f.x>w+8)f.x=-8;if(f.x< -8)f.x=w+8;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(255,246,233,'+f.a+')';ctx.fill()}}raf=requestAnimationFrame(draw)};draw();}}
})();