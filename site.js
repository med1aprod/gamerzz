(function () {
  'use strict';
  var CFG = window.NEXUS_CONFIG || {};
  var API = CFG.apiUrl || '';
  var path = (location.pathname || '').toLowerCase();
  var isNai = path.indexOf('intelligence') !== -1 || path.indexOf('/m/nexus') !== -1;
  var isFaq = /(?:^|\/)faq(?:\.html)?\/?$/.test(path);

  function injectSeo() {
    try {
      if (document.querySelector('meta[data-nexus-seo]')) return;
      var head = document.head || document.getElementsByTagName('head')[0];
      if (!head) return;
      var origin = location.origin || 'https://play.nexusroleplay.ru';
      function add(attr, key, val) {
        if (!val) return;
        var m = document.createElement('meta');
        m.setAttribute('data-nexus-seo', '1');
        if (attr === 'name') m.setAttribute('name', key);
        else m.setAttribute('property', key);
        m.setAttribute('content', val);
        head.appendChild(m);
      }
      add('name', 'description', 'Nexus RP — Roblox RolePlay проект.');
      add('name', 'theme-color', '#080716');
      add('property', 'og:title', document.title || 'Nexus RP');
      add('property', 'og:image', origin + '/favicon-144.png');
    } catch (e) {}
  }

  function bindHeader() {
    var header = document.querySelector('header.top');
    if (!header || header._nexusHeaderBound) return;
    header._nexusHeaderBound = true;
    header.classList.add('nexus-header');
    header.setAttribute('data-header-state', 'full');
    header.setAttribute('tabindex', '0');
    var threshold = 96;
    function sync() {
      var thin = window.scrollY > threshold;
      header.classList.toggle('is-thin', thin && !header.matches(':hover') && !header.contains(document.activeElement));
      header.setAttribute('data-header-state', header.classList.contains('is-thin') ? 'thin' : 'full');
    }
    header.addEventListener('mouseenter', function () { header.classList.remove('is-thin'); header.setAttribute('data-header-state', 'full'); });
    header.addEventListener('mouseleave', sync);
    header.addEventListener('focusin', function () { header.classList.remove('is-thin'); header.setAttribute('data-header-state', 'full'); });
    header.addEventListener('focusout', function () { window.requestAnimationFrame(sync); });
    header.addEventListener('click', function (e) {
      if (header.classList.contains('is-thin') && e.target === header) { header.classList.remove('is-thin'); header.setAttribute('data-header-state', 'full'); }
    });
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  }

  function bindNavIndicator() {
    if (window.matchMedia('(max-width:900px)').matches) return;
    var links = document.querySelector('.links');
    if (!links || links.querySelector('.nav-indicator')) return;
    var items = [].slice.call(links.querySelectorAll('a'));
    if (!items.length) return;
    var ind = document.createElement('div');
    ind.className = 'nav-indicator';
    links.appendChild(ind);
    function moveTo(el) {
      if (!el) return;
      var lr = links.getBoundingClientRect();
      var er = el.getBoundingClientRect();
      ind.style.width = Math.max(14, er.width - 6) + 'px';
      ind.style.left = (er.left - lr.left + 3) + 'px';
    }
    function active() { return links.querySelector('a.active') || items[0]; }
    requestAnimationFrame(function () { moveTo(active()); });
    setTimeout(function () { moveTo(active()); }, 80);
    window.addEventListener('resize', function () {
      if (!window.matchMedia('(max-width:900px)').matches) moveTo(active());
    });
    items.forEach(function (a) {
      a.addEventListener('mouseenter', function () { moveTo(a); });
    });
    links.addEventListener('mouseleave', function () { moveTo(active()); });
  }

  function patchUI() {
    try {
      injectSeo();
      bindHeader();
      bindNavIndicator();
      document.querySelectorAll('a[href*="intelligence"]').forEach(function (a) {
        if (!a.classList.contains('nav-ai')) {
          a.classList.add('nav-ai');
          a.innerHTML = '<span class="nav-ai-mark" aria-hidden="true">✦</span>n.ai';
        }
      });
    } catch (e) {}
  }

  function fetchPublic() {
    if (!API) return Promise.resolve(null);
    var sep = API.indexOf('?') >= 0 ? '&' : '?';
    return fetch(API + sep + 'action=public').then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showSoft(text) {
    if (document.getElementById('softMaint')) return;
    var bar = document.createElement('div');
    bar.id = 'softMaint';
    bar.className = 'soft-maint';
    bar.innerHTML = '<span>⚠</span><span>' + esc(text || 'Технические работы. Возможны баги.') + '</span>';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function applyPublicData(d) {
    if (!d || !d.ok) return;
    if (d.maintenance === 'hard') {
      if (location.pathname.indexOf('not-approved') === -1) location.replace('/not-approved.html');
      return;
    }
    if (d.maintenance === 'soft') showSoft(d.soft_text);
    var list = document.getElementById('newsList');
    if (list && d.news && d.news.length) {
      list.innerHTML = d.news.map(function (n) {
        return '<article class="news-card glass tilt-card"><div class="news-accent"></div><div class="news-body"><div class="news-meta">' +
          (n.date ? '<span class="date">' + esc(n.date) + '</span>' : '') +
          (n.status ? '<span class="news-status">' + esc(n.status) + '</span>' : '') +
          (n.category ? '<span class="news-tag">' + esc(n.category) + '</span>' : '') +
          '</div><h3>' + esc(n.title) + '</h3><p>' + esc(n.body) + '</p></div></article>';
      }).join('');
      bindTilt();
    }
  }

  function bindTilt() {
    document.querySelectorAll('.tilt-card, .glass.card, .member, .feat, .rule-card, .donate-card, .discord-card, .news-card').forEach(function (card) {
      if (card._tiltBound) return;
      if (card.closest && card.closest('.top')) return;
      card._tiltBound = true;
      card.classList.add('tilt-card');
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) translateY(-2px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  function injectNexusStyles() {
    var l = document.querySelector('link[data-nexus-visual],link[href*="/nexus-3d.css"]');
    if (!l) { l = document.createElement('link'); l.rel = 'stylesheet'; document.head.appendChild(l); }
    l.href = '/nexus-3d.css?v=20261214-shell2';
    l.setAttribute('data-nexus-visual', '1');
    if(isFaq){document.body.classList.add('page-faq');var h=document.querySelector('.page-title');if(h&&!document.querySelector('.faq-kicker')){var k=document.createElement('div');k.className='faq-kicker';k.textContent='NEXUS RP · KNOWLEDGE BASE';h.parentNode.insertBefore(k,h);}}
  }
  function bindPageTransitions() {
    var loader = document.getElementById('pageLoader');
    if (loader) return;
    loader = document.createElement('div');
    loader.id = 'pageLoader';
    loader.className = 'page-loader nexus-shared-loader';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = '<div class="loader-box"><div class="loader-spinner"></div><div class="loader-title">NEXUS RP</div><div class="loader-sub">Открываем страницу</div></div>';
    document.body.appendChild(loader);
    var navigating = false;
    document.addEventListener('click', function (e) {
      if (navigating || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var link = e.target.closest && e.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-no-transition')) return;
      var href = link.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var url;
      try { url = new URL(href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin || url.href === location.href) return;
      e.preventDefault(); navigating = true; loader.classList.add('active'); loader.setAttribute('aria-hidden', 'false');
      window.setTimeout(function () { location.assign(url.href); }, 320);
    }, true);
  }

  function initLegendaryEasterEgg() {
    var key='nexus-legendary-roll-20261212',state=null;
    try{state=sessionStorage.getItem(key);if(!state){state=Math.random()<0.00001?'won':'miss';sessionStorage.setItem(key,state);}}
    catch(e){state=Math.random()<0.00001?'won':'miss';}
    if(state!=='won')return;
    document.body.classList.add('nexus-legendary');
    if(!document.querySelector('.nexus-legendary-badge')){var b=document.createElement('div');b.className='nexus-legendary-badge';b.textContent='✦ ЛЕГЕНДАРНЫЙ САЙТ';document.body.appendChild(b);}
    try{if(sessionStorage.getItem(key+'-shown')==='1')return;sessionStorage.setItem(key+'-shown','1');}catch(e){}
    var stamp=new Date().toLocaleString('ru-RU'),o=document.createElement('div');o.className='nexus-legendary-overlay';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
    o.innerHTML='<div class="nexus-legendary-card"><div class="nexus-legendary-emblem">✦</div><div class="nexus-legendary-eyebrow">ОДИН ШАНС ИЗ 100 000</div><h2>ЛЕГЕНДАРНЫЙ САЙТ!</h2><p>Тебе выпала секретная цветовая тема Nexus RP. Это редкая пасхалка — сохрани момент!</p><div class="nexus-legendary-time"></div><p>Сделай скриншот этого экрана с датой и временем и отправь его в поддержку Nexus RP в Discord. После проверки тебе выдадут <b>1 день NEXUS ELITE</b>.</p><a href="https://discord.gg/gRdeVkG5vf" target="_blank" rel="noopener">Открыть поддержку Nexus RP</a><button class="nexus-legendary-close" type="button">Продолжить просмотр сайта</button></div>';
    document.body.appendChild(o);o.querySelector('.nexus-legendary-time').textContent='Выпало: '+stamp;
    o.querySelector('.nexus-legendary-close').addEventListener('click',function(){o.remove();});o.addEventListener('click',function(e){if(e.target===o)o.remove();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&o.isConnected)o.remove();});
  }

  function init() {
    patchUI();
    injectNexusStyles();
    bindPageTransitions();
    initLegendaryEasterEgg();
    if (path.indexOf('adminroleplay') !== -1) return;
    if (path.indexOf('not-approved') !== -1) return;
    bindTilt();
    fetchPublic().then(applyPublicData);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.NEXUS = { fetchPublic: fetchPublic };
})();

/* Rules tabs — capture phase so they always work */
(function () {
  function activate(tab) {
    if (!tab) return;
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
    tab.classList.add('active');
    var id = tab.getAttribute('data-tab');
    var panel = document.getElementById('panel-' + id);
    if (panel) panel.classList.add('active');
    var indicator = document.getElementById('tabsIndicator');
    var tabs = document.querySelector('.tabs');
    if (indicator && tabs) {
      var tr = tabs.getBoundingClientRect(), er = tab.getBoundingClientRect();
      indicator.style.width = er.width + 'px';
      indicator.style.left = (er.left - tr.left) + 'px';
    }
  }
  document.addEventListener('click', function (e) {
    var tab = e.target.closest && e.target.closest('.tab');
    if (!tab || !tab.closest('.tabs')) return;
    e.preventDefault();
    activate(tab);
  }, true);
  function boot() {
    var first = document.querySelector('.tab.active') || document.querySelector('.tab');
    if (first) setTimeout(function () { activate(first); }, 30);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
