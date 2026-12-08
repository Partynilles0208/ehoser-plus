(function () {
  'use strict';

  const { apiFetch, showToast, escHtml } = window.EhoserUI;

  const IMPORTANT_APPS = [
    {
      id: 'ki',
      title: 'ehoser AI Studio',
      desc: '3 KI-Modelle via Groq: Standard, Thinking (Reasoning) & Pro (120B Flaggschiff).',
      badge: '3 KI-Modelle',
      cat: 'ki',
      asset: '/shared/assets/app-ki.jpg'
    },
    {
      id: 'map',
      title: 'Weltkarte',
      desc: 'Interaktive OpenStreetMap- & Satellitenkarte mit Ortssuche & Schnellzielen.',
      badge: 'Leaflet Live',
      cat: 'ki',
      asset: '/shared/assets/app-map.jpg'
    },
    {
      id: 'weather',
      title: 'Live-Wetter',
      desc: 'Echtzeit-Temperatur, Wind, Luftfeuchte & Schnellauswahl weltweit.',
      badge: 'Open-Meteo',
      cat: 'ki',
      asset: '/shared/assets/app-weather.jpg'
    },
    {
      id: 'news',
      title: 'Nachrichten',
      desc: 'Aktuelle Tagesschau- & Tech-Headlines mit Suchfilter im Control Center.',
      badge: 'Live Feed',
      cat: 'ki',
      asset: '/shared/assets/app-news.jpg'
    },
    {
      id: 'secrets',
      title: 'ehoser Secrets',
      desc: 'Geheimnisse mit Passcode schützen & gezielt vertraute Nutzer zum Mitlesen entsperren.',
      badge: 'Passcode Tresor',
      cat: 'prod',
      asset: '/shared/assets/app-security.jpg'
    },
    {
      id: 'notes',
      title: 'Notizen-Tresor',
      desc: 'Notizen anheften, bearbeiten, durchsuchen und in der Cloud speichern.',
      badge: 'Cloud Sync',
      cat: 'prod',
      asset: '/shared/assets/app-notes.jpg'
    },
    {
      id: 'todos',
      title: 'To-Do & Kanban',
      desc: 'Kanban-Board mit Prioritäten, Fortschrittsbalken & Status-Wechsel.',
      badge: 'Produktivität',
      cat: 'prod',
      asset: '/shared/assets/app-todos.jpg'
    },
    {
      id: 'calc',
      title: 'Taschenrechner',
      desc: 'Wissenschaftlicher Rechner mit Tastatur-Support, Verlauf & Funktionen.',
      badge: 'Wissenschaft',
      cat: 'prod',
      asset: '/shared/assets/app-calc.jpg'
    },
    {
      id: 'sites',
      title: 'Sites Studio',
      desc: 'Eigene Microsites mit Live-Vorschau erstellen und sicher veröffentlichen.',
      badge: 'Web Builder',
      cat: 'prod',
      asset: '/shared/assets/app-sites.jpg'
    },
    {
      id: 'security',
      title: 'Passwort & Hash',
      desc: 'Entropie-Meter, Crypto-Passwörter, SHA-256 & Base64-Konverter.',
      badge: 'Web Crypto',
      cat: 'dev',
      asset: '/shared/assets/app-security.jpg'
    },
    {
      id: 'qr',
      title: 'QR-Code Studio',
      desc: 'QR-Codes im Golden- oder Classic-Look erzeugen & als PNG laden.',
      badge: 'Studio HD',
      cat: 'dev',
      asset: '/shared/assets/app-qr.jpg'
    },
    {
      id: 'sandbox',
      title: 'JSON & JS Sandbox',
      desc: 'JSON formatieren/komprimieren & JavaScript inkl. console.log testen.',
      badge: 'Dev Tool',
      cat: 'dev',
      asset: '/shared/assets/app-sandbox.jpg'
    },
    {
      id: 'games',
      title: 'Spiele-Welt & Coins',
      desc: '2.000+ KI-geprüfte HTML5-Spiele, Altersfilter, Waffen-Sperre & +1 Coin/Minute verdienen.',
      badge: 'Arcade + Coins',
      cat: 'games',
      asset: '/shared/assets/app-games.jpg'
    }
  ];

  let activeCat = 'all';
  let searchQuery = '';
  let activeCleanup = null;

  function renderAppsGrid() {
    const grid = document.getElementById('appsGrid');
    const isKindly = Boolean(window.__EHOSER_USER__ && (window.__EHOSER_USER__.isKindly || window.__EHOSER_USER__.account_type === 'kindly'));
    const filtered = IMPORTANT_APPS.filter((a) => {
      if (isKindly && a.id === 'sandbox') return false;
      const catOk = activeCat === 'all' || a.cat === activeCat;
      const qOk = !searchQuery || a.title.toLowerCase().includes(searchQuery) || a.desc.toLowerCase().includes(searchQuery);
      return catOk && qOk;
    });

    if (!filtered.length) {
      grid.innerHTML = '<div class="col-span-full p-8 text-center text-outline">Keine passende App gefunden.</div>';
      return;
    }

    grid.innerHTML = filtered.map((app) => `
      <button data-app-id="${app.id}" class="cc-app-card gold-glass-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 group border border-primary/20 hover:border-primary/55 bg-gradient-to-b from-[#231b0e]/85 to-[#141008]/95 shadow-[0_8px_28px_rgba(0,0,0,0.65)] transition-all hover:-translate-y-0.5">
        <div class="flex items-start justify-between gap-3">
          <div class="p-0.5 rounded-2xl bg-gradient-to-tr from-amber-500/70 via-yellow-300/60 to-amber-800/60 shadow-[0_0_20px_rgba(245,158,11,0.25)] group-hover:scale-105 transition-transform">
            <img src="${escHtml(app.asset)}" alt="${escHtml(app.title)}" class="w-14 h-14 rounded-2xl object-cover bg-[#141008]" loading="lazy" />
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-primary font-mono text-[10px] font-semibold border border-primary/20">${escHtml(app.badge)}</span>
        </div>
        <div>
          <h3 class="font-headline-sm text-base font-bold text-on-surface group-hover:text-primary transition-colors">${escHtml(app.title)}</h3>
          <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">${escHtml(app.desc)}</p>
        </div>
        <div class="flex items-center justify-between text-xs font-mono text-primary pt-2.5 border-t border-outline-variant/20">
          <span>App öffnen</span>
          <span class="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
        </div>
      </button>
    `).join('');

    grid.querySelectorAll('.cc-app-card').forEach((card) => {
      card.onclick = () => openApp(card.dataset.appId);
    });
  }

  function closeRunner() {
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch {}
      activeCleanup = null;
    }
    document.getElementById('appRunnerView').classList.add('hidden');
    document.getElementById('appRunnerView').classList.remove('flex');
    document.getElementById('appsHubView').classList.remove('hidden');
  }

  function openApp(appId) {
    const app = IMPORTANT_APPS.find((a) => a.id === appId);
    if (!app) return;
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch {}
      activeCleanup = null;
    }
    document.getElementById('appsHubView').classList.add('hidden');
    const runner = document.getElementById('appRunnerView');
    runner.classList.remove('hidden');
    runner.classList.add('flex');
    document.getElementById('runnerTitle').textContent = app.title;
    document.getElementById('runnerDesc').textContent = app.desc;
    document.getElementById('runnerBadge').textContent = app.badge;
    const assetEl = document.getElementById('runnerAssetImg');
    if (assetEl) assetEl.src = app.asset;

    const container = document.getElementById('runnerContent');
    container.innerHTML = '';
    const builders = {
      ki: buildKIApp,
      map: buildMapApp,
      weather: buildWeatherApp,
      news: buildNewsApp,
      notes: buildNotesApp,
      secrets: buildSecretsApp,
      todos: buildTodosApp,
      calc: buildCalcApp,
      sites: buildSitesApp,
      security: buildSecurityApp,
      qr: buildQRApp,
      sandbox: buildSandboxApp,
      games: buildGamesApp
    };
    if (builders[appId]) activeCleanup = builders[appId](container) || null;
  }

  // ── 1. EHOSER AI STUDIO (STANDARD / THINKING / PRO VIA GROQ) ──────────────
  function buildKIApp(root) {
    const MODELS = [
      { id: 'standard', name: 'ehoser AI Standard', sub: 'Blitzschnell (Groq Llama 8B)', icon: 'bolt' },
      { id: 'thinking', name: 'ehoser AI Thinking', sub: 'Reasoning & Logik (Groq Qwen 3)', icon: 'psychology' },
      { id: 'pro', name: 'ehoser AI Pro', sub: 'Flaggschiff-Experte (Groq 120B)', icon: 'workspace_premium' }
    ];
    let selectedTier = localStorage.getItem('ehoser_ai_tier') || 'standard';
    const history = JSON.parse(localStorage.getItem('ehoser_ki_history') || '[]');
    if (!history.length) {
      history.push({ role: 'assistant', content: 'Willkommen im ehoser AI Studio. Wähle oben zwischen ehoser AI Standard, Thinking oder Pro und stelle deine Frage.', provider: 'ehoser AI System' });
    }

    root.innerHTML = `
      <div class="flex flex-col gap-3 h-[520px]">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2" id="kiModelSelector"></div>
        <div class="flex flex-wrap items-center gap-2">
          <button class="ki-q px-3 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs flex items-center gap-1.5"><span class="material-symbols-outlined text-[15px] text-primary">menu_book</span> Thema erklären</button>
          <button class="ki-q px-3 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs flex items-center gap-1.5"><span class="material-symbols-outlined text-[15px] text-primary">summarize</span> Text zusammenfassen</button>
          <button class="ki-q px-3 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs flex items-center gap-1.5"><span class="material-symbols-outlined text-[15px] text-primary">code</span> Code-Architektur</button>
          <button id="kiMemToggleBtn" class="px-3 py-1.5 rounded-lg bg-primary/15 border border-primary/30 text-primary text-xs font-semibold flex items-center gap-1.5"><span class="material-symbols-outlined text-[15px]">psychology</span> <span id="kiMemCount">Gedächtnis</span></button>
          <button id="kiClearBtn" class="ml-auto px-3 py-1.5 rounded-lg bg-surface-container-highest text-error text-xs flex items-center gap-1"><span class="material-symbols-outlined text-[15px]">delete_sweep</span> Verlauf leeren</button>
        </div>
        <div id="kiMemPanel" class="hidden p-3 rounded-xl bg-surface-container-lowest border border-primary/25 flex flex-col gap-2">
          <div class="flex gap-2">
            <input id="kiMemInput" type="text" maxlength="140" placeholder="Was soll sich ehoser AI merken?" class="flex-1 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs focus:outline-none focus:border-primary" />
            <button id="kiMemAddBtn" type="button" class="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold">Merken</button>
          </div>
          <div id="kiMemChips" class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto"></div>
        </div>
        <div id="kiChatBox" class="flex-1 overflow-y-auto bg-surface-container-lowest rounded-2xl p-4 flex flex-col gap-3 border border-primary/20"></div>
        <div class="flex gap-2">
          <input id="kiPromptInput" type="text" placeholder="Frag ehoser AI etwas..." class="flex-1 px-4 py-3 rounded-xl bg-surface-container-lowest border border-primary/25 text-sm focus:outline-none focus:border-primary" />
          <button id="kiSendBtn" class="px-5 py-3 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-sm flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[18px]">send</span>
            <span>Senden</span>
          </button>
        </div>
      </div>
    `;

    const selBox = root.querySelector('#kiModelSelector');
    function renderModelTabs() {
      selBox.innerHTML = MODELS.map((m) => {
        const active = m.id === selectedTier;
        return `
          <button type="button" data-tier="${m.id}" class="ki-tier-btn p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${active ? 'bg-primary/20 border-primary shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'bg-surface-container-lowest border-outline-variant/30 hover:border-primary/40'}">
            <div class="w-9 h-9 rounded-lg ${active ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-primary'} flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[20px]">${m.icon}</span>
            </div>
            <div class="min-w-0">
              <div class="text-xs font-bold ${active ? 'text-primary' : 'text-on-surface'} truncate">${m.name}</div>
              <div class="text-[10px] text-outline truncate">${m.sub}</div>
            </div>
          </button>
        `;
      }).join('');
      selBox.querySelectorAll('.ki-tier-btn').forEach((b) => {
        b.onclick = () => {
          selectedTier = b.dataset.tier;
          localStorage.setItem('ehoser_ai_tier', selectedTier);
          renderModelTabs();
        };
      });
    }

    const box = root.querySelector('#kiChatBox');
    function render() {
      box.innerHTML = history.map((m) => `
        <div class="flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}">
          <span class="text-[10px] font-mono text-outline mb-0.5">${m.role === 'user' ? 'Du' : escHtml(m.provider || 'ehoser AI')}</span>
          <div class="max-w-[88%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${m.role === 'user' ? 'bg-primary-container text-on-primary-container font-medium' : 'bg-surface-container-high border border-primary/15 text-on-surface'}">${escHtml(m.content)}</div>
        </div>
      `).join('');
      box.scrollTop = box.scrollHeight;
      localStorage.setItem('ehoser_ki_history', JSON.stringify(history.slice(-30)));
    }

    async function send() {
      const inp = root.querySelector('#kiPromptInput');
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      history.push({ role: 'user', content: txt });
      render();
      try {
        const res = await apiFetch('/api/ki', {
          method: 'POST',
          body: JSON.stringify({ messages: history, modelTier: selectedTier })
        });
        history.push({ role: 'assistant', content: res.reply, provider: res.provider });
      } catch (err) {
        history.push({ role: 'assistant', content: 'Fehler: ' + err.message, provider: 'System' });
      }
      render();
    }

    root.querySelector('#kiSendBtn').onclick = send;
    root.querySelector('#kiPromptInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    root.querySelector('#kiClearBtn').onclick = () => {
      history.length = 0;
      history.push({ role: 'assistant', content: 'Verlauf geleert. Wähle dein ehoser AI Modell und starte neu.', provider: 'ehoser AI' });
      render();
    };
    root.querySelectorAll('.ki-q').forEach((b) => {
      b.onclick = () => {
        const inp = root.querySelector('#kiPromptInput');
        const label = b.textContent.replace(b.querySelector('span')?.textContent || '', '').trim();
        inp.value = label + ': ';
        inp.focus();
      };
    });
    renderModelTabs();
    render();

    function renderKiMemories(facts) {
      const list = Array.isArray(facts) ? facts : [];
      const cnt = root.querySelector('#kiMemCount');
      if (cnt) cnt.textContent = `Gedächtnis (${list.length})`;
      const chips = root.querySelector('#kiMemChips');
      if (!chips) return;
      chips.innerHTML = list.length
        ? list.slice(0, 10).map((f) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-[11px] text-primary">${escHtml(f.text)} <button type="button" data-del-ki-mem="${escHtml(f.id)}" class="hover:text-error font-bold">✕</button></span>`).join('')
        : '<span class="text-[11px] text-outline italic">Noch keine Erinnerungen gespeichert.</span>';
      chips.querySelectorAll('[data-del-ki-mem]').forEach((b) => {
        b.onclick = async () => {
          try {
            const res = await apiFetch(`/api/ai/memory?id=${encodeURIComponent(b.dataset.delKiMem)}`, { method: 'DELETE' });
            renderKiMemories(res.memory?.facts || []);
          } catch {}
        };
      });
    }
    apiFetch('/api/ai/memory').then((r) => renderKiMemories(r.memory?.facts || [])).catch(() => {});
    root.querySelector('#kiMemToggleBtn').onclick = () => root.querySelector('#kiMemPanel').classList.toggle('hidden');
    root.querySelector('#kiMemAddBtn').onclick = async () => {
      const inp = root.querySelector('#kiMemInput');
      const text = inp.value.trim();
      if (!text) return;
      try {
        const res = await apiFetch('/api/ai/memory', { method: 'POST', body: JSON.stringify({ text }) });
        inp.value = '';
        renderKiMemories(res.memory?.facts || []);
      } catch {}
    };
  }

  // ── 2. WELTKARTE (LEAFLET) ────────────────────────────────────────────────
  function buildMapApp(root) {
    root.innerHTML = `
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap gap-2">
          <input id="mapQuery" type="text" placeholder="Ort suchen (z.B. Berlin, München, Zürich)..." class="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
          <button id="mapSearchBtn" class="px-4 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-xs">Suchen</button>
          <button id="mapLayerBtn" class="px-4 py-2.5 rounded-xl bg-surface-container-high text-primary text-xs font-semibold">Satellit wechseln</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[['Berlin', 52.52, 13.405], ['München', 48.137, 11.576], ['Zürich', 47.376, 8.541], ['Wien', 48.208, 16.373], ['New York', 40.712, -74.006]].map(([name, lat, lon]) => `
            <button data-jump="${lat},${lon},${name}" class="px-3 py-1 rounded-lg bg-surface-container-high hover:bg-primary/20 text-xs text-on-surface-variant hover:text-primary transition">${name}</button>
          `).join('')}
        </div>
        <div id="leafletMapBox" class="w-full h-[420px] rounded-2xl overflow-hidden border border-primary/25 bg-surface-container-lowest"></div>
      </div>
    `;
    if (typeof L === 'undefined') {
      root.querySelector('#leafletMapBox').innerHTML = '<div class="p-8 text-center text-outline">Leaflet Bibliothek offline – Kartenkacheln benötigen Internetverbindung.</div>';
      return;
    }
    const map = L.map(root.querySelector('#leafletMapBox')).setView([52.52, 13.405], 11);
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: '© Esri' });
    let isSat = false;
    let marker = L.marker([52.52, 13.405]).addTo(map).bindPopup('Berlin — ehoser+').openPopup();

    root.querySelector('#mapLayerBtn').onclick = () => {
      isSat = !isSat;
      if (isSat) { map.removeLayer(osm); sat.addTo(map); root.querySelector('#mapLayerBtn').textContent = 'Standardkarte'; }
      else { map.removeLayer(sat); osm.addTo(map); root.querySelector('#mapLayerBtn').textContent = 'Satellit wechseln'; }
    };
    root.querySelectorAll('[data-jump]').forEach((b) => {
      b.onclick = () => {
        const [lat, lon, name] = b.dataset.jump.split(',');
        map.setView([Number(lat), Number(lon)], 12);
        if (marker) map.removeLayer(marker);
        marker = L.marker([Number(lat), Number(lon)]).addTo(map).bindPopup(name).openPopup();
      };
    });
    async function searchPlace() {
      const q = root.querySelector('#mapQuery').value.trim();
      if (!q) return;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`);
        const arr = await res.json();
        if (!arr.length) return showToast('Ort nicht gefunden', 'error');
        const lat = Number(arr[0].lat), lon = Number(arr[0].lon);
        map.setView([lat, lon], 12);
        if (marker) map.removeLayer(marker);
        marker = L.marker([lat, lon]).addTo(map).bindPopup(arr[0].display_name).openPopup();
      } catch {
        showToast('Suche fehlgeschlagen', 'error');
      }
    }
    root.querySelector('#mapSearchBtn').onclick = searchPlace;
    root.querySelector('#mapQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') searchPlace(); });
    setTimeout(() => map.invalidateSize(), 150);
    return () => map.remove();
  }

  // ── 3. LIVE WETTER ────────────────────────────────────────────────────────
  function buildWeatherApp(root) {
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex gap-2">
          <input id="weatherCity" type="text" value="Berlin" placeholder="Stadt eingeben..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <button id="weatherSearchBtn" class="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Abrufen</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${['Berlin', 'München', 'Hamburg', 'Zürich', 'Wien', 'London'].map((c) => `<button data-wc="${c}" class="px-3 py-1 rounded-lg bg-surface-container-high hover:text-primary text-xs">${c}</button>`).join('')}
        </div>
        <div id="weatherCard" class="p-6 rounded-2xl bg-gradient-to-br from-[#231b0e] to-[#110e06] border border-primary/25 shadow-xl">Lädt Wetterdaten...</div>
      </div>
    `;
    async function load(cityOverride) {
      if (cityOverride) root.querySelector('#weatherCity').value = cityOverride;
      const city = root.querySelector('#weatherCity').value.trim() || 'Berlin';
      const card = root.querySelector('#weatherCard');
      try {
        const d = await apiFetch(`/api/weather?city=${encodeURIComponent(city)}`);
        const c = d.current || {};
        card.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div class="font-label-xs text-xs uppercase text-primary">Live Open-Meteo</div>
              <h3 class="font-headline-lg text-3xl font-bold text-on-surface mt-1">${escHtml(d.location)}</h3>
            </div>
            <div class="text-5xl font-extrabold text-primary">${c.temperature_2m ?? '–'}°C</div>
          </div>
          <div class="grid grid-cols-3 gap-3 mt-6">
            <div class="p-3.5 rounded-xl bg-surface-container-high/80"><span class="text-xs text-outline block">Gefühlt</span><strong class="text-lg">${c.apparent_temperature ?? '–'}°C</strong></div>
            <div class="p-3.5 rounded-xl bg-surface-container-high/80"><span class="text-xs text-outline block">Luftfeuchte</span><strong class="text-lg">${c.relative_humidity_2m ?? '–'}%</strong></div>
            <div class="p-3.5 rounded-xl bg-surface-container-high/80"><span class="text-xs text-outline block">Wind</span><strong class="text-lg">${c.wind_speed_10m ?? '–'} km/h</strong></div>
          </div>
        `;
      } catch (err) {
        card.innerHTML = `<div class="text-error text-sm">${escHtml(err.message)}</div>`;
      }
    }
    root.querySelectorAll('[data-wc]').forEach((b) => { b.onclick = () => load(b.dataset.wc); });
    root.querySelector('#weatherSearchBtn').onclick = () => load();
    root.querySelector('#weatherCity').addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
    load();
  }

  // ── 4. NACHRICHTEN ────────────────────────────────────────────────────────
  function buildNewsApp(root) {
    let allItems = [];
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center gap-2">
          <button data-nc="de" class="news-cat px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold">Deutschland (Tagesschau)</button>
          <button data-nc="tech" class="news-cat px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold">Tech Pulse</button>
          <input id="newsFilterInput" placeholder="Schlagzeilen filtern..." class="ml-auto px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs" />
        </div>
        <div id="newsFeedList" class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1"></div>
      </div>
    `;
    function renderFeed() {
      const q = root.querySelector('#newsFilterInput').value.trim().toLowerCase();
      const filtered = allItems.filter((n) => !q || n.title.toLowerCase().includes(q) || (n.summary || '').toLowerCase().includes(q));
      root.querySelector('#newsFeedList').innerHTML = filtered.map((n) => `
        <a href="${escHtml(n.url)}" target="_blank" rel="noopener noreferrer" class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 hover:border-primary/50 transition flex flex-col justify-between gap-2">
          <div>
            <span class="font-mono text-[10px] text-primary uppercase">${escHtml(n.source)}</span>
            <h4 class="font-semibold text-sm text-on-surface mt-1">${escHtml(n.title)}</h4>
            <p class="text-xs text-on-surface-variant mt-1 line-clamp-2">${escHtml(n.summary)}</p>
          </div>
          <span class="text-[10px] font-mono text-outline">Artikel öffnen →</span>
        </a>
      `).join('') || '<div class="text-sm text-outline p-4">Keine passenden Meldungen.</div>';
    }
    async function loadNews(cat) {
      root.querySelector('#newsFeedList').innerHTML = '<div class="text-sm text-outline p-4">Lädt Schlagzeilen...</div>';
      const data = await apiFetch(`/api/news?category=${encodeURIComponent(cat)}`);
      allItems = data.items || [];
      renderFeed();
    }
    root.querySelector('#newsFilterInput').oninput = renderFeed;
    root.querySelectorAll('.news-cat').forEach((btn) => {
      btn.onclick = () => {
        root.querySelectorAll('.news-cat').forEach((b) => {
          b.className = b === btn ? 'news-cat px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold' : 'news-cat px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold';
        });
        loadNews(btn.dataset.nc);
      };
    });
    loadNews('de');
  }

  // ── 5. NOTIZEN-TRESOR ─────────────────────────────────────────────────────
  function buildNotesApp(root) {
    if (!window.__EHOSER_USER__) {
      window.EhoserUI.renderAuthGate(root, 'Notizen-Tresor – Anmeldung erforderlich', 'Melde dich an, um deine persönlichen Cloud-Notizen sicher zu speichern.');
      return;
    }
    let notesCache = [];
    let editingId = null;
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-5 flex flex-col gap-3">
          <input id="noteTitle" placeholder="Titel der Notiz..." class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <textarea id="noteContent" rows="6" placeholder="Inhalt schreiben..." class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm"></textarea>
          <div class="flex gap-2">
            <button id="saveNoteBtn" class="flex-1 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Notiz speichern</button>
            <button id="cancelEditNoteBtn" class="hidden px-3 py-2.5 rounded-xl bg-surface-container-high text-xs">Abbrechen</button>
          </div>
        </div>
        <div class="md:col-span-7 flex flex-col gap-2.5">
          <input id="noteSearch" placeholder="Notizen durchsuchen..." class="px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs" />
          <div id="notesList" class="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto"></div>
        </div>
      </div>
    `;
    function renderList() {
      const q = root.querySelector('#noteSearch').value.trim().toLowerCase();
      const filtered = notesCache.filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
      root.querySelector('#notesList').innerHTML = filtered.map((n) => `
        <div class="p-3.5 rounded-xl bg-surface-container-lowest border ${n.pinned ? 'border-primary/60' : 'border-outline-variant/30'} flex justify-between gap-3">
          <div class="min-w-0">
            <div class="font-bold text-sm text-primary flex items-center gap-1.5">
              ${n.pinned ? '<span class="material-symbols-outlined text-[15px]">push_pin</span>' : ''}
              <span>${escHtml(n.title)}</span>
            </div>
            <p class="text-xs text-on-surface-variant whitespace-pre-wrap mt-1">${escHtml(n.content)}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0 self-start">
            <button data-pin-note="${n.id}" class="text-outline hover:text-primary text-xs" title="Anheften"><span class="material-symbols-outlined text-[16px]">push_pin</span></button>
            <button data-edit-note="${n.id}" class="text-outline hover:text-primary text-xs" title="Bearbeiten"><span class="material-symbols-outlined text-[16px]">edit</span></button>
            <button data-del-note="${n.id}" class="text-error hover:underline text-xs">Löschen</button>
          </div>
        </div>
      `).join('') || '<div class="text-sm text-outline">Noch keine Notizen.</div>';
      root.querySelectorAll('[data-pin-note]').forEach((b) => {
        b.onclick = async () => {
          const n = notesCache.find((x) => String(x.id) === String(b.dataset.pinNote));
          if (!n) return;
          await apiFetch(`/api/apps/notes/${n.id}`, { method: 'PUT', body: JSON.stringify({ title: n.title, content: n.content, pinned: !n.pinned }) });
          load();
        };
      });
      root.querySelectorAll('[data-edit-note]').forEach((b) => {
        b.onclick = () => {
          const n = notesCache.find((x) => String(x.id) === String(b.dataset.editNote));
          if (!n) return;
          editingId = n.id;
          root.querySelector('#noteTitle').value = n.title;
          root.querySelector('#noteContent').value = n.content;
          root.querySelector('#saveNoteBtn').textContent = 'Änderung speichern';
          root.querySelector('#cancelEditNoteBtn').classList.remove('hidden');
        };
      });
      root.querySelectorAll('[data-del-note]').forEach((b) => {
        b.onclick = async () => {
          await apiFetch(`/api/apps/notes/${b.dataset.delNote}`, { method: 'DELETE' });
          load();
        };
      });
    }
    async function load() {
      const data = await apiFetch('/api/apps/notes');
      notesCache = data.notes || [];
      renderList();
    }
    root.querySelector('#noteSearch').oninput = renderList;
    root.querySelector('#cancelEditNoteBtn').onclick = () => {
      editingId = null;
      root.querySelector('#noteTitle').value = '';
      root.querySelector('#noteContent').value = '';
      root.querySelector('#saveNoteBtn').textContent = 'Notiz speichern';
      root.querySelector('#cancelEditNoteBtn').classList.add('hidden');
    };
    root.querySelector('#saveNoteBtn').onclick = async () => {
      const title = root.querySelector('#noteTitle').value.trim();
      const content = root.querySelector('#noteContent').value.trim();
      if (!title && !content) return;
      if (editingId) {
        await apiFetch(`/api/apps/notes/${editingId}`, { method: 'PUT', body: JSON.stringify({ title: title || 'Notiz', content }) });
        editingId = null;
        root.querySelector('#saveNoteBtn').textContent = 'Notiz speichern';
        root.querySelector('#cancelEditNoteBtn').classList.add('hidden');
      } else {
        await apiFetch('/api/apps/notes', { method: 'POST', body: JSON.stringify({ title: title || 'Notiz', content }) });
      }
      root.querySelector('#noteTitle').value = '';
      root.querySelector('#noteContent').value = '';
      showToast('Notiz gespeichert!');
      load();
    };
    load();
  }

  // ── 5b. EHOSER SECRETS ────────────────────────────────────────────────────
  function buildSecretsApp(root) {
    if (window.EhoserSecrets && typeof window.EhoserSecrets.mount === 'function') {
      return window.EhoserSecrets.mount(root);
    }
    root.innerHTML = '<div class="p-6 text-sm text-error">ehoser Secrets Modul konnte nicht geladen werden.</div>';
  }

  // ── 6. TO-DO & KANBAN ─────────────────────────────────────────────────────
  function buildTodosApp(root) {
    if (!window.__EHOSER_USER__) {
      window.EhoserUI.renderAuthGate(root, 'Aufgaben-Board – Anmeldung erforderlich', 'Melde dich an, um dein persönliches Kanban-Board zu verwalten.');
      return;
    }
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap gap-2">
          <input id="todoInput" placeholder="Neue Aufgabe hinzufügen..." class="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <select id="todoPriority" class="px-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs text-primary">
            <option value="normal">Priorität: Normal</option>
            <option value="high">Priorität: Hoch</option>
            <option value="low">Priorität: Niedrig</option>
          </select>
          <button id="addTodoBtn" class="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Hinzufügen</button>
        </div>
        <div class="flex items-center gap-3 text-xs font-mono text-outline">
          <span>Fortschritt:</span>
          <div class="flex-1 h-2 rounded-full bg-surface-container-lowest overflow-hidden"><div id="todoProgressBar" class="h-full bg-gradient-to-r from-primary-container to-emerald-400 transition-all" style="width:0%"></div></div>
          <span id="todoProgressTxt" class="text-primary font-bold">0%</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4" id="kanbanCols"></div>
      </div>
    `;
    const COLS = [
      { key: 'todo', label: 'To-Do', color: 'text-outline' },
      { key: 'in_progress', label: 'In Arbeit', color: 'text-primary' },
      { key: 'done', label: 'Erledigt', color: 'text-emerald-400' }
    ];
    async function load() {
      const data = await apiFetch('/api/apps/todos');
      const todos = data.todos || [];
      const doneCount = todos.filter((t) => t.status === 'done').length;
      const pct = todos.length ? Math.round((doneCount / todos.length) * 100) : 0;
      root.querySelector('#todoProgressBar').style.width = `${pct}%`;
      root.querySelector('#todoProgressTxt').textContent = `${pct}%`;

      root.querySelector('#kanbanCols').innerHTML = COLS.map((col) => {
        const items = todos.filter((t) => t.status === col.key);
        return `
          <div class="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-2 min-h-[260px]">
            <div class="font-mono text-xs uppercase font-bold ${col.color} pb-1 border-b border-outline-variant/20">${col.label} (${items.length})</div>
            ${items.map((t) => `
              <div class="p-2.5 rounded-lg bg-surface-container-high flex flex-col gap-2 border ${t.priority === 'high' ? 'border-primary/40' : 'border-transparent'}">
                <div class="flex items-start justify-between gap-2">
                  <div class="text-xs font-medium text-on-surface">${escHtml(t.title)}</div>
                  ${t.priority === 'high' ? '<span class="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[9px] font-mono font-bold">HOCH</span>' : ''}
                </div>
                <div class="flex items-center justify-between text-[10px]">
                  <div class="flex gap-1">
                    ${col.key !== 'todo' ? `<button data-mv="${t.id}:todo" class="px-1.5 py-0.5 rounded bg-surface-container-highest hover:text-primary">←</button>` : ''}
                    ${col.key !== 'in_progress' ? `<button data-mv="${t.id}:in_progress" class="px-1.5 py-0.5 rounded bg-surface-container-highest hover:text-primary">Arbeit</button>` : ''}
                    ${col.key !== 'done' ? `<button data-mv="${t.id}:done" class="px-1.5 py-0.5 rounded bg-surface-container-highest hover:text-emerald-400">✓</button>` : ''}
                  </div>
                  <button data-del-todo="${t.id}" class="text-error">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }).join('');
      root.querySelectorAll('[data-mv]').forEach((b) => {
        b.onclick = async () => {
          const [id, status] = b.dataset.mv.split(':');
          await apiFetch(`/api/apps/todos/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
          load();
        };
      });
      root.querySelectorAll('[data-del-todo]').forEach((b) => {
        b.onclick = async () => {
          await apiFetch(`/api/apps/todos/${b.dataset.delTodo}`, { method: 'DELETE' });
          load();
        };
      });
    }
    async function add() {
      const inp = root.querySelector('#todoInput');
      const title = inp.value.trim();
      if (!title) return;
      const priority = root.querySelector('#todoPriority').value;
      inp.value = '';
      await apiFetch('/api/apps/todos', { method: 'POST', body: JSON.stringify({ title, status: 'todo', priority }) });
      load();
    }
    root.querySelector('#addTodoBtn').onclick = add;
    root.querySelector('#todoInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    load();
  }

  // ── 7. TASCHENRECHNER ─────────────────────────────────────────────────────
  function buildCalcApp(root) {
    let expr = '';
    const history = [];
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 max-w-2xl mx-auto">
        <div class="md:col-span-7 flex flex-col gap-3">
          <div id="calcScreen" class="p-4 rounded-xl bg-surface-container-lowest border border-primary/25 text-right font-mono text-2xl text-primary min-h-[64px] break-all">0</div>
          <div class="grid grid-cols-4 gap-2">
            ${['C', '(', ')', '/', 'sin(', 'cos(', 'sqrt(', '*', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '^', '0', '.', 'pi', '='].map((k) => `
              <button data-k="${k}" class="py-3 rounded-xl font-mono text-sm font-bold ${k === '=' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high hover:bg-surface-bright text-on-surface'}">${k}</button>
            `).join('')}
          </div>
        </div>
        <div class="md:col-span-5 p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-2">
          <div class="text-xs font-mono text-primary font-bold uppercase">Rechenverlauf</div>
          <div id="calcHist" class="flex flex-col gap-1.5 text-xs font-mono text-outline max-h-[260px] overflow-y-auto">Noch keine Berechnungen.</div>
        </div>
      </div>
    `;
    const screen = root.querySelector('#calcScreen');
    const histEl = root.querySelector('#calcHist');
    function evalExpr() {
      try {
        const raw = expr;
        const safe = expr
          .replace(/\^/g, '**')
          .replace(/sin\(/g, 'Math.sin(')
          .replace(/cos\(/g, 'Math.cos(')
          .replace(/sqrt\(/g, 'Math.sqrt(')
          .replace(/\bpi\b/g, 'Math.PI');
        const val = Function(`"use strict"; return (${safe});`)();
        const out = Number.isFinite(val) ? String(Number(val.toFixed(8))) : 'Fehler';
        if (out !== 'Fehler') {
          history.unshift(`${raw} = ${out}`);
          histEl.innerHTML = history.slice(0, 12).map((h) => `<div class="p-1.5 rounded bg-surface-container-high/50 text-on-surface">${escHtml(h)}</div>`).join('');
        }
        expr = out === 'Fehler' ? '' : out;
        screen.textContent = out;
      } catch {
        screen.textContent = 'Fehler';
        expr = '';
      }
    }
    root.querySelectorAll('[data-k]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.k;
        if (k === 'C') { expr = ''; screen.textContent = '0'; return; }
        if (k === '=') return evalExpr();
        expr += k;
        screen.textContent = expr;
      };
    });
    const onKey = (e) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (/^[0-9+\-*/().^]$/.test(e.key)) { expr += e.key; screen.textContent = expr; }
      else if (e.key === 'Enter') { e.preventDefault(); evalExpr(); }
      else if (e.key === 'Backspace') { expr = expr.slice(0, -1); screen.textContent = expr || '0'; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }

  // ── 8. SITES STUDIO ───────────────────────────────────────────────────────
  function buildSitesApp(root) {
    if (!window.__EHOSER_USER__) {
      window.EhoserUI.renderAuthGate(root, 'Sites Studio – Anmeldung erforderlich', 'Melde dich an, um eigene Microsites zu erstellen und unter /site/<slug> zu veröffentlichen.');
      return;
    }
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-5 flex flex-col gap-3">
          <input id="siteTitle" placeholder="Seitentitel (z.B. Mein Portfolio)" class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <textarea id="siteSub" rows="3" placeholder="Untertitel / Beschreibung..." class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm"></textarea>
          <div class="flex items-center gap-3">
            <label class="text-xs text-outline">Akzentfarbe:</label>
            <input id="siteColor" type="color" value="#f59e0b" class="h-9 w-14 rounded bg-transparent" />
          </div>
          <button id="createSiteBtn" class="py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Seite veröffentlichen</button>
        </div>
        <div id="sitesList" class="md:col-span-7 flex flex-col gap-2.5 max-h-[340px] overflow-y-auto"></div>
      </div>
    `;
    async function load() {
      const data = await apiFetch('/api/apps/sites');
      root.querySelector('#sitesList').innerHTML = (data.sites || []).map((s) => `
        <div class="p-3.5 rounded-xl bg-surface-container-lowest border border-primary/20 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="font-bold text-sm text-primary truncate">${escHtml(s.title)}</div>
            <div class="text-xs text-outline truncate">/site/${escHtml(s.slug)}</div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button data-copy-site="/site/${escHtml(s.slug)}" class="px-2.5 py-1 rounded-lg bg-surface-container-high text-outline hover:text-primary text-xs">Link</button>
            <a href="/site/${escHtml(s.slug)}" target="_blank" class="px-3 py-1 rounded-lg bg-surface-container-high text-primary text-xs font-semibold">Öffnen</a>
            <button data-del-site="${escHtml(s.id)}" class="text-error text-xs">✕</button>
          </div>
        </div>
      `).join('') || '<div class="text-sm text-outline">Noch keine Microsites veröffentlicht.</div>';
      root.querySelectorAll('[data-copy-site]').forEach((b) => {
        b.onclick = () => {
          navigator.clipboard?.writeText(window.location.origin + b.dataset.copySite);
          showToast('Seiten-URL kopiert!');
        };
      });
      root.querySelectorAll('[data-del-site]').forEach((b) => {
        b.onclick = async () => {
          await apiFetch(`/api/apps/sites/${encodeURIComponent(b.dataset.delSite)}`, { method: 'DELETE' });
          load();
        };
      });
    }
    root.querySelector('#createSiteBtn').onclick = async () => {
      const title = root.querySelector('#siteTitle').value.trim();
      if (!title) return showToast('Titel eingeben', 'error');
      await apiFetch('/api/apps/sites', {
        method: 'POST',
        body: JSON.stringify({
          title,
          subtitle: root.querySelector('#siteSub').value.trim(),
          accent: root.querySelector('#siteColor').value
        })
      });
      root.querySelector('#siteTitle').value = '';
      root.querySelector('#siteSub').value = '';
      showToast('Webseite veröffentlicht!');
      load();
    };
    load();
  }

  // ── 9. PASSWORT & HASH ────────────────────────────────────────────────────
  function buildSecurityApp(root) {
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-3">
          <div class="flex items-center justify-between">
            <h4 class="font-bold text-sm text-primary">Crypto Passwort-Generator</h4>
            <span id="pwdEntropyBadge" class="text-[10px] font-mono text-emerald-400"></span>
          </div>
          <div class="flex items-center gap-3">
            <label class="text-xs text-outline">Länge: <b id="pwdLenVal">20</b></label>
            <input id="pwdLen" type="range" min="10" max="48" value="20" class="flex-1 accent-primary" />
          </div>
          <div id="pwdOut" class="p-3 rounded-lg bg-surface-container-high font-mono text-sm text-secondary break-all">–</div>
          <div class="flex gap-2">
            <button id="genPwdBtn" class="flex-1 py-2 rounded-lg bg-primary-container text-on-primary-container font-bold text-xs">Generieren</button>
            <button id="copyPwdBtn" class="py-2 px-3 rounded-lg bg-surface-container-high text-xs">Kopieren</button>
          </div>
        </div>
        <div class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-3">
          <h4 class="font-bold text-sm text-primary">SHA-256 &amp; Base64 Werkzeug</h4>
          <input id="hashInput" placeholder="Text eingeben..." class="px-3 py-2 rounded-lg bg-surface-container-high text-sm focus:outline-none" />
          <div id="hashOut" class="p-2.5 rounded-lg bg-surface-container-high font-mono text-[11px] text-tertiary break-all">SHA-256 erscheint live...</div>
          <div id="b64Out" class="p-2.5 rounded-lg bg-surface-container-high font-mono text-[11px] text-on-surface-variant break-all">Base64 erscheint live...</div>
        </div>
      </div>
    `;
    function genPwd() {
      const len = Number(root.querySelector('#pwdLen').value);
      root.querySelector('#pwdLenVal').textContent = len;
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
      const arr = new Uint32Array(len);
      crypto.getRandomValues(arr);
      root.querySelector('#pwdOut').textContent = Array.from(arr, (n) => chars[n % chars.length]).join('');
      const bits = Math.round(len * Math.log2(chars.length));
      root.querySelector('#pwdEntropyBadge').textContent = `${bits} Bit Entropie`;
    }
    root.querySelector('#pwdLen').oninput = genPwd;
    root.querySelector('#genPwdBtn').onclick = genPwd;
    root.querySelector('#copyPwdBtn').onclick = () => {
      navigator.clipboard.writeText(root.querySelector('#pwdOut').textContent);
      showToast('Passwort kopiert!');
    };
    root.querySelector('#hashInput').oninput = async (e) => {
      const val = e.target.value;
      const bytes = new TextEncoder().encode(val);
      const buf = await crypto.subtle.digest('SHA-256', bytes);
      root.querySelector('#hashOut').textContent = 'SHA-256: ' + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      root.querySelector('#b64Out').textContent = 'Base64: ' + btoa(String.fromCharCode(...bytes));
    };
    genPwd();
  }

  // ── 10. QR-CODE STUDIO ────────────────────────────────────────────────────
  function buildQRApp(root) {
    let fg = '#17130a', bg = '#ffffff';
    root.innerHTML = `
      <div class="flex flex-col items-center gap-4 max-w-md mx-auto">
        <div class="w-full flex gap-2">
          <input id="qrText" value="https://ehoser.de" placeholder="Link oder Text eingeben..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <button id="qrMakeBtn" class="px-4 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-xs">Erzeugen</button>
        </div>
        <div class="flex gap-2">
          <button id="qrPresetClassic" class="px-3 py-1 rounded-lg bg-surface-container-high text-xs">Classic</button>
          <button id="qrPresetGold" class="px-3 py-1 rounded-lg bg-primary/20 text-primary border border-primary/40 text-xs font-bold">Ultra Golden</button>
        </div>
        <canvas id="qrCanvas" width="240" height="240" class="rounded-2xl p-2 shadow-2xl border border-primary/30"></canvas>
        <button id="qrDlBtn" class="px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold">Als PNG herunterladen</button>
      </div>
    `;
    function drawQR() {
      const text = root.querySelector('#qrText').value || 'ehoser+';
      const canvas = root.querySelector('#qrCanvas');
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (typeof qrcode === 'function') {
        const qr = qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        const count = qr.getModuleCount();
        const cell = Math.floor(216 / count);
        const offset = Math.floor((240 - cell * count) / 2);
        ctx.fillStyle = fg;
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
          }
        }
      }
    }
    root.querySelector('#qrPresetClassic').onclick = () => { fg = '#17130a'; bg = '#ffffff'; drawQR(); };
    root.querySelector('#qrPresetGold').onclick = () => { fg = '#f59e0b'; bg = '#110e06'; drawQR(); };
    root.querySelector('#qrMakeBtn').onclick = drawQR;
    root.querySelector('#qrText').oninput = drawQR;
    root.querySelector('#qrDlBtn').onclick = () => {
      const a = document.createElement('a');
      a.download = 'ehoser-qr.png';
      a.href = root.querySelector('#qrCanvas').toDataURL('image/png');
      a.click();
    };
    drawQR();
  }

  // ── 11. JSON & JS SANDBOX ─────────────────────────────────────────────────
  function buildSandboxApp(root) {
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-mono text-primary font-bold">JSON Formatter</span>
            <div class="flex gap-1.5">
              <button id="minJsonBtn" class="px-2.5 py-1 rounded bg-surface-container-high text-xs">Minify</button>
              <button id="fmtJsonBtn" class="px-3 py-1 rounded bg-primary-container text-on-primary-container text-xs font-bold">Formatieren</button>
            </div>
          </div>
          <textarea id="jsonIn" rows="10" class="p-3 rounded-xl bg-surface-container-lowest font-mono text-xs border border-outline-variant/30">{"platform":"ehoser+","edition":"Golden","active":true}</textarea>
        </div>
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-mono text-primary font-bold">JS Sandbox (inkl. console.log)</span>
            <button id="runJsBtn" class="px-3 py-1 rounded bg-primary-container text-on-primary-container text-xs font-bold">Ausführen</button>
          </div>
          <textarea id="jsIn" rows="5" class="p-3 rounded-xl bg-surface-container-lowest font-mono text-xs border border-outline-variant/30">const sum = [1, 2, 3, 4].reduce((a, b) => a + b, 0);\nconsole.log("Summe:", sum);\nreturn "Ergebnis: " + sum;</textarea>
          <pre id="jsOut" class="p-3 rounded-xl bg-surface-dim font-mono text-xs text-emerald-400 min-h-[100px] overflow-auto">Output...</pre>
        </div>
      </div>
    `;
    root.querySelector('#fmtJsonBtn').onclick = () => {
      try {
        const parsed = JSON.parse(root.querySelector('#jsonIn').value);
        root.querySelector('#jsonIn').value = JSON.stringify(parsed, null, 2);
        showToast('Valides JSON formatiert');
      } catch (e) { showToast('JSON Fehler: ' + e.message, 'error'); }
    };
    root.querySelector('#minJsonBtn').onclick = () => {
      try {
        const parsed = JSON.parse(root.querySelector('#jsonIn').value);
        root.querySelector('#jsonIn').value = JSON.stringify(parsed);
        showToast('JSON komprimiert');
      } catch (e) { showToast('JSON Fehler: ' + e.message, 'error'); }
    };
    root.querySelector('#runJsBtn').onclick = () => {
      const logs = [];
      const fakeConsole = { log: (...args) => logs.push(args.map((a) => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')) };
      try {
        const res = Function('console', root.querySelector('#jsIn').value)(fakeConsole);
        const resStr = typeof res === 'object' ? JSON.stringify(res, null, 2) : String(res ?? 'OK');
        root.querySelector('#jsOut').textContent = (logs.length ? logs.join('\n') + '\n→ ' : '') + resStr;
      } catch (e) {
        root.querySelector('#jsOut').textContent = 'Fehler: ' + e.message;
      }
    };
  }

  // ── 12. SPIELE-WELT (GAMEMONETIZE KI-ARCADE + COINS + MINI-SPIELE) ────────
  function buildGamesApp(root) {
    let cleanupGame = null;
    let coinTimer = null;
    let playSec = 0;
    let activeMode = 'arcade';
    let curPage = 1;

    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface-container-lowest border border-primary/25">
          <div class="flex flex-wrap gap-2">
            <button data-gmode="arcade" class="gm-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-[16px]">stadia_controller</span> Spiele-Welt (KI-Geprüft)</button>
            <button data-gmode="mini" class="gm-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold flex items-center gap-1.5"><span class="material-symbols-outlined text-[16px]">extension</span> Offline Mini-Spiele</button>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <span id="gmCoinsBadge" class="px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-primary font-mono text-xs font-extrabold">💰 ... Coins</span>
            <span id="gmSafetyPill" class="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 font-mono text-[10px] font-bold">🛡️ Jugendschutz</span>
          </div>
        </div>

        <div id="arcadeWrap" class="flex flex-col gap-4">
          <div id="gmPlayerWrap" class="hidden fixed inset-0 z-[200] bg-black flex flex-col">
            <div class="px-4 py-2.5 bg-slate-950/95 border-b border-white/10 flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span id="gmPlayerTitle" class="text-xs font-bold truncate" style="color:#ffffff !important;">Spiel lädt...</span>
              </div>
              <div class="flex items-center gap-2.5">
                <span id="gmEarnTimer" class="text-[11px] font-mono text-amber-300 font-bold" style="color:#fcd34d !important;">+1 Coin in 60s</span>
                <button id="gmFullscreenBtn" type="button" class="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-xs font-bold flex items-center gap-1" style="color:#7dd3fc !important;">
                  <span class="material-symbols-outlined text-[15px]">fullscreen</span> Vollbild
                </button>
                <button id="gmClosePlayer" type="button" class="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold" style="color:#ffffff !important;">Beenden</button>
              </div>
            </div>
            <iframe id="gmIframe" class="w-full flex-1 bg-black border-0" allowfullscreen allow="autoplay; fullscreen"></iframe>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input id="gmSearch" type="search" placeholder="Spiel suchen..." class="sm:col-span-4 px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs focus:outline-none focus:border-primary" />
            <select id="gmCat" class="sm:col-span-3 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs">
              <option value="all">Alle Kategorien</option>
            </select>
            <select id="gmPrice" class="sm:col-span-3 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs">
              <option value="all">Alle Preise</option>
              <option value="free">Kostenlos (0 Coins)</option>
              <option value="under5">Günstig (bis 5 Coins)</option>
              <option value="10">Standard (10 Coins)</option>
              <option value="premium">KI Top-Hits (15+ Coins)</option>
              <option value="owned">Meine freigeschalteten Spiele</option>
            </select>
            <label class="sm:col-span-2 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-[11px] cursor-pointer">
              <input id="gmHideBlocked" type="checkbox" checked class="w-3.5 h-3.5 accent-primary" />
              <span class="truncate">Nur erlaubte</span>
            </label>
          </div>

          <div id="gmGamesGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>

          <div class="flex items-center justify-between pt-2">
            <button id="gmPrevPage" type="button" class="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-bold disabled:opacity-40">← Zurück</button>
            <span id="gmPageInfo" class="text-xs font-mono text-outline">Seite 1</span>
            <button id="gmNextPage" type="button" class="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-bold disabled:opacity-40">Weiter →</button>
          </div>
        </div>

        <div id="miniWrap" class="hidden flex-col gap-4">
          <div class="flex flex-wrap gap-2">
            <button data-g="snake" class="g-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-[16px]">gesture</span> Snake</button>
            <button data-g="ttt" class="g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold flex items-center gap-1.5"><span class="material-symbols-outlined text-[16px]">grid_3x3</span> Tic-Tac-Toe</button>
            <button data-g="2048" class="g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold flex items-center gap-1.5"><span class="material-symbols-outlined text-[16px]">apps</span> 2048</button>
          </div>
          <div id="gameStage" class="flex justify-center"></div>
        </div>
      </div>
    `;

    function stopPlayer() {
      if (coinTimer) { clearInterval(coinTimer); coinTimer = null; }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      const wrap = root.querySelector('#gmPlayerWrap');
      const ifr = root.querySelector('#gmIframe');
      if (ifr) ifr.src = 'about:blank';
      if (wrap) wrap.classList.add('hidden');
    }

    function launchGame(game) {
      stopPlayer();
      const wrap = root.querySelector('#gmPlayerWrap');
      const ifr = root.querySelector('#gmIframe');
      root.querySelector('#gmPlayerTitle').textContent = `${game.title} (Ab ${game.ageRating} • KI ★ ${game.aiScore}/10)`;
      ifr.src = game.url;
      wrap.classList.remove('hidden');
      if (wrap.requestFullscreen) {
        wrap.requestFullscreen().catch(() => {});
      }
      playSec = 0;
      coinTimer = setInterval(async () => {
        playSec++;
        const rem = 60 - (playSec % 60);
        const timerEl = root.querySelector('#gmEarnTimer');
        if (timerEl) timerEl.textContent = `+1 Coin in ${rem}s`;
        if (playSec > 0 && playSec % 60 === 0) {
          try {
            const beat = await apiFetch(`/api/kindly/games/${encodeURIComponent(game.id)}/heartbeat`, { method: 'POST' });
            if (beat.coins !== undefined) {
              root.querySelector('#gmCoinsBadge').textContent = `💰 ${beat.coins} Coins`;
              if (beat.awarded > 0) showToast(`+1 Coin fürs Spielen erhalten! (${beat.coins} Coins)`);
            }
          } catch {}
        }
      }, 1000);
    }

    async function loadArcadeGames() {
      const grid = root.querySelector('#gmGamesGrid');
      grid.innerHTML = '<div class="col-span-full py-12 text-center text-xs text-outline">KI prüft &amp; bewertet Spiele aus dem Feed...</div>';
      const qs = new URLSearchParams({
        page: String(curPage),
        limit: '18',
        category: root.querySelector('#gmCat').value,
        priceFilter: root.querySelector('#gmPrice').value,
        search: root.querySelector('#gmSearch').value.trim(),
        hideBlocked: root.querySelector('#gmHideBlocked').checked ? 'true' : 'false'
      });
      try {
        const data = await apiFetch('/api/kindly/games?' + qs.toString());
        root.querySelector('#gmCoinsBadge').textContent = `💰 ${data.coins} Coins`;
        root.querySelector('#gmSafetyPill').textContent = `🛡️ USK ${data.parental.maxUsk}${data.parental.blockShooters ? ' • Shooter Aus' : ''}`;
        const catSel = root.querySelector('#gmCat');
        if (catSel.options.length <= 1 && Array.isArray(data.categories)) {
          data.categories.forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            catSel.appendChild(opt);
          });
        }
        root.querySelector('#gmPageInfo').textContent = `Seite ${data.page} / ${data.totalPages} (${data.total} Spiele)`;
        root.querySelector('#gmPrevPage').disabled = data.page <= 1;
        root.querySelector('#gmNextPage').disabled = data.page >= data.totalPages;

        if (!data.games.length) {
          grid.innerHTML = '<div class="col-span-full py-10 text-center text-xs text-outline">Keine Spiele mit diesen Filtern gefunden.</div>';
          return;
        }
        grid.innerHTML = data.games.map((g) => {
          const priceLabel = g.priceCoins === 0 ? 'Kostenlos' : (g.owned ? 'Freigeschaltet ✓' : `${g.priceCoins} Coins`);
          const priceCls = g.priceCoins === 0 || g.owned ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-amber-600 text-white border-amber-400';
          return `
            <div class="rounded-2xl bg-surface-container-low border border-primary/25 overflow-hidden flex flex-col justify-between shadow-lg">
              <div class="relative">
                <img src="${escHtml(g.thumb)}" alt="${escHtml(g.title)}" loading="lazy" class="w-full h-36 object-cover" />
                <span class="gm-badge-solid absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-slate-900/90 text-white font-mono text-[10px] font-bold shadow">Ab ${g.ageRating}</span>
                <span class="gm-badge-solid absolute top-2 right-2 px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-bold shadow ${priceCls}">${priceLabel}</span>
              </div>
              <div class="p-3.5 flex flex-col gap-2 flex-1 justify-between">
                <div>
                  <div class="flex items-center justify-between gap-1">
                    <h4 class="text-sm font-bold text-secondary truncate">${escHtml(g.title)}</h4>
                    <span class="text-[10px] font-mono text-primary font-bold shrink-0">★ ${g.aiScore}</span>
                  </div>
                  <div class="text-[10px] text-primary font-mono font-semibold mt-0.5">${escHtml(g.category)}</div>
                  <p class="text-[11px] text-on-surface-variant mt-1 line-clamp-2">${escHtml(g.aiReason)}</p>
                </div>
                ${g.blockedByParent
                  ? `<div class="mt-2 py-2 px-3 rounded-xl bg-error/15 border border-error/35 text-error text-[11px] font-bold text-center">🛡️ ${escHtml(g.blockReason)}</div>`
                  : (g.owned
                    ? `<button type="button" data-play-gid="${escHtml(g.id)}" class="mt-2 w-full py-2 rounded-xl btn-legend-gold text-xs font-bold">Jetzt spielen (+1 Coin/Min)</button>`
                    : `<button type="button" data-buy-gid="${escHtml(g.id)}" class="mt-2 w-full py-2 rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/40 text-primary text-xs font-bold">Für ${g.priceCoins} Coins kaufen</button>`)
                }
              </div>
            </div>
          `;
        }).join('');

        grid.querySelectorAll('[data-play-gid]').forEach((b) => {
          b.onclick = () => {
            const game = data.games.find((x) => x.id === b.dataset.playGid);
            if (game) launchGame(game);
          };
        });
        grid.querySelectorAll('[data-buy-gid]').forEach((b) => {
          b.onclick = async () => {
            try {
              const res = await apiFetch(`/api/kindly/games/${encodeURIComponent(b.dataset.buyGid)}/buy`, { method: 'POST' });
              showToast(`Spiel gekauft! Verbleibende Coins: ${res.coins}`);
              loadArcadeGames();
            } catch (err) {
              showToast(err.message, 'error');
            }
          };
        });
      } catch (err) {
        grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-error">${escHtml(err.message)}</div>`;
      }
    }

    root.querySelector('#gmClosePlayer').onclick = stopPlayer;
    root.querySelector('#gmFullscreenBtn').onclick = () => {
      const wrap = root.querySelector('#gmPlayerWrap');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (wrap && wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {});
    };
    root.querySelector('#gmCat').onchange = () => { curPage = 1; loadArcadeGames(); };
    root.querySelector('#gmPrice').onchange = () => { curPage = 1; loadArcadeGames(); };
    root.querySelector('#gmHideBlocked').onchange = () => { curPage = 1; loadArcadeGames(); };
    root.querySelector('#gmSearch').oninput = () => { curPage = 1; loadArcadeGames(); };
    root.querySelector('#gmPrevPage').onclick = () => { if (curPage > 1) { curPage--; loadArcadeGames(); } };
    root.querySelector('#gmNextPage').onclick = () => { curPage++; loadArcadeGames(); };

    root.querySelectorAll('.gm-tab').forEach((t) => {
      t.onclick = () => {
        activeMode = t.dataset.gmode;
        root.querySelectorAll('.gm-tab').forEach((x) => {
          x.className = x === t ? 'gm-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold flex items-center gap-1.5' : 'gm-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold flex items-center gap-1.5';
        });
        if (activeMode === 'arcade') {
          root.querySelector('#arcadeWrap').classList.remove('hidden');
          root.querySelector('#miniWrap').classList.add('hidden');
          root.querySelector('#miniWrap').classList.remove('flex');
        } else {
          stopPlayer();
          root.querySelector('#arcadeWrap').classList.add('hidden');
          root.querySelector('#miniWrap').classList.remove('hidden');
          root.querySelector('#miniWrap').classList.add('flex');
        }
      };
    });

    function startGame(g) {
      if (cleanupGame) { cleanupGame(); cleanupGame = null; }
      const stage = root.querySelector('#gameStage');
      if (g === 'snake') {
        let best = Number(localStorage.getItem('ehoser_snake_best') || 0);
        stage.innerHTML = `
          <div class="flex flex-col items-center gap-3">
            <div class="flex items-center gap-4 text-xs font-mono">
              <span>Score: <b id="snScore" class="text-primary">0</b></span>
              <span>Best: <b id="snBest" class="text-emerald-400">${best}</b></span>
              <button id="snRestart" class="px-3 py-1 rounded bg-surface-container-high text-primary">Neu</button>
            </div>
            <canvas id="snCanvas" width="320" height="320" class="rounded-xl bg-surface-container-lowest border border-primary/30"></canvas>
            <div class="grid grid-cols-3 gap-1.5 sm:hidden">
              <div></div><button data-sd="0,-1" class="w-11 h-10 rounded-lg bg-surface-container-high flex items-center justify-center">▲</button><div></div>
              <button data-sd="-1,0" class="w-11 h-10 rounded-lg bg-surface-container-high flex items-center justify-center">◀</button>
              <button data-sd="0,1" class="w-11 h-10 rounded-lg bg-surface-container-high flex items-center justify-center">▼</button>
              <button data-sd="1,0" class="w-11 h-10 rounded-lg bg-surface-container-high flex items-center justify-center">▶</button>
            </div>
            <div class="text-[11px] text-outline">Steuerung: Pfeiltasten oder WASD</div>
          </div>
        `;
        const cvs = stage.querySelector('#snCanvas');
        const ctx = cvs.getContext('2d');
        let snake = [{ x: 8, y: 8 }], dir = { x: 1, y: 0 }, food = { x: 12, y: 8 }, score = 0;
        function reset() { snake = [{ x: 8, y: 8 }]; dir = { x: 1, y: 0 }; food = { x: 12, y: 8 }; score = 0; stage.querySelector('#snScore').textContent = '0'; }
        const setDir = (dx, dy) => { if (dx !== -dir.x || dy !== -dir.y) dir = { x: dx, y: dy }; };
        const onKey = (e) => {
          const m = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key];
          if (m) { e.preventDefault(); setDir(m[0], m[1]); }
        };
        window.addEventListener('keydown', onKey);
        stage.querySelectorAll('[data-sd]').forEach((b) => {
          b.onclick = () => { const [dx, dy] = b.dataset.sd.split(',').map(Number); setDir(dx, dy); };
        });
        stage.querySelector('#snRestart').onclick = reset;
        const timer = setInterval(() => {
          const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
          if (head.x < 0 || head.y < 0 || head.x >= 16 || head.y >= 16 || snake.some((s) => s.x === head.x && s.y === head.y)) { reset(); return; }
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            score++;
            stage.querySelector('#snScore').textContent = String(score);
            if (score > best) {
              best = score;
              localStorage.setItem('ehoser_snake_best', String(best));
              stage.querySelector('#snBest').textContent = String(best);
            }
            food = { x: Math.floor(Math.random() * 16), y: Math.floor(Math.random() * 16) };
          } else snake.pop();
          ctx.fillStyle = '#110e06'; ctx.fillRect(0, 0, 320, 320);
          ctx.fillStyle = '#34d399'; ctx.fillRect(food.x * 20 + 2, food.y * 20 + 2, 16, 16);
          ctx.fillStyle = '#f59e0b'; snake.forEach((s) => ctx.fillRect(s.x * 20 + 1, s.y * 20 + 1, 18, 18));
        }, 140);
        cleanupGame = () => { clearInterval(timer); window.removeEventListener('keydown', onKey); };
      } else if (g === 'ttt') {
        let board = Array(9).fill(''), over = false;
        stage.innerHTML = `<div class="flex flex-col items-center gap-3"><div id="tttMsg" class="text-sm font-bold text-primary">Du bist X</div><div id="tttGrid" class="grid grid-cols-3 gap-2"></div><button id="tttReset" class="px-4 py-1.5 rounded-lg bg-surface-container-high text-xs">Neu starten</button></div>`;
        const winLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        const check = () => winLines.find(([a,b,c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
        function draw() {
          stage.querySelector('#tttGrid').innerHTML = board.map((v, i) => `<button data-i="${i}" class="w-20 h-20 rounded-xl bg-surface-container-lowest border border-primary/25 text-2xl font-bold ${v === 'X' ? 'text-primary' : 'text-secondary'}">${v}</button>`).join('');
          stage.querySelectorAll('[data-i]').forEach((b) => {
            b.onclick = () => {
              const i = Number(b.dataset.i);
              if (over || board[i]) return;
              board[i] = 'X';
              if (check()) { over = true; stage.querySelector('#tttMsg').textContent = 'Du hast gewonnen!'; draw(); return; }
              const free = board.map((v, idx) => v ? -1 : idx).filter((x) => x >= 0);
              if (!free.length) { over = true; stage.querySelector('#tttMsg').textContent = 'Unentschieden!'; draw(); return; }
              board[free[Math.floor(Math.random() * free.length)]] = 'O';
              if (check()) { over = true; stage.querySelector('#tttMsg').textContent = 'KI gewinnt!'; }
              draw();
            };
          });
        }
        stage.querySelector('#tttReset').onclick = () => { board = Array(9).fill(''); over = false; stage.querySelector('#tttMsg').textContent = 'Du bist X'; draw(); };
        draw();
      } else {
        let grid = Array(16).fill(0);
        const spawn = () => { const f = grid.map((v, i) => v === 0 ? i : -1).filter((x) => x >= 0); if (f.length) grid[f[Math.floor(Math.random() * f.length)]] = Math.random() < 0.9 ? 2 : 4; };
        spawn(); spawn();
        stage.innerHTML = `<div class="flex flex-col items-center gap-3"><div class="text-xs text-outline">Pfeiltasten zum Schieben</div><div id="g2048" class="grid grid-cols-4 gap-2 p-3 rounded-xl bg-surface-container-lowest border border-primary/25"></div></div>`;
        function draw2048() {
          stage.querySelector('#g2048').innerHTML = grid.map((v) => `<div class="w-16 h-16 rounded-lg ${v ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-surface-container-high text-transparent'} flex items-center justify-center font-bold text-lg">${v || 0}</div>`).join('');
        }
        const slide = (row) => {
          const arr = row.filter(Boolean);
          for (let i = 0; i < arr.length - 1; i++) if (arr[i] === arr[i + 1]) { arr[i] *= 2; arr.splice(i + 1, 1); }
          while (arr.length < 4) arr.push(0);
          return arr;
        };
        const on2048 = (e) => {
          if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
          e.preventDefault();
          const prev = grid.join(',');
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            for (let r = 0; r < 4; r++) {
              let row = grid.slice(r * 4, r * 4 + 4);
              if (e.key === 'ArrowRight') row.reverse();
              row = slide(row);
              if (e.key === 'ArrowRight') row.reverse();
              grid.splice(r * 4, 4, ...row);
            }
          } else {
            for (let c = 0; c < 4; c++) {
              let col = [grid[c], grid[c + 4], grid[c + 8], grid[c + 12]];
              if (e.key === 'ArrowDown') col.reverse();
              col = slide(col);
              if (e.key === 'ArrowDown') col.reverse();
              [0,1,2,3].forEach((r) => { grid[c + r * 4] = col[r]; });
            }
          }
          if (grid.join(',') !== prev) spawn();
          draw2048();
        };
        window.addEventListener('keydown', on2048);
        cleanupGame = () => window.removeEventListener('keydown', on2048);
        draw2048();
      }
    }
    root.querySelectorAll('.g-tab').forEach((b) => {
      b.onclick = () => {
        root.querySelectorAll('.g-tab').forEach((x) => {
          x.className = x === b ? 'g-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold flex items-center gap-1.5' : 'g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold flex items-center gap-1.5';
        });
        startGame(b.dataset.g);
      };
    });
    startGame('snake');
    loadArcadeGames();
    return () => { stopPlayer(); if (cleanupGame) cleanupGame(); };
  }

  function init() {
    document.getElementById('appSearchInput').oninput = (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderAppsGrid();
    };
    document.querySelectorAll('.app-cat-btn').forEach((btn) => {
      btn.onclick = () => {
        activeCat = btn.dataset.appCat;
        document.querySelectorAll('.app-cat-btn').forEach((b) => {
          b.className = b === btn
            ? 'app-cat-btn px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold whitespace-nowrap'
            : 'app-cat-btn px-3.5 py-1.5 rounded-lg text-on-surface-variant hover:text-on-surface text-xs whitespace-nowrap';
        });
        renderAppsGrid();
      };
    });
    document.getElementById('backToAppsBtn').onclick = closeRunner;
    renderAppsGrid();
    const initialApp = new URLSearchParams(window.location.search).get('app');
    if (initialApp && IMPORTANT_APPS.some((a) => a.id === initialApp)) {
      openApp(initialApp);
    }
  }

  window.ControlCenterApps = { init, openApp };
})();
