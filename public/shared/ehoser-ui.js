(function () {
  'use strict';

  const THEME_KEY = 'ehoser_theme';
  function applyTheme(theme) {
    const valid = ['golden', 'obsidian', 'emerald', 'lgbtqia'].includes(theme) ? theme : 'golden';
    document.documentElement.setAttribute('data-ehoser-theme', valid);
    try { localStorage.setItem(THEME_KEY, valid); } catch {}
    const isPride = valid === 'lgbtqia';
    const headerBrand = document.getElementById('ehHeaderBrandWord');
    const headerSub = document.getElementById('ehHeaderBrandSub');
    if (headerBrand) headerBrand.textContent = isPride ? 'LGBTQIA' : 'ehoser';
    if (headerSub) headerSub.textContent = isPride ? 'Pride Edition' : '24K Sovereign OS';
    const heroLogo = document.querySelector('.hero-logo-3d');
    if (heroLogo && (heroLogo.textContent.includes('ehoser+@') || heroLogo.textContent.includes('LGBTQIA+@'))) {
      heroLogo.textContent = isPride ? 'LGBTQIA+@' : 'ehoser+@';
    }
    if (document.title.includes('ehoser+') || document.title.includes('LGBTQIA+')) {
      document.title = isPride
        ? document.title.replace(/ehoser\+/g, 'LGBTQIA+')
        : document.title.replace(/LGBTQIA\+/g, 'ehoser+');
    }
    return valid;
  }
  try {
    applyTheme(localStorage.getItem(THEME_KEY) || 'golden');
  } catch {}

  window.tailwind = window.tailwind || {};
  tailwind.config = {
    darkMode: 'class',
    theme: {
      extend: {
        colors: {
          'outline-variant': '#534434',
          'on-tertiary-fixed-variant': '#5c4300',
          'tertiary-fixed': '#ffdf9f',
          'tertiary': '#ffc32d',
          'tertiary-container': '#e0a800',
          'surface-dim': '#17130a',
          'surface-container-high': '#2e291f',
          'surface-container-highest': '#393429',
          'on-tertiary-fixed': '#261a00',
          'surface-variant': '#393429',
          'on-secondary-fixed-variant': '#544600',
          'on-background': '#ebe1d1',
          'surface-tint': '#ffb95f',
          'primary': '#ffc174',
          'primary-fixed-dim': '#ffb95f',
          'inverse-on-surface': '#353025',
          'secondary-fixed-dim': '#e9c400',
          'on-primary-fixed': '#2a1700',
          'background': '#17130a',
          'on-secondary-fixed': '#221b00',
          'surface-bright': '#3e392e',
          'on-tertiary': '#402d00',
          'primary-fixed': '#ffddb8',
          'on-primary': '#472a00',
          'tertiary-fixed-dim': '#f9bd22',
          'error-container': '#93000a',
          'on-secondary': '#3a3000',
          'primary-container': '#f59e0b',
          'surface-container': '#231f15',
          'outline': '#a08e7a',
          'surface-container-lowest': '#110e06',
          'surface-container-low': '#1f1b12',
          'secondary-fixed': '#ffe16d',
          'on-secondary-container': '#725f00',
          'on-surface': '#ebe1d1',
          'inverse-primary': '#855300',
          'inverse-surface': '#ebe1d1',
          'on-primary-container': '#613b00',
          'on-primary-fixed-variant': '#653e00',
          'on-tertiary-container': '#584000',
          'surface': '#17130a',
          'secondary-container': '#ffdb3c',
          'on-surface-variant': '#d8c3ad',
          'error': '#ffb4ab',
          'on-error': '#690005',
          'on-error-container': '#ffdad6',
          'secondary': '#fff9ef'
        },
        borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
        spacing: {
          'space-lg': '1.5rem',
          'space-xs': '0.25rem',
          'margin': '2.5rem',
          'margin-mobile': '1rem',
          'space-xl': '2.5rem',
          'gutter': '1.5rem',
          'gutter-mobile': '1rem',
          'space-sm': '0.5rem',
          'space-md': '1rem'
        },
        fontFamily: {
          'body-lg': ['Outfit', 'sans-serif'],
          'body-md': ['Outfit', 'sans-serif'],
          'body-sm': ['Outfit', 'sans-serif'],
          'headline-xl': ['Syne', 'sans-serif'],
          'headline-lg': ['Syne', 'sans-serif'],
          'headline-md': ['Syne', 'sans-serif'],
          'headline-sm': ['Syne', 'sans-serif'],
          'label-xs': ['JetBrains Mono', 'monospace'],
          'label-sm': ['JetBrains Mono', 'monospace'],
          'label-md': ['JetBrains Mono', 'monospace']
        }
      }
    }
  };

  const NAV_ITEMS = [
    { key: 'home', label: 'Home', href: '/', icon: 'home' },
    { key: 'chat', label: 'Chat', href: '/chat/', icon: 'forum' },
    { key: 'anrufe', label: 'Anrufe', href: '/anrufe/', icon: 'call' },
    { key: 'video', label: 'Video', href: '/video/', icon: 'videocam' },
    { key: 'api', label: 'API', href: '/api-portal/', icon: 'terminal' },
    { key: 'developer', label: 'Developer', href: '/developer/', icon: 'rocket_launch' },
    { key: 'control-center', label: 'Control Center', href: '/control-center/', icon: 'apps' }
  ];

  const LANGUAGES = [
    { code: 'DE', name: 'Deutsch', sub: 'German (Standard)', flag: '🇩🇪' },
    { code: 'EN', name: 'English', sub: 'US / International', flag: '🇬🇧' },
    { code: 'FR', name: 'Français', sub: 'French', flag: '🇫🇷' },
    { code: 'ES', name: 'Español', sub: 'Castellano', flag: '🇪🇸' },
    { code: 'IT', name: 'Italiano', sub: 'Italian', flag: '🇮🇹' },
    { code: 'AR', name: 'العربية', sub: 'Arabic (Gulf)', flag: '🇦🇪' },
    { code: 'JA', name: '日本語', sub: 'Japanese', flag: '🇯🇵' }
  ];

  function getLang() {
    return localStorage.getItem('ehoser_lang') || 'DE';
  }

  function setLang(code) {
    localStorage.setItem('ehoser_lang', code || 'DE');
    document.dispatchEvent(new CustomEvent('ehoser:lang-changed', { detail: { lang: code || 'DE' } }));
  }

  function getToken() {
    return localStorage.getItem('ehoser_plus_token') || '';
  }

  function setToken(t) {
    if (t) localStorage.setItem('ehoser_plus_token', t);
    else localStorage.removeItem('ehoser_plus_token');
  }

  function navigateTo(url) {
    if (!url) return;
    if (document.body) {
      document.body.classList.add('ehoser-leaving');
      setTimeout(() => {
        window.location.href = url;
      }, 170);
    } else {
      window.location.href = url;
    }
  }

  // Global Specular Spotlight on all .gold-glass-card & .legend-card surfaces
  document.addEventListener('pointermove', (e) => {
    const card = e.target && e.target.closest ? e.target.closest('.gold-glass-card, .legend-card') : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  }, { passive: true });

  // Global Ambient 24K Gold Motes (only on pages without custom #cosmic-canvas)
  function mountAmbientGoldDust() {
    if (document.getElementById('cosmic-canvas') || document.getElementById('ehoser-ambient-dust')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cvs = document.createElement('canvas');
    cvs.id = 'ehoser-ambient-dust';
    cvs.className = 'fixed inset-0 w-full h-full pointer-events-none z-0 opacity-70';
    document.body.prepend(cvs);
    const ctx = cvs.getContext('2d');
    let w = 0, h = 0;
    const resize = () => { w = cvs.width = window.innerWidth; h = cvs.height = window.innerHeight; };
    window.addEventListener('resize', resize, { passive: true });
    resize();
    const pridePalette = ['228,3,3', '255,140,0', '255,237,0', '0,128,38', '36,64,142', '115,41,130'];
    const motes = Array.from({ length: 34 }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.22 + 0.06),
      vx: (Math.random() - 0.5) * 0.14,
      a: Math.random() * 0.55 + 0.18,
      pIdx: idx % pridePalette.length
    }));
    const tick = () => {
      if (document.visibilityState === 'visible') {
        const theme = document.documentElement.getAttribute('data-ehoser-theme') || 'golden';
        ctx.clearRect(0, 0, w, h);
        for (const m of motes) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
          if (m.x < -10) m.x = w + 10;
          if (m.x > w + 10) m.x = -10;
          let rgb = '255,214,102';
          if (theme === 'obsidian') rgb = '226,232,240';
          else if (theme === 'emerald') rgb = '52,211,153';
          else if (theme === 'lgbtqia') rgb = pridePalette[m.pIdx];
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${m.a})`;
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function openCommandPalette() {
    const old = document.getElementById('ehoser-cmd-palette');
    if (old) { old.remove(); return; }
    const COMMANDS = [
      { title: 'Startseite (Golden Cockpit)', sub: 'Dashboard & Übersicht', href: '/', icon: 'home', tag: 'Seite' },
      { title: 'Aureus Messenger (Chat)', sub: 'E2EE-Chats, Mitglieder & Aura AI', href: '/chat/', icon: 'forum', tag: 'Seite' },
      { title: 'Voice-HQ (Audio-Anrufe)', sub: 'Echte WebRTC Sprachanrufe', href: '/anrufe/', icon: 'call', tag: 'WebRTC' },
      { title: 'Live Video Studio', sub: 'WebRTC Video-Calls & Screen-Share', href: '/video/', icon: 'videocam', tag: 'WebRTC' },
      { title: 'Control Center (12 Apps)', sub: 'Alle 3D Golden Apps', href: '/control-center/', icon: 'apps', tag: 'Hub' },
      { title: 'ehoser AI Studio (Standard / Thinking / Pro)', sub: 'Groq Multi-Model KI', href: '/control-center/?app=ki', icon: 'smart_toy', tag: 'KI' },
      { title: 'Weltkarte (Satellit & Suche)', sub: 'Interaktive Weltkarte', href: '/control-center/?app=map', icon: 'map', tag: 'App' },
      { title: 'Live-Wetter', sub: 'Wetterdaten weltweit', href: '/control-center/?app=weather', icon: 'partly_cloudy_day', tag: 'App' },
      { title: 'Notizen-Tresor', sub: 'Persönliche Cloud-Notizen', href: '/control-center/?app=notes', icon: 'edit_note', tag: 'App' },
      { title: 'To-Do & Kanban Board', sub: 'Aufgaben & Prioritäten', href: '/control-center/?app=todos', icon: 'check_circle', tag: 'App' },
      { title: 'Spiele-Ecke (Snake, 2048, TTT)', sub: 'Arcade Klassiker', href: '/control-center/?app=games', icon: 'sports_esports', tag: 'Spiel' },
      { title: 'Aureate API Portal', sub: 'API-Keys & Live Sandbox', href: '/api-portal/', icon: 'terminal', tag: 'Dev' },
      { title: 'Developer Console', sub: 'Projekte, Webhooks & Events', href: '/developer/', icon: 'rocket_launch', tag: 'Dev' }
    ];

    const modal = document.createElement('div');
    modal.id = 'ehoser-cmd-palette';
    modal.className = 'fixed inset-0 z-[9998] flex items-start justify-center pt-[12vh] p-4 bg-black/80 backdrop-blur-xl animate-fade-in';
    modal.innerHTML = `
      <div class="w-full max-w-xl rounded-3xl legend-halo-border shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_60px_rgba(245,158,11,0.28)] overflow-hidden">
        <div class="flex items-center gap-3 px-5 py-4 border-b border-primary/20 bg-black/40">
          <span class="material-symbols-outlined text-primary text-[22px]">search</span>
          <input id="ehCmdInput" type="text" placeholder="Wohin möchtest du? (z.B. Chat, KI Pro, Video, Wetter, Snake...)" class="flex-1 bg-transparent text-on-surface placeholder:text-outline text-sm focus:outline-none" autofocus />
          <kbd class="px-2 py-0.5 rounded bg-surface-container-highest text-[10px] font-mono text-outline border border-primary/20">ESC</kbd>
        </div>
        <div id="ehCmdList" class="max-h-[380px] overflow-y-auto p-2.5 flex flex-col gap-1"></div>
        <div class="px-5 py-2.5 border-t border-primary/15 bg-black/40 flex items-center justify-between text-[10px] font-mono text-outline">
          <span>ehoser+ Schnell-Navigation</span>
          <span>Strg + K zum Öffnen</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const inp = modal.querySelector('#ehCmdInput');
    const list = modal.querySelector('#ehCmdList');
    const render = (q = '') => {
      const term = q.trim().toLowerCase();
      const hits = COMMANDS.filter((c) => !term || c.title.toLowerCase().includes(term) || c.sub.toLowerCase().includes(term) || c.tag.toLowerCase().includes(term));
      list.innerHTML = hits.map((c) => `
        <button type="button" data-href="${c.href}" class="eh-cmd-item w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl hover:bg-primary/15 border border-transparent hover:border-primary/35 text-left transition">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-surface-container-high border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <span class="material-symbols-outlined text-[19px]">${c.icon}</span>
            </div>
            <div class="min-w-0">
              <div class="text-sm font-semibold text-on-surface truncate">${escHtml(c.title)}</div>
              <div class="text-[11px] text-outline truncate">${escHtml(c.sub)}</div>
            </div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-surface-container-highest text-primary font-mono text-[10px] shrink-0">${escHtml(c.tag)}</span>
        </button>
      `).join('') || '<div class="p-6 text-center text-xs text-outline">Kein passendes Ziel gefunden.</div>';
      list.querySelectorAll('.eh-cmd-item').forEach((b) => {
        b.onclick = () => { modal.remove(); navigateTo(b.dataset.href); };
      });
    };
    inp.oninput = () => render(inp.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Escape') modal.remove();
      if (e.key === 'Enter') {
        const first = list.querySelector('.eh-cmd-item');
        if (first) first.click();
      }
    };
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    render();
    setTimeout(() => inp.focus(), 20);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountAmbientGoldDust);
  } else {
    mountAmbientGoldDust();
  }

  window.addEventListener('pageshow', () => {
    if (document.body) document.body.classList.remove('ehoser-leaving');
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    try {
      const targetUrl = new URL(href, window.location.href);
      if (targetUrl.origin !== window.location.origin) return;
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;
      e.preventDefault();
      navigateTo(targetUrl.href);
    } catch {}
  });

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token && !headers.Authorization) {
      headers.Authorization = 'Bearer ' + token;
    }
    const res = await fetch(url, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (res.status === 403 && data.code === 'ACCESS_GATE_REQUIRED') {
      window.location.href = '/gate/?next=' + encodeURIComponent(window.location.pathname + window.location.search);
      throw new Error(data.error || 'Zugangscode erforderlich.');
    }
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function showToast(message, type = 'gold') {
    let toast = document.getElementById('ehoser-global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ehoser-global-toast';
      document.body.appendChild(toast);
    }
    const icon = type === 'error' ? 'error' : 'done_all';
    const colorClass = type === 'error' ? 'text-error border-error/40' : 'text-primary border-primary/40';
    toast.className = `fixed bottom-6 right-6 z-[9999] transform transition-all duration-300 px-4 py-3 rounded-xl bg-surface-container-highest/95 backdrop-blur-xl border font-label-sm text-xs shadow-[0_8px_30px_rgba(0,0,0,0.85)] flex items-center gap-2.5 ${colorClass}`;
    toast.innerHTML = `<span class="material-symbols-outlined text-[18px]">${icon}</span><span></span>`;
    toast.querySelector('span:last-child').textContent = message;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.add('translate-y-16', 'opacity-0', 'pointer-events-none');
    }, 2600);
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  function formatBirthday(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    try {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const formatted = dt.toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });
      const now = new Date();
      let age = now.getFullYear() - y;
      if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
      return age >= 0 && age < 130 ? `${formatted} (${age} Jahre)` : formatted;
    } catch {
      return iso;
    }
  }

  function renderAvatarHtml(name, avatarUrl, sizeClass = 'w-10 h-10', extraClass = '') {
    const label = String(name || '?').trim();
    const initials = label.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
    if (avatarUrl && (avatarUrl.startsWith('data:image/') || avatarUrl.startsWith('https://'))) {
      return `<img src="${escHtml(avatarUrl)}" alt="${escHtml(label)}" class="${sizeClass} rounded-full object-cover border border-primary/50 shadow-[0_0_16px_rgba(245,158,11,0.3)] ${extraClass}" />`;
    }
    return `<div class="${sizeClass} rounded-full bg-gradient-to-br from-amber-500/30 via-primary/20 to-surface-container-highest border border-primary/45 text-primary font-bold flex items-center justify-center shadow-[0_0_16px_rgba(245,158,11,0.22)] select-none ${extraClass}">${escHtml(initials)}</div>`;
  }

  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('Bitte eine gültige Bilddatei wählen.'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Bildformat nicht unterstützt.'));
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          let dataUrl = canvas.toDataURL('image/webp', 0.82);
          if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 150000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function startDirectRtcCall(targetUser, mode = 'audio') {
    const res = await apiFetch('/api/rtc/invite', {
      method: 'POST',
      body: JSON.stringify({ toUserId: targetUser.id, mode })
    });
    const base = mode === 'video' ? '/video/' : '/anrufe/';
    navigateTo(`${base}?callId=${encodeURIComponent(res.callId)}&peer=${encodeURIComponent(targetUser.id)}&role=caller&room=${encodeURIComponent(res.roomId)}`);
  }

  async function openUserProfile(userId, opts = {}) {
    if (!userId) return;
    let profile = opts.prefill || null;
    try {
      const data = await apiFetch(`/api/users/${encodeURIComponent(userId)}/profile`);
      if (data.profile) profile = data.profile;
    } catch (err) {
      if (!profile) {
        showToast(err.message || 'Profil nicht verfügbar', 'error');
        return;
      }
    }
    const old = document.getElementById('ehoser-public-profile-modal');
    if (old) old.remove();

    const isSelf = window.__EHOSER_USER__ && Number(window.__EHOSER_USER__.id) === Number(profile.id);
    const bdayLabel = formatBirthday(profile.birthday) || 'Nicht angegeben';
    const joinedLabel = profile.created_at ? String(profile.created_at).slice(0, 10) : '';

    const modal = document.createElement('div');
    modal.id = 'ehoser-public-profile-modal';
    modal.className = 'fixed inset-0 z-[9992] flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#261e10] via-[#161108] to-[#0e0b05] border border-primary/45 shadow-[0_0_80px_rgba(245,158,11,0.32)] overflow-hidden animate-fade-in">
        <div class="h-24 bg-gradient-to-r from-amber-600/35 via-yellow-500/25 to-amber-900/30 relative border-b border-primary/25">
          <button id="ehProfClose" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 flex items-center justify-center text-on-surface border border-primary/30">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <div class="px-6 pb-6 -mt-12 relative">
          <div class="flex items-end justify-between gap-3">
            <div class="p-1 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 shadow-[0_0_30px_rgba(245,158,11,0.45)]">
              ${renderAvatarHtml(profile.display_name, profile.avatar_url, 'w-20 h-20 text-2xl', 'border-2 border-[#161108]')}
            </div>
            <span class="px-3 py-1 rounded-full bg-primary/15 border border-primary/35 text-primary font-mono text-[10px] uppercase font-bold mb-1">${escHtml(profile.tier || 'ehoser+ Mitglied')}</span>
          </div>

          <div class="mt-3">
            <div class="flex items-center gap-2">
              <h3 class="font-headline-sm text-xl font-extrabold text-secondary truncate">${escHtml(profile.display_name)}</h3>
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" title="${escHtml(profile.status_text || 'Online')}"></span>
            </div>
            <div class="text-xs font-mono text-primary/90">@${escHtml(profile.username)} • ${escHtml(profile.status_text || 'Online')}</div>
            ${profile.tagline ? `<p class="mt-2 text-xs italic text-amber-200/90">"${escHtml(profile.tagline)}"</p>` : ''}
          </div>

          <div class="mt-4 grid grid-cols-1 gap-2.5 bg-black/35 rounded-2xl p-4 border border-primary/20 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">cake</span> Geburtstag</span>
              <span class="text-on-surface font-semibold text-right">${escHtml(bdayLabel)}</span>
            </div>
            ${profile.city ? `
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">location_on</span> Standort</span>
              <span class="text-on-surface font-semibold">${escHtml(profile.city)}</span>
            </div>` : ''}
            ${joinedLabel ? `
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">verified</span> Dabei seit</span>
              <span class="text-on-surface font-mono">${escHtml(joinedLabel)}</span>
            </div>` : ''}
            ${profile.bio ? `
            <div class="pt-2 border-t border-outline-variant/25">
              <span class="text-[10px] font-mono uppercase text-outline block mb-1">Über mich</span>
              <p class="text-on-surface-variant leading-relaxed whitespace-pre-wrap">${escHtml(profile.bio)}</p>
            </div>` : ''}
          </div>

          ${!isSelf ? `
          <div class="mt-4 grid grid-cols-3 gap-2">
            <button id="ehProfChatBtn" class="py-2.5 px-2 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-[1.02] transition">
              <span class="material-symbols-outlined text-[16px]">forum</span> Chat
            </button>
            <button id="ehProfAudioBtn" class="py-2.5 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 border border-primary/30 text-primary font-semibold text-xs flex items-center justify-center gap-1.5 transition">
              <span class="material-symbols-outlined text-[16px]">call</span> Anruf
            </button>
            <button id="ehProfVideoBtn" class="py-2.5 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 border border-primary/30 text-primary font-semibold text-xs flex items-center justify-center gap-1.5 transition">
              <span class="material-symbols-outlined text-[16px]">videocam</span> Video
            </button>
          </div>` : `
          <div class="mt-4">
            <a href="/control-center/" class="w-full py-2.5 rounded-xl bg-primary/15 border border-primary/35 text-primary font-bold text-xs flex items-center justify-center gap-2 hover:bg-primary/25 transition">
              <span class="material-symbols-outlined text-[16px]">edit</span> Eigenes Profil &amp; Foto bearbeiten
            </a>
          </div>`}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#ehProfClose').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    const chatBtn = modal.querySelector('#ehProfChatBtn');
    if (chatBtn) {
      chatBtn.onclick = async () => {
        modal.remove();
        if (typeof opts.onStartChat === 'function') {
          opts.onStartChat(profile);
        } else {
          const res = await apiFetch('/api/chat/threads', {
            method: 'POST',
            body: JSON.stringify({ targetUserId: profile.id, category: 'direct', name: profile.display_name })
          });
          navigateTo(`/chat/?thread=${encodeURIComponent(res.thread.id)}`);
        }
      };
    }
    const audioBtn = modal.querySelector('#ehProfAudioBtn');
    if (audioBtn) audioBtn.onclick = () => { modal.remove(); startDirectRtcCall(profile, 'audio'); };
    const videoBtn = modal.querySelector('#ehProfVideoBtn');
    if (videoBtn) videoBtn.onclick = () => { modal.remove(); startDirectRtcCall(profile, 'video'); };
  }

  function openLegalModal(type = 'datenschutz') {
    const old = document.getElementById('ehoser-legal-modal');
    if (old) old.remove();
    const docs = {
      datenschutz: {
        title: 'Datenschutz (ehoser+ Golden Edition)',
        body: 'Deine Kontodaten, Chats, Notizen, Aufgaben und API-Schlüssel werden verschlüsselt und sicher gespeichert. Passwörter werden niemals im Klartext abgelegt (scrypt + Salt).'
      },
      nutzungsbedingungen: {
        title: 'Nutzungsbedingungen',
        body: 'ehoser+ ist dein zentraler Workspace für Kommunikation, KI-Assistenten, Produktivitäts-Tools und API-Entwicklung. API-Schlüssel dürfen niemals öffentlich in Client-Code geteilt werden.'
      },
      impressum: {
        title: 'Impressum & Plattform-Info',
        body: 'ehoser+ Golden Platform • Lokaler & Cloud-fähiger Workspace. Entwickelt auf Basis der Ehoser Control Center Architektur.'
      }
    };
    const d = docs[type] || docs.datenschutz;
    const modal = document.createElement('div');
    modal.id = 'ehoser-legal-modal';
    modal.className = 'fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-surface-container-low border border-primary/30 p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
        <div class="flex items-center justify-between">
          <h3 class="font-headline-sm text-lg font-bold text-primary">${escHtml(d.title)}</h3>
          <button id="legalCloseBtn" class="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-outline hover:text-on-surface">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <p class="text-sm text-on-surface-variant leading-relaxed">${escHtml(d.body)}</p>
        <button id="legalOkBtn" class="w-full py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Verstanden</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#legalCloseBtn').onclick = () => modal.remove();
    modal.querySelector('#legalOkBtn').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  }

  function openAuthModal(user) {
    let modal = document.getElementById('ehoser-auth-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'ehoser-auth-modal';
    modal.className = 'fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-surface-container-low border border-primary/30 p-6 shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col gap-4 animate-fade-in">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
              <span class="material-symbols-outlined">crown</span>
            </div>
            <div>
              <h3 class="font-headline-sm text-lg font-bold text-on-surface">ehoser+ Account</h3>
              <p class="font-label-xs text-[11px] text-outline">${user ? `Angemeldet als: ${escHtml(user.display_name)}` : 'Nicht angemeldet (Gast)'}</p>
            </div>
          </div>
          <button id="ehAuthClose" class="w-8 h-8 rounded-full bg-surface-container-high hover:bg-surface-bright flex items-center justify-center text-outline hover:text-on-surface">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <a href="/login/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">login</span> Login
          </a>
          <a href="/register/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">person_add</span> Registrieren
          </a>
          <a href="/forgot-password/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">lock_reset</span> Reset
          </a>
        </div>

        <form id="ehAuthForm" class="flex flex-col gap-3 pt-1 border-t border-outline-variant/20">
          <div>
            <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Schnell-Anmeldung (Benutzername oder E-Mail)</label>
            <input id="ehAuthUser" type="text" required minlength="3" placeholder="Benutzername oder E-Mail" class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Passwort</label>
            <input id="ehAuthPass" type="password" required minlength="6" placeholder="••••••" class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-sm focus:outline-none focus:border-primary" />
          </div>
          <p id="ehAuthErr" class="text-xs text-error hidden"></p>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-sm shadow-[0_0_20px_rgba(245,158,11,0.35)]">
            Sofort anmelden
          </button>
        </form>

        <div class="pt-2 border-t border-outline-variant/20 flex items-center justify-between text-xs text-outline">
          <span>Session im Browser gespeichert</span>
          ${user ? '<button id="ehLogoutBtn" class="text-error hover:underline font-semibold">Abmelden</button>' : '<a href="/register/" class="text-primary hover:underline font-semibold">Konto erstellen →</a>'}
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const errEl = modal.querySelector('#ehAuthErr');
    modal.querySelector('#ehAuthClose').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    const logoutBtn = modal.querySelector('#ehLogoutBtn');
    if (logoutBtn) {
      logoutBtn.onclick = async () => {
        try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch {}
        setToken('');
        showToast('Erfolgreich abgemeldet');
        modal.remove();
        navigateTo('/login/');
      };
    }
    modal.querySelector('#ehAuthForm').onsubmit = async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: modal.querySelector('#ehAuthUser').value,
            password: modal.querySelector('#ehAuthPass').value
          })
        });
        setToken(data.token);
        showToast(`Angemeldet als ${data.user.display_name}`);
        modal.remove();
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    };
  }

  function renderAuthGate(targetEl, title = 'Anmeldung erforderlich', desc = 'Melde dich mit deinem ehoser+ Konto an oder erstelle kostenlos ein neues Konto, um diesen Bereich zu nutzen.') {
    if (!targetEl) return;
    targetEl.innerHTML = `
      <div class="w-full max-w-lg mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-surface-container-low/95 border border-primary/30 shadow-[0_0_50px_rgba(245,158,11,0.18)] text-center flex flex-col items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
          <span class="material-symbols-outlined text-[30px]">lock_person</span>
        </div>
        <div>
          <h2 class="font-headline-sm text-xl font-bold text-on-surface">${escHtml(title)}</h2>
          <p class="text-sm text-on-surface-variant mt-1.5 leading-relaxed">${escHtml(desc)}</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-3 w-full pt-2">
          <a href="/login/" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-sm flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-[1.02] transition">
            <span class="material-symbols-outlined text-[18px]">login</span>
            <span>Jetzt anmelden</span>
          </a>
          <a href="/register/" class="px-5 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-bright border border-primary/25 text-primary font-semibold text-sm flex items-center gap-2 transition">
            <span class="material-symbols-outlined text-[18px]">person_add</span>
            <span>Konto erstellen</span>
          </a>
        </div>
      </div>
    `;
  }

  async function initShell(activeKey) {
    const headerTarget = document.getElementById('ehoser-header');
    const footerTarget = document.getElementById('ehoser-footer');

    let user = null;
    try {
      const me = await apiFetch('/api/auth/me');
      if (me && me.user) {
        user = me.user;
      } else if (getToken()) {
        setToken('');
      }
    } catch {
      user = null;
    }
    const publicPages = ['/gate/', '/login/', '/register/', '/forgot-password/'];
    if (!user && !publicPages.some((p) => window.location.pathname.startsWith(p))) {
      window.location.href = '/login/';
      return null;
    }
    window.__EHOSER_USER__ = user;
    if (user && user.active_theme) {
      applyTheme(user.active_theme);
    }

    if (headerTarget) {
      const navHtml = NAV_ITEMS.map((item) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'px-3.5 py-1.5 rounded-full font-label-md text-xs nav-active-pill transition-all duration-200 flex items-center gap-1.5'
          : 'px-3.5 py-1.5 rounded-full font-label-md text-xs text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-all duration-200 flex items-center gap-1.5';
        return `<a href="${item.href}" class="${cls}" ${isActive ? 'aria-current="page"' : ''}><span class="material-symbols-outlined text-[16px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const mobileNavHtml = NAV_ITEMS.map((item) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'px-3 py-2 rounded-xl nav-active-pill text-sm flex items-center gap-2'
          : 'px-3 py-2 rounded-xl text-on-surface-variant hover:bg-primary/10 hover:text-primary text-sm flex items-center gap-2';
        return `<a href="${item.href}" class="${cls}"><span class="material-symbols-outlined text-[18px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const displayName = user ? user.display_name : 'Anmelden';
      const statusText = user ? (user.status_text || 'Online') : 'Gast-Modus';
      const dotClass = user ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400/70';

      headerTarget.innerHTML = `
        <header class="fixed top-0 w-full z-50 bg-[#0b0804]/80 backdrop-blur-2xl border-b border-primary/25 shadow-[0_10px_40px_rgba(0,0,0,0.85)]">
          <div class="h-[1.5px] w-full bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"></div>
          <div class="h-[78px] w-full max-w-[1600px] mx-auto px-4 sm:px-8 flex items-center justify-between gap-3">
            <a href="/" class="flex items-center gap-3 group shrink-0">
              <div class="w-10 h-10 rounded-xl legend-halo-border flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.3)] group-hover:scale-105 transition-transform">
                <span class="material-symbols-outlined text-primary text-[22px]" style="font-variation-settings:'FILL' 1;">crown</span>
              </div>
              <div class="flex flex-col">
                <div class="flex items-center gap-0.5">
                  <span id="ehHeaderBrandWord" class="font-headline-md text-xl font-extrabold tracking-tight gold-text-gradient">ehoser</span>
                  <span class="font-headline-md text-xl font-extrabold text-secondary">+</span>
                </div>
                <span id="ehHeaderBrandSub" class="font-label-xs text-[9px] uppercase tracking-[0.24em] text-primary/75 -mt-1">24K Sovereign OS</span>
              </div>
            </a>

            <nav class="hidden xl:flex items-center gap-1 px-2 py-1.5 rounded-full bg-[#141008]/90 shadow-[0_6px_26px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,232,160,0.14)] border border-primary/20 backdrop-blur-xl">
              ${navHtml}
            </nav>

            <div class="flex items-center gap-2">
              <button id="ehCmdBtn" type="button" title="Schnellsuche (Strg+K)" class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#151109]/90 hover:bg-primary/15 border border-primary/25 hover:border-primary/55 text-xs font-mono text-on-surface-variant hover:text-primary transition shadow-inner">
                <span class="material-symbols-outlined text-[15px] text-primary">search</span>
                <span class="text-[11px]">Suche</span>
                <kbd class="px-1.5 py-0.5 rounded bg-black/50 text-[9px] text-primary border border-primary/25">⌘K</kbd>
              </button>
              <button id="ehHeaderUserBtn" title="Account &amp; Sicherheitseinstellungen öffnen" class="flex items-center gap-3 pl-3.5 pr-2 py-1.5 rounded-full legend-halo-border hover:scale-[1.02] transition-all shadow-[0_6px_26px_rgba(0,0,0,0.75),0_0_24px_rgba(245,158,11,0.22)] group">
                <div class="hidden sm:flex flex-col text-right">
                  <div class="flex items-center justify-end gap-1.5">
                    ${user ? `<span class="px-1.5 py-0.5 rounded bg-primary/20 border border-primary/35 text-primary font-mono text-[9px] uppercase font-bold">${escHtml((user.tier || 'STD').replace('ehoser+ ', ''))}</span>` : ''}
                    <span class="font-label-md text-xs font-bold text-secondary group-hover:text-primary transition truncate max-w-[130px]">${escHtml(displayName)}</span>
                  </div>
                  <div class="flex items-center justify-end gap-1.5 mt-0.5">
                    <span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span>
                    <span class="font-label-xs text-[10px] text-on-surface-variant">${escHtml(statusText)}</span>
                    <span class="material-symbols-outlined text-[12px] text-primary/75 group-hover:translate-x-0.5 transition-transform">settings</span>
                  </div>
                </div>
                <div class="relative p-0.5 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-200 to-amber-700 shadow-[0_0_16px_rgba(245,158,11,0.4)]">
                  ${user ? renderAvatarHtml(user.display_name, user.avatar_url, 'w-8 h-8 text-xs', 'border-0') : '<div class="w-8 h-8 rounded-full bg-[#141008] flex items-center justify-center text-primary"><span class="material-symbols-outlined text-[18px]">login</span></div>'}
                </div>
              </button>
              <button id="ehMobileMenuBtn" class="xl:hidden w-10 h-10 rounded-xl bg-[#151109] border border-primary/30 flex items-center justify-center text-primary">
                <span class="material-symbols-outlined">menu</span>
              </button>
            </div>
          </div>
          <div id="ehMobileNav" class="hidden xl:hidden px-4 pb-4 pt-2 bg-[#0b0804]/95 border-t border-primary/20 grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${mobileNavHtml}
            <button type="button" onclick="window.EhoserUI.openCommandPalette()" class="px-3 py-2 rounded-xl text-primary hover:bg-primary/10 text-sm flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">search</span><span>Suche</span></button>
          </div>
        </header>
      `;

      document.getElementById('ehHeaderUserBtn').onclick = () => {
        if (user) navigateTo('/account/');
        else navigateTo('/login/');
      };
      const cmdBtn = document.getElementById('ehCmdBtn');
      if (cmdBtn) cmdBtn.onclick = openCommandPalette;
      document.getElementById('ehMobileMenuBtn').onclick = () => {
        document.getElementById('ehMobileNav').classList.toggle('hidden');
      };
      applyTheme((user && user.active_theme) || localStorage.getItem(THEME_KEY) || 'golden');

      if (user && user.email && user.email.includes('@') && !user.email_verified && activeKey !== 'account' && !document.getElementById('ehVerifyBanner')) {
        const banner = document.createElement('div');
        banner.id = 'ehVerifyBanner';
        banner.className = 'fixed bottom-5 left-5 z-[110] max-w-sm rounded-2xl legend-halo-border p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.88)] flex items-center gap-3';
        banner.innerHTML = `
          <span class="material-symbols-outlined text-amber-400 text-[22px] shrink-0">mark_email_unread</span>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-amber-200">E-Mail noch nicht verifiziert</div>
            <div class="text-[11px] text-on-surface-variant truncate">${escHtml(user.email)}</div>
          </div>
          <button type="button" id="ehVerifyNowBtn" class="px-3 py-1.5 rounded-xl btn-legend-gold text-[11px] font-bold shrink-0">Verifizieren</button>
        `;
        document.body.appendChild(banner);
        document.getElementById('ehVerifyNowBtn').onclick = () => navigateTo('/account/');
      }
    }

    if (footerTarget) {
      footerTarget.innerHTML = `
        <footer class="w-full bg-[#090704]/90 backdrop-blur-2xl relative z-10 border-t border-primary/20 shadow-[0_-10px_40px_rgba(0,0,0,0.85)]">
          <div class="w-full max-w-[1600px] mx-auto px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">verified_user</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">E2EE &amp; Gate</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">bolt</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">Groq Ultra-Speed</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">public</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">WebRTC Global</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">workspace_premium</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">24K Sovereign OS</span></div>
            </div>
            <div class="flex items-center gap-4 text-xs text-outline">
              <button type="button" onclick="window.EhoserUI.openLegalModal('datenschutz')" class="hover:text-primary transition">Datenschutz</button>
              <button type="button" onclick="window.EhoserUI.openLegalModal('nutzungsbedingungen')" class="hover:text-primary transition">Nutzungsbedingungen</button>
              <button type="button" onclick="window.EhoserUI.openLegalModal('impressum')" class="hover:text-primary transition">Impressum</button>
            </div>
          </div>
        </footer>
      `;
    }

    if (user && !window.__EHOSER_RTC_WATCHING) {
      window.__EHOSER_RTC_WATCHING = true;
      const seenInvites = new Set();
      const urlCallId = new URLSearchParams(window.location.search).get('callId');
      if (urlCallId) seenInvites.add(urlCallId);

      const pollInbox = async () => {
        if (document.visibilityState !== 'visible') return;
        try {
          const data = await apiFetch('/api/rtc/inbox');
          const inv = (data.invites || [])[0];
          if (!inv || seenInvites.has(inv.call_id)) return;
          seenInvites.add(inv.call_id);
          showIncomingCallBanner(inv);
        } catch {}
      };
      setTimeout(pollInbox, 1200);
      setInterval(pollInbox, 4000);
    }

    document.dispatchEvent(new CustomEvent('ehoser:ready', { detail: { user } }));
    return user;
  }

  function showIncomingCallBanner(inv) {
    const old = document.getElementById('ehoser-incoming-call');
    if (old) old.remove();
    const banner = document.createElement('div');
    banner.id = 'ehoser-incoming-call';
    banner.className = 'fixed top-24 right-4 sm:right-6 z-[9996] w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-gradient-to-br from-[#281e0c]/95 via-[#18130a]/95 to-[#0b0904]/95 backdrop-blur-2xl border-2 border-primary/70 p-4 shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-fade-in';
    const isVideo = inv.mode === 'video';
    banner.innerHTML = `
      <div class="flex items-center gap-3.5">
        <div class="relative shrink-0">
          ${renderAvatarHtml(inv.from_display_name, inv.from_avatar_url, 'w-12 h-12 text-base')}
          <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-400 text-black flex items-center justify-center animate-bounce">
            <span class="material-symbols-outlined text-[13px]">${isVideo ? 'videocam' : 'call'}</span>
          </span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">Eingehender ${isVideo ? 'Video-Call' : 'Audio-Anruf'}</div>
          <div class="font-bold text-sm text-secondary truncate">${escHtml(inv.from_display_name)}</div>
          <div class="text-[11px] text-outline truncate">@${escHtml(inv.from_username)}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2.5 mt-3.5">
        <button id="ehIncReject" class="py-2 rounded-xl bg-error/20 hover:bg-error/35 text-error border border-error/40 text-xs font-bold flex items-center justify-center gap-1.5 transition">
          <span class="material-symbols-outlined text-[16px]">call_end</span> Ablehnen
        </button>
        <button id="ehIncAccept" class="py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-black text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(52,211,153,0.45)] hover:brightness-110 transition">
          <span class="material-symbols-outlined text-[16px]">${isVideo ? 'videocam' : 'call'}</span> Annehmen
        </button>
      </div>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#ehIncReject').onclick = async () => {
      banner.remove();
      try {
        await apiFetch('/api/rtc/signal', {
          method: 'POST',
          body: JSON.stringify({ callId: inv.call_id, toUserId: inv.from_user_id, mode: inv.mode, roomId: inv.room_id, type: 'reject' })
        });
      } catch {}
    };
    banner.querySelector('#ehIncAccept').onclick = () => {
      banner.remove();
      const base = isVideo ? '/video/' : '/anrufe/';
      navigateTo(`${base}?callId=${encodeURIComponent(inv.call_id)}&peer=${encodeURIComponent(inv.from_user_id)}&role=callee&room=${encodeURIComponent(inv.room_id || inv.call_id)}`);
    };
    setTimeout(() => { if (document.body.contains(banner)) banner.remove(); }, 55000);
  }

  window.EhoserUI = {
    LANGUAGES,
    getLang,
    setLang,
    applyTheme,
    getToken,
    setToken,
    navigateTo,
    apiFetch,
    showToast,
    escHtml,
    formatBirthday,
    renderAvatarHtml,
    compressAvatarFile,
    startDirectRtcCall,
    openUserProfile,
    openLegalModal,
    openAuthModal,
    openCommandPalette,
    renderAuthGate,
    initShell
  };
})();
