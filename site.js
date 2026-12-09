(function () {
  'use strict';
  var CFG = window.NEXUS_CONFIG || {};
  var API = CFG.apiUrl || '';

  function injectSeo() {
    try {
      if (document.querySelector('meta[data-nexus-seo]')) return;
      var head = document.head || document.getElementsByTagName('head')[0];
      if (!head) return;
      var path = (location.pathname || '/').replace(/\/+$/, '') || '/';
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
      add('name', 'theme-color', '#05040a');
      add('property', 'og:title', document.title || 'Nexus RP');
      add('property', 'og:url', origin + (path === '/' ? '/' : path));
      add('property', 'og:image', origin + '/favicon-144.png');
    } catch (e) {}
  }

  function bindHeader() {
    var header = document.querySelector('header.top');
    if (!header) return;
    var thin = false;

    function setThin(on) {
      if (on === thin) return;
      thin = on;
      if (on) {
        header.classList.add('is-thin');
        header.classList.remove('is-compact', 'is-hidden');
        var links = document.querySelector('.links');
        if (links) links.classList.remove('open');
      } else {
        header.classList.remove('is-thin');
      }
    }

    function update() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      setThin(y > 56);
    }

    /* click thin bar → jump to top / restore nav */
    header.addEventListener('click', function () {
      if (!thin) return;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          update();
        });
      }
    }, { passive: true });
    update();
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
        if (/intelligence/i.test(a.textContent) || a.textContent.trim() === 'Intelligence') {
          a.textContent = 'n.ai';
        }
      });
      if (!document.querySelector('a[href*="alarm.nexusroleplay"]') && document.body) {
        var foot = document.querySelector('footer');
        if (foot) {
          var bar = document.createElement('div');
          bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px 20px;justify-content:center;align-items:center;margin-top:12px';
          bar.innerHTML =
            '<a href="https://alarm.nexusroleplay.ru" target="_blank" rel="noopener" style="color:#7dd3fc;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:#37FFD0;box-shadow:0 0 8px #37FFD0"></span>Север Оператив</a>' +
            '<a href="/m/nexus/intelligence.html" style="color:#c4b5fd;font-weight:600;text-decoration:none">n.ai</a>';
          foot.appendChild(bar);
        }
      }
    } catch (e) {}
  }

  function fetchPublic() {
    if (!API) return Promise.resolve(null);
    var sep = API.indexOf('?') >= 0 ? '&' : '?';
    return fetch(API + sep + 'action=public')
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
        return (
          '<article class="news-card glass tilt-card">' +
          '<div class="news-accent"></div><div class="news-body">' +
          '<div class="news-meta">' +
          (n.date ? '<span class="date">' + esc(n.date) + '</span>' : '') +
          (n.status ? '<span class="news-status">' + esc(n.status) + '</span>' : '') +
          (n.category ? '<span class="news-tag">' + esc(n.category) + '</span>' : '') +
          '</div>' +
          '<h3>' + esc(n.title) + '</h3>' +
          '<p>' + esc(n.body) + '</p></div></article>'
        );
      }).join('');
      bindTilt();
    }
  }

  function bindTilt() {
    document.querySelectorAll('.tilt-card, .glass.card, .member, .feat, .faq-item, .rule-card, .donate-card, .discord-card, .news-card').forEach(function (card) {
      if (card._tiltBound) return;
      if (card.closest && card.closest('.top')) return;
      card._tiltBound = true;
      card.classList.add('tilt-card');
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) translateY(-2px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  function init() {
    patchUI();
    var path = location.pathname || '';
    if (path.indexOf('adminroleplay') !== -1) return;
    if (path.indexOf('not-approved') !== -1) return;
    bindTilt();
    fetchPublic().then(applyPublicData);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.NEXUS = { fetchPublic: fetchPublic };
})();
