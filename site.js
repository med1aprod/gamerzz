(function () {
  'use strict';
  var CFG = window.NEXUS_CONFIG || {};
  var API = CFG.apiUrl || '';

  function bindHeader() {
    var header = document.querySelector('header.top');
    if (!header) return;
    var lastY = window.scrollY || 0;
    var ticking = false;
    var hidden = false;
    var compact = false;

    function update() {
      ticking = false;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      var dy = y - lastY;

      // at very top — full header
      if (y < 12) {
        if (compact) { header.classList.remove('is-compact'); compact = false; }
        if (hidden) { header.classList.remove('is-hidden'); hidden = false; }
      } else {
        // scrolled a bit — slim top bar (still visible)
        if (!compact) { header.classList.add('is-compact'); compact = true; }

        // further down + scrolling down — hide
        if (dy > 10 && y > 140) {
          if (!hidden) {
            header.classList.add('is-hidden');
            hidden = true;
            var links = document.querySelector('.links');
            var btn = document.querySelector('.menu');
            if (links) links.classList.remove('open');
            if (btn) btn.setAttribute('aria-expanded', 'false');
          }
        } else if (dy < -8) {
          // scrolling up — show slim bar again
          if (hidden) { header.classList.remove('is-hidden'); hidden = false; }
        }
      }
      lastY = y;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function patchUI() {
    try {
      bindHeader();
      document.querySelectorAll('a[href*="intelligence"]').forEach(function (a) {
        if (/intelligence/i.test(a.textContent) || a.textContent.trim() === 'Intelligence') a.textContent = 'n.ai';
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
          '</div><h3>' + esc(n.title) + '</h3><p>' + esc(n.body) + '</p></div></article>';
      }).join('');
      bindTilt();
    }
  }

  function bindTilt() {
    document.querySelectorAll('.tilt-card, .glass.card, .member').forEach(function (card) {
      if (card._tiltBound || (card.closest && card.closest('.top'))) return;
      card._tiltBound = true;
      card.classList.add('tilt-card');
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 6) + 'deg) translateY(-2px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  function init() {
    patchUI();
    var path = location.pathname || '';
    if (path.indexOf('adminroleplay') !== -1 || path.indexOf('not-approved') !== -1) return;
    bindTilt();
    fetchPublic().then(applyPublicData);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.NEXUS = { fetchPublic: fetchPublic };
})();
