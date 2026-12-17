(()=>{'use strict';
const header=document.querySelector('.site-header');
if(header){
 const nav=header.querySelector('.nav-links,.links'),btn=header.querySelector('.menu-toggle');
 if(btn&&nav&&!document.getElementById("teamPreview")){btn.addEventListener('click',()=>{const open=nav.classList.toggle('open');btn.setAttribute('aria-expanded',String(open))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');btn.setAttribute('aria-expanded','false')}));document.addEventListener('click',e=>{if(!header.contains(e.target)){nav.classList.remove('open');btn.setAttribute('aria-expanded','false')}})}
 header.addEventListener('pointermove',e=>{const r=header.getBoundingClientRect();header.style.setProperty('--nx-mx',(e.clientX-r.left)+'px');header.style.setProperty('--nx-my',(e.clientY-r.top)+'px')});
}
document.querySelectorAll('.glass,.nx-glass,.liquid-glass,.nai-composer,.nai-api,.thinking-lens,.feature-card,.community-panel,.link-tile,.nx-panel,.nx-card,.nx-member,.nx-news-item,.nx-faq-item,.discord-card,.feat').forEach(el=>el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.setProperty('--nx-mx',(e.clientX-r.left)+'px');el.style.setProperty('--nx-my',(e.clientY-r.top)+'px')}));
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();
})();