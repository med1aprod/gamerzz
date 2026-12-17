(()=>{'use strict';
const menu=document.querySelector('.nx-menu'),nav=document.querySelector('.nx-nav');if(menu&&nav)menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
document.addEventListener('click',e=>{if(nav&&nav.classList.contains('open')&&!nav.contains(e.target)&&!menu.contains(e.target)){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}});
/* No card tilt on touch or desktop: keep the layout stable and the glass surface calm. */
/* Legacy draggable prism removed: shared glossy surfaces are static and responsive. */
/* Rules tabs are managed by nexus-unified.js only. */
document.querySelectorAll('.nx-faq-q').forEach(btn=>btn.addEventListener('click',()=>{const item=btn.closest('.nx-faq-item'),open=item.classList.toggle('open'),panel=item.querySelector('.nx-faq-a');btn.setAttribute('aria-expanded',String(open));panel.style.maxHeight=open?panel.scrollHeight+'px':'0px'}));
const faqSearch=document.getElementById('faqSearch');if(faqSearch)faqSearch.addEventListener('input',()=>{const q=faqSearch.value.toLocaleLowerCase('ru');let count=0;document.querySelectorAll('.nx-faq-item').forEach(item=>{const ok=item.textContent.toLocaleLowerCase('ru').includes(q);item.hidden=!ok;if(ok)count++});const empty=document.getElementById('faqEmpty');if(empty)empty.classList.toggle('show',!count)});
const ruleSearch=document.getElementById('rulesSearch');if(ruleSearch)ruleSearch.addEventListener('input',()=>{const q=ruleSearch.value.toLocaleLowerCase('ru');document.querySelectorAll('.rule-card').forEach(card=>card.hidden=!card.textContent.toLocaleLowerCase('ru').includes(q))});
const year=document.querySelectorAll('[data-year]');year.forEach(n=>n.textContent=new Date().getFullYear());
})();