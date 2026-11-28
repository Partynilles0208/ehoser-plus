(function () {
  'use strict';

  const { apiFetch, showToast, escHtml } = window.EhoserUI;

  // Curated ONLY important apps from ehoser-store-co!
  const IMPORTANT_APPS = [
    {
      id: 'ki',
      title: 'ehoser KI',
      desc: 'Intelligenter Assistent für Texte, Code, Zusammenfassungen & Ideen.',
      badge: 'AI Core',
      cat: 'ki',
      icon: 'smart_toy'
    },
    {
      id: 'map',
      title: 'Weltkarte',
      desc: 'Interaktive OpenStreetMap- & Satellitenkarte mit Live-Ortssuche.',
      badge: 'Leaflet Live',
      cat: 'ki',
      icon: 'map'
    },
    {
      id: 'weather',
      title: 'Live-Wetter',
      desc: 'Aktuelle Temperatur, Wind & Vorhersage für jede Stadt weltweit.',
      badge: 'Open-Meteo',
      cat: 'ki',
      icon: 'partly_cloudy_day'
    },
    {
      id: 'news',
      title: 'Nachrichten',
      desc: 'Aktuelle Tagesschau- & Tech-Headlines kompakt im Control Center.',
      badge: 'Live Feed',
      cat: 'ki',
      icon: 'newspaper'
    },
    {
      id: 'notes',
      title: 'Notizen-Tresor',
      desc: 'Wichtige Notizen anheften, bearbeiten und dauerhaft speichern.',
      badge: 'SQLite Sync',
      cat: 'prod',
      icon: 'edit_note'
    },
    {
      id: 'todos',
      title: 'To-Do & Kanban',
      desc: 'Aufgaben in To-Do, In Arbeit und Erledigt verwalten.',
      badge: 'Produktivität',
      cat: 'prod',
      icon: 'check_circle'
    },
    {
      id: 'calc',
      title: 'Taschenrechner',
      desc: 'Wissenschaftlicher Rechner mit sin, cos, tan, Wurzel & Verlauf.',
      badge: 'Wissenschaft',
      cat: 'prod',
      icon: 'calculate'
    },
    {
      id: 'sites',
      title: 'Sites Studio',
      desc: 'Eigene Mini-Webseiten erstellen, vorschauen und direkt veröffentlichen.',
      badge: 'Web Builder',
      cat: 'prod',
      icon: 'web'
    },
    {
      id: 'security',
      title: 'Passwort & Hash',
      desc: 'Crypto-Passwörter generieren, Stärke prüfen & SHA-256 berechnen.',
      badge: 'Web Crypto',
      cat: 'dev',
      icon: 'password'
    },
    {
      id: 'qr',
      title: 'QR-Code Studio',
      desc: 'QR-Codes für Links & Texte sofort generieren und als PNG speichern.',
      badge: 'Offline',
      cat: 'dev',
      icon: 'qr_code_2'
    },
    {
      id: 'sandbox',
      title: 'JSON & JS Sandbox',
      desc: 'JSON formatieren/prüfen und JavaScript-Snippets live ausführen.',
      badge: 'Dev Tool',
      cat: 'dev',
      icon: 'terminal'
    },
    {
      id: 'games',
      title: 'Spiele-Ecke',
      desc: 'Die 3 Klassiker: Snake, 2048 & Tic-Tac-Toe direkt im Browser.',
      badge: '3 Spiele',
      cat: 'games',
      icon: 'sports_esports'
    }
  ];

  let activeCat = 'all';
  let searchQuery = '';
  let activeCleanup = null;

  function renderAppsGrid() {
    const grid = document.getElementById('appsGrid');
    const filtered = IMPORTANT_APPS.filter((a) => {
      const catOk = activeCat === 'all' || a.cat === activeCat;
      const qOk = !searchQuery || a.title.toLowerCase().includes(searchQuery) || a.desc.toLowerCase().includes(searchQuery);
      return catOk && qOk;
    });

    if (!filtered.length) {
      grid.innerHTML = '<div class="sm:col-span-2 xl:col-span-3 p-8 text-center text-outline">Keine passende App gefunden.</div>';
      return;
    }

    grid.innerHTML = filtered.map((app) => `
      <button data-app-id="${app.id}" class="cc-app-card gold-glass-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 group">
        <div class="flex items-start justify-between gap-3">
          <div class="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
            <span class="material-symbols-outlined text-[26px]">${app.icon}</span>
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-primary font-mono text-[10px] font-semibold">${escHtml(app.badge)}</span>
        </div>
        <div>
          <h3 class="font-headline-sm text-base font-bold text-on-surface group-hover:text-primary transition-colors">${escHtml(app.title)}</h3>
          <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">${escHtml(app.desc)}</p>
        </div>
        <div class="flex items-center justify-between text-xs font-mono text-primary pt-2 border-t border-outline-variant/20">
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

    const container = document.getElementById('runnerContent');
    container.innerHTML = '';
    const builders = {
      ki: buildKIApp,
      map: buildMapApp,
      weather: buildWeatherApp,
      news: buildNewsApp,
      notes: buildNotesApp,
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

  // ── 1. EHOSER KI ──────────────────────────────────────────────────────────
  function buildKIApp(root) {
    const history = JSON.parse(localStorage.getItem('ehoser_ki_history') || '[]');
    if (!history.length) {
      history.push({ role: 'assistant', content: 'Hallo! Ich bin deine ehoser+ KI. Wie kann ich dir heute helfen?' });
    }
    root.innerHTML = `
      <div class="flex flex-col gap-3 h-[460px]">
        <div class="flex flex-wrap gap-2">
          <button class="ki-q px-2.5 py-1 rounded-lg bg-surface-container-high hover:text-primary text-xs">📚 Thema erklären</button>
          <button class="ki-q px-2.5 py-1 rounded-lg bg-surface-container-high hover:text-primary text-xs">📝 Text zusammenfassen</button>
          <button class="ki-q px-2.5 py-1 rounded-lg bg-surface-container-high hover:text-primary text-xs">🛠️ Code-Beispiel</button>
          <button id="kiClearBtn" class="ml-auto px-2.5 py-1 rounded-lg bg-surface-container-highest text-error text-xs">Verlauf leeren</button>
        </div>
        <div id="kiChatBox" class="flex-1 overflow-y-auto bg-surface-container-lowest rounded-xl p-4 flex flex-col gap-3 border border-outline-variant/25"></div>
        <div class="flex gap-2">
          <input id="kiPromptInput" type="text" placeholder="Frag die KI etwas..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
          <button id="kiSendBtn" class="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Senden</button>
        </div>
      </div>
    `;
    const box = root.querySelector('#kiChatBox');
    function render() {
      box.innerHTML = history.map((m) => `
        <div class="flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}">
          <span class="text-[10px] font-mono text-outline mb-0.5">${m.role === 'user' ? 'Du' : 'ehoser+ KI'}</span>
          <div class="max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-primary-container text-on-primary-container font-medium' : 'bg-surface-container-high text-on-surface'}">${escHtml(m.content)}</div>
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
        const res = await apiFetch('/api/ki', { method: 'POST', body: JSON.stringify({ messages: history }) });
        history.push({ role: 'assistant', content: res.reply });
      } catch (err) {
        history.push({ role: 'assistant', content: 'Fehler: ' + err.message });
      }
      render();
    }
    root.querySelector('#kiSendBtn').onclick = send;
    root.querySelector('#kiPromptInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    root.querySelector('#kiClearBtn').onclick = () => {
      history.length = 0;
      history.push({ role: 'assistant', content: 'Verlauf geleert. Was möchtest du wissen?' });
      render();
    };
    root.querySelectorAll('.ki-q').forEach((b) => {
      b.onclick = () => {
        const inp = root.querySelector('#kiPromptInput');
        inp.value = b.textContent.replace(/^[^\w]+/, '') + ': ';
        inp.focus();
      };
    });
    render();
  }

  // ── 2. WELTKARTE (LEAFLET) ────────────────────────────────────────────────
  function buildMapApp(root) {
    root.innerHTML = `
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap gap-2">
          <input id="mapQuery" type="text" placeholder="Ort suchen (z.B. Berlin, München, Zürich)..." class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
          <button id="mapSearchBtn" class="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container font-bold text-xs">Suchen</button>
          <button id="mapLayerBtn" class="px-4 py-2 rounded-xl bg-surface-container-high text-primary text-xs font-semibold">Satellit wechseln</button>
        </div>
        <div id="leafletMapBox" class="w-full h-[420px] rounded-xl overflow-hidden border border-primary/25 bg-surface-container-lowest"></div>
      </div>
    `;
    if (typeof L === 'undefined') {
      root.querySelector('#leafletMapBox').innerHTML = '<div class="p-8 text-center text-outline">Leaflet Bibliothek offline – Kartenkacheln benötigen Internetverbindung.</div>';
      return;
    }
    const map = L.map(root.querySelector('#leafletMapBox')).setView([48.137, 11.576], 11);
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: '© Esri' });
    let isSat = false;
    let marker = L.marker([48.137, 11.576]).addTo(map).bindPopup('München — ehoser+ Node').openPopup();

    root.querySelector('#mapLayerBtn').onclick = () => {
      isSat = !isSat;
      if (isSat) { map.removeLayer(osm); sat.addTo(map); root.querySelector('#mapLayerBtn').textContent = 'Standardkarte'; }
      else { map.removeLayer(sat); osm.addTo(map); root.querySelector('#mapLayerBtn').textContent = 'Satellit wechseln'; }
    };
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
          <input id="weatherCity" type="text" value="München" placeholder="Stadt eingeben..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <button id="weatherSearchBtn" class="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Abrufen</button>
        </div>
        <div id="weatherCard" class="p-6 rounded-2xl bg-surface-container-lowest border border-primary/20">Lädt Wetterdaten...</div>
      </div>
    `;
    async function load() {
      const city = root.querySelector('#weatherCity').value.trim() || 'München';
      const card = root.querySelector('#weatherCard');
      try {
        const d = await apiFetch(`/api/weather?city=${encodeURIComponent(city)}`);
        const c = d.current || {};
        card.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div class="font-label-xs text-xs uppercase text-primary">${d.offlineFallback ? 'Offline Fallback-Werte' : 'Live Open-Meteo'}</div>
              <h3 class="font-headline-lg text-3xl font-bold text-on-surface mt-1">${escHtml(d.location)}</h3>
            </div>
            <div class="text-5xl font-extrabold text-primary">${c.temperature_2m ?? '–'}°C</div>
          </div>
          <div class="grid grid-cols-3 gap-3 mt-6">
            <div class="p-3 rounded-xl bg-surface-container-high"><span class="text-xs text-outline block">Gefühlt</span><strong class="text-lg">${c.apparent_temperature ?? '–'}°C</strong></div>
            <div class="p-3 rounded-xl bg-surface-container-high"><span class="text-xs text-outline block">Luftfeuchte</span><strong class="text-lg">${c.relative_humidity_2m ?? '–'}%</strong></div>
            <div class="p-3 rounded-xl bg-surface-container-high"><span class="text-xs text-outline block">Wind</span><strong class="text-lg">${c.wind_speed_10m ?? '–'} km/h</strong></div>
          </div>
        `;
      } catch (err) {
        card.innerHTML = `<div class="text-error text-sm">${escHtml(err.message)}</div>`;
      }
    }
    root.querySelector('#weatherSearchBtn').onclick = load;
    root.querySelector('#weatherCity').addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
    load();
  }

  // ── 4. NACHRICHTEN ────────────────────────────────────────────────────────
  function buildNewsApp(root) {
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex gap-2">
          <button data-nc="de" class="news-cat px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold">Deutschland (Tagesschau)</button>
          <button data-nc="tech" class="news-cat px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold">Tech Pulse</button>
        </div>
        <div id="newsFeedList" class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1"></div>
      </div>
    `;
    async function loadNews(cat) {
      const box = root.querySelector('#newsFeedList');
      box.innerHTML = '<div class="text-sm text-outline p-4">Lädt Schlagzeilen...</div>';
      const data = await apiFetch(`/api/news?category=${encodeURIComponent(cat)}`);
      box.innerHTML = (data.items || []).map((n) => `
        <a href="${escHtml(n.url)}" target="_blank" rel="noopener noreferrer" class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 hover:border-primary/50 transition flex flex-col justify-between gap-2">
          <div>
            <span class="font-mono text-[10px] text-primary uppercase">${escHtml(n.source)}</span>
            <h4 class="font-semibold text-sm text-on-surface mt-1">${escHtml(n.title)}</h4>
            <p class="text-xs text-on-surface-variant mt-1 line-clamp-2">${escHtml(n.summary)}</p>
          </div>
          <span class="text-[10px] font-mono text-outline">Öffnen →</span>
        </a>
      `).join('');
    }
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
    root.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-5 flex flex-col gap-3">
          <input id="noteTitle" placeholder="Titel der Notiz..." class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <textarea id="noteContent" rows="6" placeholder="Inhalt schreiben..." class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm"></textarea>
          <button id="saveNoteBtn" class="py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Notiz speichern</button>
        </div>
        <div id="notesList" class="md:col-span-7 flex flex-col gap-2.5 max-h-[360px] overflow-y-auto"></div>
      </div>
    `;
    async function load() {
      const data = await apiFetch('/api/apps/notes');
      root.querySelector('#notesList').innerHTML = (data.notes || []).map((n) => `
        <div class="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex justify-between gap-3">
          <div class="min-w-0">
            <div class="font-bold text-sm text-primary">${escHtml(n.title)}</div>
            <p class="text-xs text-on-surface-variant whitespace-pre-wrap mt-1">${escHtml(n.content)}</p>
          </div>
          <button data-del-note="${n.id}" class="text-error hover:underline text-xs shrink-0 self-start">Löschen</button>
        </div>
      `).join('') || '<div class="text-sm text-outline">Noch keine Notizen.</div>';
      root.querySelectorAll('[data-del-note]').forEach((b) => {
        b.onclick = async () => {
          await apiFetch(`/api/apps/notes/${b.dataset.delNote}`, { method: 'DELETE' });
          load();
        };
      });
    }
    root.querySelector('#saveNoteBtn').onclick = async () => {
      const title = root.querySelector('#noteTitle').value.trim();
      const content = root.querySelector('#noteContent').value.trim();
      if (!title && !content) return;
      await apiFetch('/api/apps/notes', { method: 'POST', body: JSON.stringify({ title: title || 'Notiz', content }) });
      root.querySelector('#noteTitle').value = '';
      root.querySelector('#noteContent').value = '';
      showToast('Notiz gespeichert!');
      load();
    };
    load();
  }

  // ── 6. TO-DO & KANBAN ─────────────────────────────────────────────────────
  function buildTodosApp(root) {
    if (!window.__EHOSER_USER__) {
      window.EhoserUI.renderAuthGate(root, 'Aufgaben-Board – Anmeldung erforderlich', 'Melde dich an, um dein persönliches Kanban-Board zu verwalten.');
      return;
    }
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex gap-2">
          <input id="todoInput" placeholder="Neue Aufgabe hinzufügen..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <button id="addTodoBtn" class="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Hinzufügen</button>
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
      root.querySelector('#kanbanCols').innerHTML = COLS.map((col) => {
        const items = todos.filter((t) => t.status === col.key);
        return `
          <div class="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-2 min-h-[260px]">
            <div class="font-mono text-xs uppercase font-bold ${col.color} pb-1 border-b border-outline-variant/20">${col.label} (${items.length})</div>
            ${items.map((t) => `
              <div class="p-2.5 rounded-lg bg-surface-container-high flex flex-col gap-2">
                <div class="text-xs font-medium text-on-surface">${escHtml(t.title)}</div>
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
      inp.value = '';
      await apiFetch('/api/apps/todos', { method: 'POST', body: JSON.stringify({ title, status: 'todo' }) });
      load();
    }
    root.querySelector('#addTodoBtn').onclick = add;
    root.querySelector('#todoInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    load();
  }

  // ── 7. TASCHENRECHNER ─────────────────────────────────────────────────────
  function buildCalcApp(root) {
    let expr = '';
    root.innerHTML = `
      <div class="max-w-sm mx-auto flex flex-col gap-3">
        <div id="calcScreen" class="p-4 rounded-xl bg-surface-container-lowest border border-primary/25 text-right font-mono text-2xl text-primary min-h-[64px] break-all">0</div>
        <div class="grid grid-cols-4 gap-2" id="calcKeys">
          ${['C', '(', ')', '/', 'sin(', 'cos(', 'sqrt(', '*', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '^', '0', '.', 'pi', '='].map((k) => `
            <button data-k="${k}" class="py-3 rounded-xl font-mono text-sm font-bold ${k === '=' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high hover:bg-surface-bright text-on-surface'}">${k}</button>
          `).join('')}
        </div>
      </div>
    `;
    const screen = root.querySelector('#calcScreen');
    root.querySelectorAll('[data-k]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.k;
        if (k === 'C') { expr = ''; screen.textContent = '0'; return; }
        if (k === '=') {
          try {
            const safe = expr
              .replace(/\^/g, '**')
              .replace(/sin\(/g, 'Math.sin(')
              .replace(/cos\(/g, 'Math.cos(')
              .replace(/sqrt\(/g, 'Math.sqrt(')
              .replace(/\bpi\b/g, 'Math.PI');
            const val = Function(`"use strict"; return (${safe});`)();
            expr = String(Number.isFinite(val) ? Number(val.toFixed(8)) : 'Fehler');
            screen.textContent = expr;
          } catch {
            screen.textContent = 'Fehler';
            expr = '';
          }
          return;
        }
        expr += k;
        screen.textContent = expr;
      };
    });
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
            <a href="/site/${escHtml(s.slug)}" target="_blank" class="px-3 py-1 rounded-lg bg-surface-container-high text-primary text-xs font-semibold">Öffnen</a>
            <button data-del-site="${escHtml(s.id)}" class="text-error text-xs">✕</button>
          </div>
        </div>
      `).join('');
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
          <h4 class="font-bold text-sm text-primary">Crypto Passwort-Generator</h4>
          <div class="flex items-center gap-3">
            <label class="text-xs text-outline">Länge: <b id="pwdLenVal">18</b></label>
            <input id="pwdLen" type="range" min="10" max="40" value="18" class="flex-1 accent-primary" />
          </div>
          <div id="pwdOut" class="p-3 rounded-lg bg-surface-container-high font-mono text-sm text-secondary break-all">–</div>
          <div class="flex gap-2">
            <button id="genPwdBtn" class="flex-1 py-2 rounded-lg bg-primary-container text-on-primary-container font-bold text-xs">Generieren</button>
            <button id="copyPwdBtn" class="py-2 px-3 rounded-lg bg-surface-container-high text-xs">Kopieren</button>
          </div>
        </div>
        <div class="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/25 flex flex-col gap-3">
          <h4 class="font-bold text-sm text-primary">SHA-256 Hash Generator</h4>
          <input id="hashInput" placeholder="Text eingeben..." class="px-3 py-2 rounded-lg bg-surface-container-high text-sm focus:outline-none" />
          <div id="hashOut" class="p-3 rounded-lg bg-surface-container-high font-mono text-[11px] text-tertiary break-all min-h-[56px]">Hash erscheint live...</div>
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
    }
    root.querySelector('#pwdLen').oninput = genPwd;
    root.querySelector('#genPwdBtn').onclick = genPwd;
    root.querySelector('#copyPwdBtn').onclick = () => {
      navigator.clipboard.writeText(root.querySelector('#pwdOut').textContent);
      showToast('Passwort kopiert!');
    };
    root.querySelector('#hashInput').oninput = async (e) => {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e.target.value));
      root.querySelector('#hashOut').textContent = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    };
    genPwd();
  }

  // ── 10. QR-CODE STUDIO ────────────────────────────────────────────────────
  function buildQRApp(root) {
    root.innerHTML = `
      <div class="flex flex-col items-center gap-4 max-w-md mx-auto">
        <div class="w-full flex gap-2">
          <input id="qrText" value="https://ehoser.plus" placeholder="Link oder Text eingeben..." class="flex-1 px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm" />
          <button id="qrMakeBtn" class="px-4 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-xs">Erzeugen</button>
        </div>
        <canvas id="qrCanvas" width="240" height="240" class="rounded-xl bg-white p-3 shadow-xl"></canvas>
        <button id="qrDlBtn" class="px-4 py-2 rounded-lg bg-surface-container-high text-primary text-xs font-semibold">Als PNG herunterladen</button>
      </div>
    `;
    function drawQR() {
      const text = root.querySelector('#qrText').value || 'ehoser+';
      const canvas = root.querySelector('#qrCanvas');
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (typeof qrcode === 'function') {
        const qr = qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        const count = qr.getModuleCount();
        const cell = Math.floor(216 / count);
        const offset = Math.floor((240 - cell * count) / 2);
        ctx.fillStyle = '#17130a';
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
          }
        }
      }
    }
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
          <div class="flex items-center justify-between">
            <span class="text-xs font-mono text-primary font-bold">JSON Formatter</span>
            <button id="fmtJsonBtn" class="px-3 py-1 rounded bg-primary-container text-on-primary-container text-xs font-bold">Formatieren</button>
          </div>
          <textarea id="jsonIn" rows="10" class="p-3 rounded-xl bg-surface-container-lowest font-mono text-xs border border-outline-variant/30">{"platform":"ehoser+","edition":"Golden","active":true}</textarea>
        </div>
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-mono text-primary font-bold">JS Sandbox</span>
            <button id="runJsBtn" class="px-3 py-1 rounded bg-primary-container text-on-primary-container text-xs font-bold">Ausführen</button>
          </div>
          <textarea id="jsIn" rows="5" class="p-3 rounded-xl bg-surface-container-lowest font-mono text-xs border border-outline-variant/30">const sum = [1, 2, 3, 4].reduce((a, b) => a + b, 0);\nreturn "Ergebnis: " + sum;</textarea>
          <pre id="jsOut" class="p-3 rounded-xl bg-surface-dim font-mono text-xs text-emerald-400 min-h-[100px] overflow-auto">Output...</pre>
        </div>
      </div>
    `;
    root.querySelector('#fmtJsonBtn').onclick = () => {
      try {
        const parsed = JSON.parse(root.querySelector('#jsonIn').value);
        root.querySelector('#jsonIn').value = JSON.stringify(parsed, null, 2);
        showToast('Valides JSON formatiert');
      } catch (e) {
        showToast('JSON Fehler: ' + e.message, 'error');
      }
    };
    root.querySelector('#runJsBtn').onclick = () => {
      try {
        const res = Function(root.querySelector('#jsIn').value)();
        root.querySelector('#jsOut').textContent = typeof res === 'object' ? JSON.stringify(res, null, 2) : String(res ?? 'OK');
      } catch (e) {
        root.querySelector('#jsOut').textContent = 'Fehler: ' + e.message;
      }
    };
  }

  // ── 12. SPIELE-ECKE (SNAKE, 2048, TIC-TAC-TOE) ────────────────────────────
  function buildGamesApp(root) {
    let cleanupGame = null;
    root.innerHTML = `
      <div class="flex flex-col gap-4">
        <div class="flex gap-2">
          <button data-g="snake" class="g-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold">🐍 Snake</button>
          <button data-g="ttt" class="g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold">⭕ Tic-Tac-Toe</button>
          <button data-g="2048" class="g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold">🧩 2048</button>
        </div>
        <div id="gameStage" class="flex justify-center"></div>
      </div>
    `;
    function startGame(g) {
      if (cleanupGame) { cleanupGame(); cleanupGame = null; }
      const stage = root.querySelector('#gameStage');
      if (g === 'snake') {
        stage.innerHTML = `
          <div class="flex flex-col items-center gap-3">
            <div class="flex items-center gap-4 text-xs font-mono"><span>Score: <b id="snScore" class="text-primary">0</b></span><button id="snRestart" class="px-3 py-1 rounded bg-surface-container-high text-primary">Neu</button></div>
            <canvas id="snCanvas" width="320" height="320" class="rounded-xl bg-surface-container-lowest border border-primary/30"></canvas>
            <div class="text-[11px] text-outline">Steuerung: Pfeiltasten oder WASD</div>
          </div>
        `;
        const cvs = stage.querySelector('#snCanvas');
        const ctx = cvs.getContext('2d');
        let snake = [{ x: 8, y: 8 }], dir = { x: 1, y: 0 }, food = { x: 12, y: 8 }, score = 0;
        function reset() { snake = [{ x: 8, y: 8 }]; dir = { x: 1, y: 0 }; food = { x: 12, y: 8 }; score = 0; stage.querySelector('#snScore').textContent = '0'; }
        const onKey = (e) => {
          const m = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key];
          if (m && (m[0] !== -dir.x || m[1] !== -dir.y)) { e.preventDefault(); dir = { x: m[0], y: m[1] }; }
        };
        window.addEventListener('keydown', onKey);
        stage.querySelector('#snRestart').onclick = reset;
        const timer = setInterval(() => {
          const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
          if (head.x < 0 || head.y < 0 || head.x >= 16 || head.y >= 16 || snake.some((s) => s.x === head.x && s.y === head.y)) { reset(); return; }
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            score++; stage.querySelector('#snScore').textContent = String(score);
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
          x.className = x === b ? 'g-tab px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold' : 'g-tab px-4 py-2 rounded-xl bg-surface-container-high text-on-surface-variant text-xs font-semibold';
        });
        startGame(b.dataset.g);
      };
    });
    startGame('snake');
    return () => { if (cleanupGame) cleanupGame(); };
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
            ? 'app-cat-btn px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold whitespace-nowrap'
            : 'app-cat-btn px-3 py-1.5 rounded-lg text-on-surface-variant text-xs whitespace-nowrap';
        });
        renderAppsGrid();
      };
    });
    document.getElementById('backToAppsBtn').onclick = closeRunner;
    renderAppsGrid();
  }

  window.ControlCenterApps = { init, openApp };
})();
