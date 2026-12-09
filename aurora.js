(function () {
  'use strict';
  // Lightweight visual bootstrap: CSS owns the pearl animation; no canvas or per-frame JS loop.
  if (!document.body) {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
  function init() {
    var path = (location.pathname || '').toLowerCase();
    var isNai = path.indexOf('intelligence') !== -1 || path.indexOf('/m/nexus') !== -1;
    if (isNai) {
      document.body.classList.add('page-nai');
      return;
    }
    if (!document.getElementById('scroll-veil')) {
      var veil = document.createElement('div');
      veil.id = 'scroll-veil';
      veil.setAttribute('aria-hidden', 'true');
      document.body.prepend(veil);
    }
    if (!document.getElementById('nexus-prism-layer')) {
      var pearl = document.createElement('div');
      pearl.id = 'nexus-prism-layer';
      pearl.setAttribute('aria-hidden', 'true');
      document.body.prepend(pearl);
    }
  }
})();
