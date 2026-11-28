(function () {
  'use strict';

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

  // Smooth transition on all internal navigation links + bfcache restore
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
    window.__EHOSER_USER__ = user;

    if (headerTarget) {
      const navHtml = NAV_ITEMS.map((item) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'px-3.5 py-1.5 rounded-full font-label-md text-xs font-semibold transition-all duration-200 bg-primary-container text-on-primary-container shadow-[0_0_15px_rgba(245,158,11,0.35)] flex items-center gap-1.5'
          : 'px-3.5 py-1.5 rounded-full font-label-md text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all duration-200 flex items-center gap-1.5';
        return `<a href="${item.href}" class="${cls}" ${isActive ? 'aria-current="page"' : ''}><span class="material-symbols-outlined text-[16px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const mobileNavHtml = NAV_ITEMS.map((item) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'px-3 py-2 rounded-xl bg-primary-container text-on-primary-container font-semibold text-sm flex items-center gap-2'
          : 'px-3 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high text-sm flex items-center gap-2';
        return `<a href="${item.href}" class="${cls}"><span class="material-symbols-outlined text-[18px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const displayName = user ? user.display_name : 'Anmelden';
      const statusText = user ? (user.status_text || 'Online') : 'Gast-Modus';
      const dotClass = user ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400/70';

      headerTarget.innerHTML = `
        <header class="fixed top-0 w-full z-50 bg-surface-container-lowest/85 backdrop-blur-xl border-b border-primary/20 shadow-[0_8px_32px_rgba(0,0,0,0.8)]">
          <div class="h-20 w-full max-w-[1600px] mx-auto px-4 sm:px-8 flex items-center justify-between gap-3">
            <a href="/" class="flex items-center gap-2.5 group shrink-0">
              <div class="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.25)] group-hover:scale-105 transition-transform">
                <span class="material-symbols-outlined text-primary text-[24px]">crown</span>
              </div>
              <div class="flex flex-col">
                <div class="flex items-center gap-0.5">
                  <span class="font-headline-md text-xl font-bold tracking-tight text-primary">ehoser</span>
                  <span class="font-headline-md text-xl font-bold text-secondary">+</span>
                </div>
                <span class="font-label-xs text-[9px] uppercase tracking-widest text-outline -mt-1">Golden Platform</span>
              </div>
            </a>

            <nav class="hidden xl:flex items-center gap-1 px-1.5 py-1 rounded-full bg-surface-container-low shadow-[0_4px_20px_rgba(0,0,0,0.4)] border border-outline-variant/20">
              ${navHtml}
            </nav>

            <div class="flex items-center gap-2">
              <a href="/login/" title="Anmelden / Sprache" class="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/30 text-xs font-mono text-primary transition">
                <span class="material-symbols-outlined text-[15px]">language</span>
                <span id="ehHeaderLangCode">${escHtml(getLang())}</span>
              </a>
              <button id="ehHeaderUserBtn" class="flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container-high border border-primary/20 transition-all shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
                <div class="hidden sm:flex flex-col text-right">
                  <span class="font-label-md text-xs font-semibold text-on-surface">${escHtml(displayName)}</span>
                  <div class="flex items-center justify-end gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span>
                    <span class="font-label-xs text-[10px] text-on-surface-variant">${escHtml(statusText)}</span>
                  </div>
                </div>
                <div class="relative">
                  <div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.3)]">
                    <span class="material-symbols-outlined text-on-primary text-[18px]">${user ? 'person' : 'login'}</span>
                  </div>
                  ${user ? '<div class="absolute -top-1.5 -right-1 w-4 h-4 rounded-full bg-surface-container-highest flex items-center justify-center"><span class="material-symbols-outlined text-primary text-[11px]">crown</span></div>' : ''}
                </div>
              </button>
              <button id="ehMobileMenuBtn" class="xl:hidden w-10 h-10 rounded-xl bg-surface-container-low border border-primary/20 flex items-center justify-center text-primary">
                <span class="material-symbols-outlined">menu</span>
              </button>
            </div>
          </div>
          <div id="ehMobileNav" class="hidden xl:hidden px-4 pb-4 pt-1 bg-surface-container-lowest/95 border-t border-primary/15 grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${mobileNavHtml}
            <a href="/login/" class="px-3 py-2 rounded-xl text-primary hover:bg-surface-container-high text-sm flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">login</span><span>Login</span></a>
            <a href="/register/" class="px-3 py-2 rounded-xl text-primary hover:bg-surface-container-high text-sm flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">person_add</span><span>Registrieren</span></a>
          </div>
        </header>
      `;

      document.getElementById('ehHeaderUserBtn').onclick = () => openAuthModal(user);
      document.getElementById('ehMobileMenuBtn').onclick = () => {
        document.getElementById('ehMobileNav').classList.toggle('hidden');
      };
    }

    if (footerTarget) {
      footerTarget.innerHTML = `
        <footer class="w-full bg-surface-container-lowest/90 backdrop-blur-xl relative z-10 border-t border-primary/15 shadow-[0_-8px_32px_rgba(0,0,0,0.8)]">
          <div class="w-full max-w-[1600px] mx-auto px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">verified_user</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">Sicher &amp; Verschlüsselt</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">bolt</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">Blitzschnell</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">public</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">Weltweit verfügbar</span></div>
              <div class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[18px]">workspace_premium</span><span class="font-label-sm text-[11px] uppercase text-on-surface-variant">Premium Qualität</span></div>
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

    document.dispatchEvent(new CustomEvent('ehoser:ready', { detail: { user } }));
    return user;
  }

  window.EhoserUI = {
    LANGUAGES,
    getLang,
    setLang,
    getToken,
    setToken,
    navigateTo,
    apiFetch,
    showToast,
    escHtml,
    openLegalModal,
    openAuthModal,
    renderAuthGate,
    initShell
  };
})();
