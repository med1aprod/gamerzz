(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav-links');
  if (toggle && nav) {
    const close = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); };
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', close));
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  }

  document.querySelectorAll('.spotlight').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (event.clientY - rect.top) + 'px');
    });
  });

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const preview = document.getElementById('teamPreview');
  if (preview) {
    fetch('/team.json', { headers: { 'Accept': 'application/json' } })
      .then(response => { if (!response.ok) throw new Error('team unavailable'); return response.json(); })
      .then(data => {
        const members = Array.isArray(data.members) ? data.members.slice(0,4) : [];
        if (!members.length) throw new Error('empty team');
        preview.innerHTML = members.map(member => {
          const name = escapeHTML(member.display_name || member.username || 'Nexus team');
          const handle = escapeHTML('@' + (member.username || ''));
          const role = escapeHTML((member.roles || [])[0] || 'Команда проекта');
          const avatar = safeImage(member.avatar);
          return '<article class="member-card glass"><div class="member-top"><img class="member-avatar" src="' + avatar + '" alt="" loading="lazy"><div><div class="member-name">' + name + '</div><div class="member-handle">' + handle + '</div></div></div><span class="member-role">' + role + '</span></article>';
        }).join('');
      })
      .catch(() => { preview.innerHTML = '<div class="team-loading glass">Команда проекта обновляется. <a href="/team.html">Посмотреть страницу команды →</a></div>'; });
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function safeImage(value) {
    try { const url = new URL(value); return /^https:$/.test(url.protocol) ? escapeHTML(url.href) : '/logo.png'; }
    catch { return '/logo.png'; }
  }
})();