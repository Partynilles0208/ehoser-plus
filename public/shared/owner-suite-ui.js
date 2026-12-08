(function () {
  'use strict';

  const OWNER_CONTROL_GROUPS = [
    {
      id: 'lockdown',
      title: '1. Total-Lockdown & Erreichbarkeit',
      icon: 'lock',
      desc: 'Macht die gesamte Plattform für alle anderen Verbindungen unerreichbar — auch für Admins.',
      controls: [
        { key: 'lockdownEnabled', type: 'toggle', label: 'Total-Lockdown aktiv', desc: 'Lehnt jede nicht-autorisierte Verbindung sofort ab.' },
        {
          key: 'lockdownMode', type: 'select', label: 'Verhalten für Blockierte',
          desc: 'Wie sich der Server gegenüber fremden IPs verhält.',
          options: [
            { value: 'drop', label: 'TCP-Verbindung abbrechen (wie offline / nicht existent)' },
            { value: 'empty_404', label: 'Leere 404 Antwort (ohne Inhalt)' },
            { value: 'maintenance', label: 'Wartungsseite (503 HTML)' }
          ]
        },
        { key: 'lockdownAllowLockedIp', type: 'toggle', label: 'Sperr-IP automatisch erlauben', desc: 'Geräte-IP, auf der Lockdown aktiviert wurde, bleibt immer freigegeben.' },
        { key: 'lockdownAllowOwnerDevices', type: 'toggle', label: '@nils Schlüssel-Geräte erlauben', desc: 'Jedes Gerät, auf dem @nils je angemeldet war (HttpOnly-Cookie), darf immer rein.' },
        { key: 'lockdownAllowSessionToken', type: 'toggle', label: '@nils Session-Token erlauben', desc: 'Aktive @nils Sitzung darf auch über Mobilnetz/neue IP passieren.' },
        { key: 'lockdownStrictBlockAdmins', type: 'toggle', label: 'Auch andere Admins aussperren', desc: 'Blockiert im Lockdown alle normalen Admins gnadenlos.' },
        { key: 'lockdownLockedByIp', type: 'text', label: 'Gespeicherte Sperr-IP', desc: 'IP des Geräts, von dem aus gesperrt wurde.', placeholder: '127.0.0.1' },
        { key: 'maintenanceTitle', type: 'text', label: 'Wartungs-Überschrift', desc: 'Nur im Modus Wartungsseite (503) sichtbar.' },
        { key: 'maintenanceMessage', type: 'text', label: 'Wartungs-Nachricht', desc: 'Hinweistext im Modus Wartungsseite (503).' }
      ],
      actions: [
        { id: 'enable_total_lockdown', label: '🔒 Seite JETZT komplett sperren', tone: 'danger', desc: 'Speichert deine aktuelle IP, registriert dein Gerät & lehnt jeden anderen ab.' },
        { id: 'disable_total_lockdown', label: '🔓 Lockdown sofort aufheben', tone: 'gold', desc: 'Macht die Seite wieder für normale Besucher erreichbar.' },
        { id: 'panic_lockdown_and_logout', label: '🚨 PANIK-LOCKDOWN + ALLE KICKEN', tone: 'danger', desc: 'Total-Lockdown + Admins einfrieren + alle fremden Sessions beenden.', confirm: 'Wirklich Notfall-Lockdown aktivieren, Admins einfrieren und alle anderen Nutzer abmelden?' },
        { id: 'panic_unlock_restore', label: '🟢 Notfall-Sperre komplett beenden', tone: 'emerald', desc: 'Deaktiviert Lockdown, Admin-Freeze und Read-Only.' },
        { id: 'set_locked_ip_current', label: '📍 Aktuelle IP als Sperr-IP setzen', tone: 'neutral', desc: 'Aktualisiert lockdownLockedByIp auf deine aktuelle IP.' },
        { id: 'clear_lockdown_log', label: '🧹 Blockierungs-Log leeren', tone: 'neutral', desc: 'Setzt Lockdown-Zähler & Protokoll zurück.' }
      ]
    },
    {
      id: 'governance',
      title: '2. Admin-Kontrolle & @nils Unantastbarkeit',
      icon: 'shield_lock',
      desc: 'Entzieht Admins bei Bedarf Rechte und schützt @nils mit automatischem Gegen-Ban.',
      controls: [
        { key: 'freezeOtherAdmins', type: 'toggle', label: 'Alle anderen Admins einfrieren', desc: 'Nimmt jedem außer @nils sofort alle Admin-Rechte (ohne Konto zu löschen).' },
        { key: 'nilsReverseIpBan', type: 'toggle', label: '@nils Reverse-IP-Ban Schild', desc: 'Wer versucht @nils zu ändern/bannen/löschen, bannt sich & seine IP sofort selbst.' },
        { key: 'allowAdminPromoteAdmins', type: 'toggle', label: 'Admins dürfen Admins ernennen', desc: 'Sonst darf ausschließlich @nils den Admin-Rang vergeben oder entfernen.' },
        { key: 'allowAdminEditUsers', type: 'toggle', label: 'Admins dürfen Nutzer bearbeiten', desc: 'Schaltet Bearbeiten, Coins, Passwort-Reset & Bans für andere Admins frei.' },
        { key: 'allowAdminDeleteUsers', type: 'toggle', label: 'Admins dürfen Konten löschen', desc: 'Erlaubt anderen Admins Nutzerkonten permanent zu löschen.' },
        { key: 'allowAdminBanIps', type: 'toggle', label: 'Admins dürfen IP-Bans setzen', desc: 'Steuert Schreibzugriff auf die globale IP-Sperrliste.' },
        { key: 'allowAdminMassEmail', type: 'toggle', label: 'Admins dürfen Broadcast-Mails senden', desc: 'Erlaubt Massen-E-Mails an alle Nutzer durch andere Admins.' },
        { key: 'allowAdminViewEvents', type: 'toggle', label: 'Admins sehen System-Events', desc: 'Steuert Zugriff auf Server/Dev-Event-Logs.' },
        { key: 'allowAdminClearCache', type: 'toggle', label: 'Admins dürfen Caches leeren', desc: 'Erlaubt anderen Admins Cache-Resets.' },
        { key: 'allowAdminBotProtection', type: 'toggle', label: 'Admins verwalten KI-Schutzliste', desc: 'Steuert Bearbeitung von KI-Anweisungen & Schutzliste durch Admins.' }
      ],
      actions: [
        { id: 'freeze_all_admins', label: '🧊 Alle anderen Admins einfrieren', tone: 'warn', desc: 'Nur noch @nils hat Admin-Zugriff.' },
        { id: 'unfreeze_all_admins', label: '☀️ Admin-Freeze aufheben', tone: 'emerald', desc: 'Andere Admins erhalten ihre Admin-Konsole zurück.' },
        { id: 'demote_all_other_admins', label: '⬇️ Alle anderen Admins degradieren', tone: 'danger', desc: 'Stuft jeden Admin außer @nils dauerhaft zu Mitglied herab.', confirm: 'Wirklich ALLE anderen Admins zu normalen Mitgliedern herabstufen?' },
        { id: 'nuclear_logout_others', label: '☢️ Alle anderen abmelden', tone: 'danger', desc: 'Beendet jede aktive Sitzung außer deiner eigenen.', confirm: 'Wirklich alle anderen aktiven Nutzersitzungen sofort beenden?' }
      ]
    },
    {
      id: 'access',
      title: '3. Zugangscode (Gate), Auth & Registrierung',
      icon: 'vpn_key',
      desc: 'Steuert Code-Gate, Neuregistrierungen, Logins, Altersgrenzen und Sitzungsdauer.',
      controls: [
        { key: 'gateEnabled', type: 'toggle', label: 'Zugangscode-Gate aktiv', desc: 'Schaltet den Code-Gate vor der gesamten Plattform ein/aus.' },
        { key: 'gateCustomCode', type: 'text', label: 'Eigener Gate-Code (leer = Standard)', desc: 'Überschreibt den Standard-Zugangscode dynamisch.', placeholder: 'Standard (020818)' },
        { key: 'gateMaxAttempts', type: 'number', label: 'Max. Gate-Fehlversuche', min: 1, max: 50, desc: 'Rate-Limit bevor IP temporär blockiert wird.' },
        { key: 'registrationEnabled', type: 'toggle', label: 'Registrierung offen', desc: 'Erlaubt neuen Nutzern ein Konto zu erstellen.' },
        { key: 'loginEnabled', type: 'toggle', label: 'Logins erlaubt (für Nicht-@nils)', desc: 'Blockiert neue Anmeldungen; @nils kommt immer rein.' },
        { key: 'passwordResetEnabled', type: 'toggle', label: 'Passwort-Reset aktiviert', desc: 'Schaltet „Passwort vergessen“ frei.' },
        { key: 'requireVerifiedEmailLogin', type: 'toggle', label: 'Nur verifizierte E-Mails einloggen', desc: 'Unverifizierte Konten können sich nicht anmelden.' },
        { key: 'allowMobileAppBypass', type: 'toggle', label: 'Mobile-App Gate-Bypass', desc: 'Erlaubt der ehoser+ App direkten Login-Zugriff.' },
        { key: 'minRegistrationAge', type: 'number', label: 'Mindestalter Registrierung', min: 13, max: 21, desc: 'Standard: 13 Jahre.' },
        { key: 'kindlyAgeCutoff', type: 'number', label: 'Kindly U-Altersgrenze', min: 13, max: 21, desc: 'Unter diesem Alter automatischer Kindly-Kindermodus.' },
        { key: 'sessionMaxDays', type: 'number', label: 'Sitzungsdauer (Tage)', min: 1, max: 90, desc: 'Gültigkeit neuer Login-Tokens & Cookies.' },
        { key: 'reservedUsernames', type: 'list', label: 'Reservierte Benutzernamen', desc: 'Gesperrte Handles bei der Registrierung (@nils ist immer dabei).' }
      ],
      actions: [
        { id: 'reset_gate_custom_code', label: '🔑 Eigenen Gate-Code löschen', tone: 'neutral', desc: 'Stellt den Server-Standardcode wieder her.' },
        { id: 'clear_all_rate_limits', label: '⏱️ Alle Rate-Limits zurücksetzen', tone: 'neutral', desc: 'Entsperrt temporär blockierte Login-/Gate-Versuche sofort.' }
      ]
    },
    {
      id: 'modules',
      title: '4. Modul Kill-Switches (Plattform-Schalter)',
      icon: 'toggle_on',
      desc: 'Schaltet einzelne ehoser+ Module in Echtzeit weltweit an oder ab.',
      controls: [
        { key: 'moduleChatEnabled', type: 'toggle', label: 'Chat-System', desc: 'Gesamtes Messenger-Modul (/chat/).' },
        { key: 'moduleDirectMessagesEnabled', type: 'toggle', label: 'Direktnachrichten (DMs)', desc: '1:1 Chats zwischen Mitgliedern.' },
        { key: 'moduleGroupChatsEnabled', type: 'toggle', label: 'Gruppen- & VIP-Kanäle', desc: 'Erstellen & Nutzen von Gruppenräumen.' },
        { key: 'moduleAudioCallsEnabled', type: 'toggle', label: 'Audio-Anrufe', desc: 'Sprach-Anrufe & Call-Endpunkte.' },
        { key: 'moduleVideoCallsEnabled', type: 'toggle', label: 'Video-Räume', desc: 'Video-Konferenzräume & Video-Notizen.' },
        { key: 'moduleLabsEnabled', type: 'toggle', label: 'ehoser Labs & Love', desc: 'Experimentelle Labs & Love-Studio.' },
        { key: 'moduleEhoserBotEnabled', type: 'toggle', label: 'ehoser bot', desc: 'Studio-KI EB1–EB7 in Labs.' },
        { key: 'moduleControlCenterEnabled', type: 'toggle', label: 'Control Center', desc: 'App-Zentrale (/control-center/).' },
        { key: 'moduleGamesEnabled', type: 'toggle', label: 'Arcade & Spiele', desc: 'Spiele-Katalog & Coin-Heartbeat.' },
        { key: 'moduleApiPortalEnabled', type: 'toggle', label: 'API-Portal', desc: 'Dokumentation & Sandbox (/api-portal/).' },
        { key: 'moduleDeveloperEnabled', type: 'toggle', label: 'Developer Portal', desc: 'Projekte, API-Keys & Webhooks (/developer/).' },
        { key: 'moduleUploadsEnabled', type: 'toggle', label: 'Avatar- & Datei-Uploads', desc: 'Hochladen von Profilbildern & Code-Snippets.' },
        { key: 'externalApiV1Enabled', type: 'toggle', label: 'Externe API /api/v1/*', desc: 'Schalter für externe API-Anfragen mit x-api-key.' }
      ],
      actions: [
        { id: 'disable_all_modules', label: '⏸️ Alle Module pausieren', tone: 'warn', desc: 'Deaktiviert alle 13 Module für Nutzer (nur @nils behält Zugriff).' },
        { id: 'enable_all_modules', label: '▶️ Alle Module aktivieren', tone: 'emerald', desc: 'Schaltet alle 13 Plattform-Module wieder ein.' }
      ]
    },
    {
      id: 'ai',
      title: '5. KI Command Center (Modelle EB1–EB7 & Guardrails)',
      icon: 'psychology',
      desc: 'Kontrolliert Token-Limits, Temperatur, Gedächtnis und zugelassene Bot-Modelle.',
      controls: [
        { key: 'aiGlobalEnabled', type: 'toggle', label: 'Globale KI-Engine aktiv', desc: 'Hauptschalter für jede KI-Generierung.' },
        { key: 'aiAllowControlCenterKi', type: 'toggle', label: 'Control-Center KI (/api/ki)', desc: 'Erlaubt die allgemeine Frage-Antwort-KI.' },
        { key: 'aiAllowAuraMessenger', type: 'toggle', label: 'Aura AI im Chat', desc: 'Automatische Antworten in @aura Threads.' },
        { key: 'aiAllowLoveCommand', type: 'toggle', label: '/love Befehl im Bot', desc: 'Erlaubt das Aktivieren des Love-Modus.' },
        { key: 'aiAllowMemory', type: 'toggle', label: 'KI-Langzeitgedächtnis schreiben', desc: 'Erlaubt das Speichern neuer Fakten in /api/ai/memory.' },
        { key: 'aiProtectedEmailAlerts', type: 'toggle', label: 'Schutzlisten-Mail-Alarme', desc: 'Sendet Mails bei Anfragen zu geschützten Namen.' },
        { key: 'aiAllowedBotModels', type: 'models', label: 'Freigeschaltete Bot-Modelle', desc: 'Einzeln EB1 bis EB7 erlauben oder sperren.' },
        { key: 'aiMaxTokens', type: 'number', label: 'Max. Ausgabe-Tokens', min: 120, max: 4000, desc: 'Antwortlänge der KI-Modelle (120–4000).' },
        { key: 'aiTemperature', type: 'number', step: '0.05', label: 'KI-Temperatur (Kreativität)', min: 0, max: 1.5, desc: '0.0 präzise bis 1.5 sehr kreativ.' },
        {
          key: 'aiWaitlistMode', type: 'select', label: 'Labs Bot Zugang',
          desc: 'Sofortzugang oder manuelle Freigabe.',
          options: [
            { value: 'instant', label: 'Sofortzugang aktiv' },
            { value: 'manual', label: 'Manuell (Warteliste)' }
          ]
        }
      ],
      actions: [
        { id: 'disable_all_ai', label: '🧠 Alle KI-Systeme pausieren', tone: 'warn', desc: 'Stoppt KI, Aura Chat, Memory & Bot sofort.' },
        { id: 'enable_all_ai', label: '⚡ Alle KI-Systeme einschalten', tone: 'emerald', desc: 'Aktiviert sämtliche KI-Module wieder.' },
        { id: 'clear_bot_alerts', label: '🗑️ Bot-Schutzmeldungen löschen', tone: 'neutral', desc: 'Leert das Protokoll der Schutz-Alarme.' }
      ]
    },
    {
      id: 'security',
      title: '6. Sicherheit, Read-Only & Wortfilter',
      icon: 'security',
      desc: 'Globale Schreibsperre, Passwort-Stärke, Wortfilter und API-Key-Verifizierung.',
      controls: [
        { key: 'readOnlyMode', type: 'toggle', label: 'Plattform Read-Only Modus', desc: 'Nur Lesen erlaubt (POST/PUT/DELETE für Nutzer blockiert; @nils frei).' },
        { key: 'globalWordFilterEnabled', type: 'toggle', label: 'Globaler Chat-Wortfilter aktiv', desc: 'Zensiert definierte Wörter automatisch in allen Chats.' },
        { key: 'globalBlockedWords', type: 'list', label: 'Blockierte Wörter (kommagetrennt)', desc: 'Werden im Chat durch *** ersetzt.' },
        { key: 'minPasswordLength', type: 'number', label: 'Min. Passwortlänge', min: 6, max: 24, desc: 'Gilt für Registrierung, Passwort-Änderung & Resets.' },
        { key: 'requireVerifiedForApiKeys', type: 'toggle', label: 'Verifizierte E-Mail für API-Keys', desc: 'Verhindert API-Key Erstellung für unverifizierte Konten.' }
      ],
      actions: [
        { id: 'clear_all_ip_bans', label: '🕊️ Alle IP-Sperren aufheben', tone: 'warn', desc: 'Leert die gesamte IP-Ban-Tabelle.' },
        { id: 'unban_all_users', label: '🔓 Alle gesperrten Konten entsperren', tone: 'warn', desc: 'Hebt jede Kontosperre auf.' },
        { id: 'verify_all_unverified', label: '✅ Alle Nutzer-E-Mails verifizieren', tone: 'emerald', desc: 'Setzt alle unverifizierten Konten sofort auf verifiziert.' }
      ]
    },
    {
      id: 'economy',
      title: '7. Coins, Wirtschaft & Globale Themes',
      icon: 'paid',
      desc: 'Startguthaben, tägliches Coin-Limit, globale Theme-Geschenke & Standard-USK.',
      controls: [
        { key: 'startingCoins', type: 'number', label: 'Start-Coins bei Registrierung', min: 0, max: 10000, desc: 'Wie viele Coins neue Mitglieder erhalten.' },
        { key: 'gameCoinsPerMinute', type: 'number', label: 'Coins pro Spiel-Minute', min: 0, max: 50, desc: 'Belohnung je Heartbeat im Arcade-Bereich.' },
        { key: 'maxDailyCoins', type: 'number', label: 'Max. Tages-Limit pro Nutzer', min: 0, max: 100000, desc: 'Schutz vor Coin-Farming.' },
        { key: 'defaultTheme', type: 'text', label: 'Standard-Theme ID', desc: 'z.B. golden, cyberpunk, emerald...', placeholder: 'golden' },
        { key: 'unlockAllThemesGlobal', type: 'toggle', label: 'Alle 52+ Themes für ALLE öffnen', desc: 'Schaltet Premium-Themes vorübergehend für jeden Nutzer frei.' },
        { key: 'unlockPrideGlobal', type: 'toggle', label: 'LGBTQIA+ Pride Event global öffnen', desc: 'Aktiviert das Pride Theme & Vorteile für alle.' },
        {
          key: 'defaultKindlyUsk', type: 'select', label: 'Standard Kindly USK',
          desc: 'Start-Jugendschutzstufe für neue U18-Konten.',
          options: [
            { value: '0', label: 'USK 0' }, { value: '6', label: 'USK 6' },
            { value: '12', label: 'USK 12' }, { value: '16', label: 'USK 16' }, { value: '18', label: 'USK 18' }
          ]
        }
      ],
      actions: []
    },
    {
      id: 'communication',
      title: '8. Globale Banner, MOTD & Broadcasts',
      icon: 'campaign',
      desc: 'Plattformweite Ankündigungsbanner, System-Mitteilungen in Chats & Test-Mail.',
      controls: [
        { key: 'globalBannerEnabled', type: 'toggle', label: 'Globales Top-Banner anzeigen', desc: 'Zeigt deine Nachricht oben auf jeder eingeloggten Seite an.' },
        { key: 'globalBannerText', type: 'text', label: 'Banner-Nachricht', desc: 'Max. 240 Zeichen.', placeholder: 'z.B. Großes Update heute um 20 Uhr!' },
        {
          key: 'globalBannerStyle', type: 'select', label: 'Banner-Farbschema',
          desc: 'Optischer Stil der Leiste.',
          options: [
            { value: 'gold', label: 'Gold (24K Premium)' },
            { value: 'info', label: 'Blau (Info)' },
            { value: 'warn', label: 'Orange (Warnung)' },
            { value: 'danger', label: 'Rot (Wichtig / Alarm)' }
          ]
        },
        { key: 'homeMotd', type: 'text', label: 'Startseiten-MOTD', desc: 'Nachricht des Tages in /api/auth/me.' },
        { key: 'clientAssetVersion', type: 'text', label: 'Client-Asset-Version', desc: 'Manueller Cache-Buster Tag.' }
      ],
      actions: [
        { id: 'bump_asset_version', label: '🔄 Asset-Version hochzählen', tone: 'neutral', desc: 'Erhöht clientAssetVersion automatisch um +1.' },
        { id: 'test_owner_email', label: '✉️ Test-E-Mail an @nils senden', tone: 'gold', desc: 'Prüft die E-Mail-Zustellung direkt an deine hinterlegte Adresse.' }
      ]
    },
    {
      id: 'system',
      title: '9. System-Wartung, Backups & Reset',
      icon: 'backup',
      desc: 'Caches, Logs, JSON Konfigurations-Export/Import und Werkseinstellungen.',
      controls: [],
      actions: [
        { id: 'clear_all_caches', label: '🧹 Alle Server-Caches leeren', tone: 'neutral', desc: 'Feed, KI-Ratings, Settings, Geo & Owner-Config neu laden.' },
        { id: 'clear_dev_events', label: '📜 Dev-Event-Protokoll leeren', tone: 'neutral', desc: 'Löscht alle protokollierten API-Events.' },
        { id: 'clear_owner_audit', label: '📒 Owner-Audit-Log leeren', tone: 'neutral', desc: 'Löscht die Aktivitätshistorie des Eigentümers.' },
        { id: 'export_owner_snapshot', label: '💾 System-Snapshot herunterladen (JSON)', tone: 'gold', desc: 'Exportiert Einstellungen, Geräte, IP-Sperren & KI-Schutz als JSON.' },
        { id: 'reset_owner_config_defaults', label: '♻️ Owner-Regeln auf Standard zurücksetzen', tone: 'danger', desc: 'Setzt alle Owner-Einstellungen zurück (behält Whitelist).', confirm: 'Owner-Konfiguration wirklich auf Werkseinstellungen zurücksetzen?' }
      ]
    }
  ];

  function countTotalOwnerCapabilities() {
    let n = 0;
    for (const g of OWNER_CONTROL_GROUPS) {
      for (const c of g.controls) {
        n += (c.type === 'models' ? 7 : 1);
      }
      n += g.actions.length;
    }
    // +13 dedicated Sovereign Suite interactive workbench tools (Whitelist add/remove/clear, Device Vault register/rename/revoke/unrevoke/purge/revoke-others, Admin promote/demote, Coin airdrop/reset, Broadcast chat, Keyword delete, Import snapshot, User theme gift)
    return n + 17;
  }

  function mount(opts) {
    const { ui, container, currentUser, getAllUsers, onUsersChanged, onOverviewChanged } = opts;
    if (!container || !currentUser || !currentUser.isOwner) return;
    const esc = ui.escHtml;

    let state = null;
    let activeGroup = 'all';
    let searchQuery = '';

    async function loadState() {
      state = await ui.apiFetch('/api/owner/state');
      render();
    }

    async function patchConfig(patch, toastMsg) {
      try {
        const res = await ui.apiFetch('/api/owner/config', {
          method: 'PUT',
          body: JSON.stringify({ config: patch })
        });
        if (state) state.config = res.config;
        ui.showToast(toastMsg || 'Eigentümer-Einstellung gespeichert', 'success');
        await loadState();
        if (onOverviewChanged) onOverviewChanged();
      } catch (err) {
        ui.showToast(err.message, 'error');
      }
    }

    async function runAction(actionId, payload = {}, confirmText = '') {
      if (confirmText && !confirm(confirmText)) return;
      try {
        const res = await ui.apiFetch('/api/owner/action', {
          method: 'POST',
          body: JSON.stringify({ action: actionId, ...payload })
        });
        if (actionId === 'export_owner_snapshot' && res.snapshot) {
          const blob = new Blob([JSON.stringify(res.snapshot, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `ehoser-owner-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        }
        ui.showToast(res.message || 'Kommando ausgeführt', 'success');
        await loadState();
        if (onUsersChanged) onUsersChanged();
        if (onOverviewChanged) onOverviewChanged();
      } catch (err) {
        ui.showToast(err.message, 'error');
      }
    }

    function toneBtnCls(tone) {
      if (tone === 'danger') return 'bg-red-500/20 hover:bg-red-500/35 border border-red-400/45 text-red-200';
      if (tone === 'warn') return 'bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200';
      if (tone === 'emerald') return 'bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-200';
      if (tone === 'gold') return 'btn-legend-gold';
      return 'bg-surface-container-high hover:bg-primary/15 border border-outline-variant/40 text-on-surface';
    }

    function renderControl(c, cfg) {
      const val = cfg[c.key];
      if (c.type === 'toggle') {
        const on = Boolean(val);
        return `
          <div class="p-3.5 rounded-2xl bg-surface-container-lowest/90 border ${on ? 'border-primary/40' : 'border-outline-variant/25'} flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-xs font-bold text-on-surface">${esc(c.label)}</div>
              <div class="text-[11px] text-outline mt-0.5 leading-snug">${esc(c.desc || '')}</div>
            </div>
            <button type="button" data-owner-toggle="${esc(c.key)}" class="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-mono font-extrabold transition ${on ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-300' : 'bg-white/5 border border-outline-variant/40 text-outline'}">
              ${on ? 'AN' : 'AUS'}
            </button>
          </div>
        `;
      }
      if (c.type === 'models') {
        const cur = new Set(Array.isArray(val) ? val : []);
        return `
          <div class="sm:col-span-2 p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-outline-variant/30 flex flex-col gap-2">
            <div>
              <div class="text-xs font-bold text-on-surface">${esc(c.label)}</div>
              <div class="text-[11px] text-outline">${esc(c.desc || '')}</div>
            </div>
            <div class="flex flex-wrap gap-2">
              ${['EB1', 'EB2', 'EB3', 'EB4', 'EB5', 'EB6', 'EB7'].map((m) => {
                const active = cur.has(m);
                return `<button type="button" data-owner-model="${m}" class="px-3 py-1.5 rounded-xl font-mono text-xs font-bold border transition ${active ? 'bg-primary/20 border-primary/50 text-primary' : 'bg-white/5 border-outline-variant/30 text-outline line-through'}">${m}</button>`;
              }).join('')}
            </div>
          </div>
        `;
      }
      if (c.type === 'select') {
        return `
          <div class="p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-outline-variant/30 flex flex-col gap-2">
            <div>
              <div class="text-xs font-bold text-on-surface">${esc(c.label)}</div>
              <div class="text-[11px] text-outline">${esc(c.desc || '')}</div>
            </div>
            <select data-owner-select="${esc(c.key)}" class="w-full px-3 py-2 rounded-xl bg-black/50 border border-outline-variant/40 text-xs text-on-surface focus:border-primary focus:outline-none">
              ${c.options.map((o) => `<option value="${esc(o.value)}" ${String(val) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
            </select>
          </div>
        `;
      }
      const strVal = Array.isArray(val) ? val.join(', ') : String(val ?? '');
      const inputType = c.type === 'number' ? 'number' : 'text';
      return `
        <div class="p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-outline-variant/30 flex flex-col gap-2">
          <div>
            <div class="text-xs font-bold text-on-surface">${esc(c.label)}</div>
            <div class="text-[11px] text-outline">${esc(c.desc || '')}</div>
          </div>
          <div class="flex items-center gap-2">
            <input type="${inputType}" ${c.min !== undefined ? `min="${c.min}"` : ''} ${c.max !== undefined ? `max="${c.max}"` : ''} ${c.step ? `step="${c.step}"` : ''}
              data-owner-input="${esc(c.key)}" data-input-kind="${esc(c.type)}"
              value="${esc(strVal)}" placeholder="${esc(c.placeholder || '')}"
              class="flex-1 px-3 py-1.5 rounded-xl bg-black/50 border border-outline-variant/40 text-xs font-mono text-on-surface focus:border-primary focus:outline-none" />
            <button type="button" data-owner-save-key="${esc(c.key)}" class="px-3 py-1.5 rounded-xl bg-primary/20 hover:bg-primary/35 border border-primary/40 text-primary text-[11px] font-bold shrink-0">Speichern</button>
          </div>
        </div>
      `;
    }

    function render() {
      if (!state) return;
      const cfg = state.config || {};
      const totalCaps = countTotalOwnerCapabilities();
      const q = searchQuery.trim().toLowerCase();
      const devs = state.trustedDevices || [];
      const wIps = cfg.whitelistIps || [];
      const lockLogs = state.lockdownLog || [];
      const audit = state.auditLog || [];
      const admins = state.admins || [];
      const tel = state.telemetry || {};

      const visibleGroups = OWNER_CONTROL_GROUPS.filter((g) => activeGroup === 'all' || g.id === activeGroup);

      container.innerHTML = `
        <div class="flex flex-col gap-6">
          <!-- Sovereign Hero Banner -->
          <div class="rounded-3xl p-5 sm:p-6 legend-halo-border ${cfg.lockdownEnabled ? 'bg-red-950/35 border-red-400/50' : 'bg-surface-container-low/95 border-primary/35'} border flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div class="flex flex-col gap-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full bg-primary/20 border border-primary/50 text-primary text-[11px] font-mono font-extrabold">👑 EXKLUSIV FÜR @NILS · ${totalCaps}+ FUNKTIONEN</span>
                <span class="px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${cfg.lockdownEnabled ? 'bg-red-500/30 text-red-200 border border-red-400/50' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'}">
                  ${cfg.lockdownEnabled ? '🔒 TOTAL-LOCKDOWN AKTIV' : '🟢 PLATTFORM ERREICHBAR'}
                </span>
                ${cfg.freezeOtherAdmins ? '<span class="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[11px] font-mono font-bold">🧊 ADMINS EINGEFROREN</span>' : ''}
              </div>
              <h2 class="font-headline-sm text-xl sm:text-2xl font-extrabold gold-text-gradient">Sovereign Eigentümer-Kommandozentrale</h2>
              <p class="text-xs text-on-surface-variant">
                Deine aktuelle IP: <strong class="font-mono text-primary">${esc(state.currentIp || 'unbekannt')}</strong>
                · Geräte-Schlüssel: <strong class="font-mono text-emerald-300">${esc(state.currentDeviceId || 'wird gesetzt')}</strong>
                · Abgelehnte Fremd-Verbindungen: <strong class="font-mono text-error">${Number(state.lockdownHits || 0)}</strong>
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5 shrink-0">
              ${cfg.lockdownEnabled
                ? `<button type="button" data-quick-act="disable_total_lockdown" class="px-5 py-3 rounded-2xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-200 text-xs font-extrabold transition">🔓 Lockdown aufheben</button>`
                : `<button type="button" data-quick-act="enable_total_lockdown" class="px-5 py-3 rounded-2xl bg-red-600/30 hover:bg-red-600/45 border border-red-400/60 text-red-100 text-xs font-extrabold shadow-[0_0_25px_rgba(239,68,68,0.3)] transition">🔒 Seite komplett sperren</button>`
              }
              <button type="button" data-quick-act="panic_lockdown_and_logout" data-confirm="Notfall-Lockdown aktivieren, Admins einfrieren und alle anderen Nutzer sofort abmelden?" class="px-4 py-3 rounded-2xl bg-red-900/50 hover:bg-red-800/70 border border-red-400/50 text-red-200 text-xs font-extrabold transition">🚨 Panik-Sperre</button>
            </div>
          </div>

          <!-- Whitelist & Trusted @nils Devices Vault -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <!-- Whitelist IP Manager -->
            <div class="rounded-3xl p-5 bg-surface-container-lowest/95 border border-primary/25 flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-sm font-extrabold text-primary flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">lan</span> IP-Whitelist &amp; Sperr-IP
                  </h3>
                  <p class="text-[11px] text-outline">Im Lockdown kommen nur Sperr-IP, Whitelist-IPs und angemeldete @nils-Geräte durch.</p>
                </div>
                <button type="button" data-quick-act="whitelist_add_current_ip" class="px-3 py-1.5 rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/40 text-primary text-[11px] font-bold shrink-0">+ Meine IP (${esc(state.currentIp || '?')})</button>
              </div>
              <div class="flex gap-2">
                <input id="owAddIpInput" type="text" placeholder="IPv4 / IPv6 zur Whitelist hinzufügen..." class="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-outline-variant/40 text-xs font-mono" />
                <button id="owAddIpBtn" type="button" class="px-4 py-2 rounded-xl btn-legend-gold text-xs font-extrabold">Hinzufügen</button>
                <button type="button" data-quick-act="whitelist_clear" data-confirm="Alle manuellen Whitelist-IPs entfernen?" class="px-3 py-2 rounded-xl bg-error/15 text-error text-xs font-bold">Leeren</button>
              </div>
              <div class="text-[11px] font-mono text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
                Sperr-Gerät-IP: <strong>${esc(cfg.lockdownLockedByIp || 'noch nicht gesetzt')}</strong>
                ${cfg.lockdownLockedAt ? ` (gesetzt: ${esc(cfg.lockdownLockedAt.slice(0, 19).replace('T', ' '))})` : ''}
              </div>
              <div class="flex flex-wrap gap-2 min-h-[34px]">
                ${wIps.length ? wIps.map((ip) => `
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-mono text-xs">
                    <span>${esc(ip)}</span>
                    <button type="button" data-rm-wl-ip="${esc(ip)}" class="hover:text-error font-bold">✕</button>
                  </span>
                `).join('') : '<span class="text-xs text-outline italic">Keine zusätzlichen Whitelist-IPs eingetragen.</span>'}
              </div>
            </div>

            <!-- Trusted @nils Devices Vault -->
            <div class="rounded-3xl p-5 bg-surface-container-lowest/95 border border-primary/25 flex flex-col gap-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="text-sm font-extrabold text-primary flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">devices</span> Geräte-Tresor (Jedes @nils-Login-Gerät)
                  </h3>
                  <p class="text-[11px] text-outline">Bleibt per Langzeit-Schlüsselcookie erhalten — auch nach Abmeldung oder IP-Wechsel.</p>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" data-quick-act="register_current_device" class="px-3 py-1.5 rounded-xl bg-primary/20 text-primary text-[11px] font-bold">Gerät registrieren</button>
                  <button type="button" data-quick-act="revoke_all_other_owner_devices" data-confirm="Alle anderen @nils Schlüssel-Geräte sperren?" class="px-3 py-1.5 rounded-xl bg-error/15 text-error text-[11px] font-bold">Andere sperren</button>
                </div>
              </div>
              <div class="flex flex-col gap-2 max-h-[210px] overflow-y-auto pr-1">
                ${devs.length ? devs.map((d) => `
                  <div class="p-2.5 rounded-xl bg-black/45 border ${d.revoked ? 'border-error/40 opacity-65' : (d.isCurrentDevice ? 'border-emerald-400/50' : 'border-outline-variant/30')} flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <div class="font-bold text-on-surface flex items-center gap-1.5 flex-wrap">
                        <span>${esc(d.label || 'Gerät')}</span>
                        ${d.isCurrentDevice ? '<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">DIESES GERÄT</span>' : ''}
                        ${d.revoked ? '<span class="px-1.5 py-0.5 rounded bg-error/20 text-error text-[10px] font-mono">GESPERRT</span>' : ''}
                      </div>
                      <div class="text-[10px] font-mono text-outline truncate">${esc(d.deviceId)} · IP: ${esc(d.ip || '-')} · ${esc(String(d.lastSeenAt || '').slice(0, 16).replace('T', ' '))}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-rename-dev="${esc(d.deviceId)}" data-cur-label="${esc(d.label || '')}" class="px-2 py-1 rounded bg-white/5 hover:bg-primary/20 text-[10px] font-bold">Name</button>
                      ${d.revoked
                        ? `<button type="button" data-unrevoke-dev="${esc(d.deviceId)}" class="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Freigeben</button>`
                        : `<button type="button" data-revoke-dev="${esc(d.deviceId)}" class="px-2 py-1 rounded bg-error/20 text-error text-[10px] font-bold">Sperren</button>`}
                    </div>
                  </div>
                `).join('') : '<span class="text-xs text-outline italic">Noch keine Geräte gespeichert.</span>'}
              </div>
              <div class="flex justify-end">
                <button type="button" data-quick-act="purge_revoked_devices" class="text-[11px] text-outline hover:text-error font-semibold">Widerrufene aus Liste entfernen</button>
              </div>
            </div>
          </div>

          <!-- Owner Workbench Quick Tools: Economy Airdrop, Global Chat Broadcast, Keyword Purge, Admin Governance, JSON Import -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-2">
              <div class="text-xs font-extrabold text-primary">💰 Coin Airdrop / Reset (Alle Nutzer)</div>
              <div class="flex gap-2">
                <input id="owAirdropAmt" type="number" value="100" class="w-24 px-2.5 py-1.5 rounded-xl bg-black/50 border border-outline-variant/40 text-xs font-mono" />
                <button id="owAirdropBtn" type="button" class="flex-1 px-3 py-1.5 rounded-xl bg-primary/20 text-primary text-xs font-bold">+ Airdrop</button>
                <button id="owResetCoinsBtn" type="button" class="px-3 py-1.5 rounded-xl bg-white/5 text-outline hover:text-on-surface text-xs font-bold">Setzen</button>
              </div>
            </div>

            <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-2">
              <div class="text-xs font-extrabold text-primary">📢 Chat-System-Broadcast (Alle Threads)</div>
              <div class="flex gap-2">
                <input id="owChatBroadcastInp" type="text" placeholder="Wichtige Eigentümer-Meldung..." class="flex-1 px-2.5 py-1.5 rounded-xl bg-black/50 border border-outline-variant/40 text-xs" />
                <button id="owChatBroadcastBtn" type="button" class="px-3 py-1.5 rounded-xl btn-legend-gold text-xs font-extrabold">Senden</button>
              </div>
            </div>

            <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-2">
              <div class="text-xs font-extrabold text-error">🧹 Chat-Nachrichten nach Wort löschen</div>
              <div class="flex gap-2">
                <input id="owPurgeWordInp" type="text" placeholder="Suchwort..." class="flex-1 px-2.5 py-1.5 rounded-xl bg-black/50 border border-outline-variant/40 text-xs" />
                <button id="owPurgeWordBtn" type="button" class="px-3 py-1.5 rounded-xl bg-error/20 text-error text-xs font-bold">Löschen</button>
              </div>
            </div>

            <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-2">
              <div class="text-xs font-extrabold text-primary">📥 Konfig-Backup importieren (JSON)</div>
              <div class="flex gap-2">
                <input id="owImportFile" type="file" accept=".json,application/json" class="hidden" />
                <button id="owImportBtn" type="button" class="flex-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-primary/15 border border-outline-variant/40 text-xs font-bold">JSON laden &amp; anwenden</button>
                <button type="button" data-quick-act="export_owner_snapshot" class="px-3 py-1.5 rounded-xl bg-primary/20 text-primary text-xs font-bold">Export</button>
              </div>
            </div>
          </div>

          <!-- Search & 10 Category Filter Bar for all 115+ Owner Functions -->
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-primary/20">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-ow-grp="all" class="px-3 py-1.5 rounded-full text-xs font-bold ${activeGroup === 'all' ? 'nav-active-pill' : 'bg-surface-container-high border border-outline-variant/40 text-on-surface-variant'}">Alle Kategorien (${totalCaps}+)</button>
              ${OWNER_CONTROL_GROUPS.map((g) => `
                <button type="button" data-ow-grp="${g.id}" class="px-3 py-1.5 rounded-full text-xs font-semibold ${activeGroup === g.id ? 'nav-active-pill font-bold' : 'bg-surface-container-high border border-outline-variant/40 text-on-surface-variant'}">${esc(g.title.split('.')[0])}. ${esc(g.title.replace(/^\d+\.\s*/, '').split('&')[0].trim())}</button>
              `).join('')}
            </div>
            <input id="owSearchInput" type="search" value="${esc(searchQuery)}" placeholder="115+ Owner-Funktionen durchsuchen..." class="w-full lg:w-72 px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-primary/35 text-xs focus:outline-none focus:border-primary" />
          </div>

          <!-- Categorized Controls & Commands Grid -->
          <div class="flex flex-col gap-5">
            ${visibleGroups.map((g) => {
              const matchedControls = g.controls.filter((c) => !q || `${g.title} ${c.label} ${c.desc} ${c.key}`.toLowerCase().includes(q));
              const matchedActions = g.actions.filter((a) => !q || `${g.title} ${a.label} ${a.desc} ${a.id}`.toLowerCase().includes(q));
              if (!matchedControls.length && !matchedActions.length) return '';
              return `
                <div class="rounded-3xl p-5 bg-surface-container-low/90 border border-primary/20 flex flex-col gap-4">
                  <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-primary/15">
                    <div>
                      <h3 class="text-sm sm:text-base font-extrabold text-primary flex items-center gap-2">
                        <span class="material-symbols-outlined text-[20px]">${esc(g.icon)}</span> ${esc(g.title)}
                      </h3>
                      <p class="text-xs text-outline mt-0.5">${esc(g.desc)}</p>
                    </div>
                    <span class="text-[11px] font-mono text-outline">${matchedControls.length} Regler · ${matchedActions.length} Aktionen</span>
                  </div>
                  ${matchedControls.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${matchedControls.map((c) => renderControl(c, cfg)).join('')}</div>` : ''}
                  ${matchedActions.length ? `
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                      ${matchedActions.map((a) => `
                        <button type="button" data-quick-act="${esc(a.id)}" ${a.confirm ? `data-confirm="${esc(a.confirm)}"` : ''} class="p-3 rounded-2xl text-left flex flex-col gap-1 transition ${toneBtnCls(a.tone)}">
                          <span class="text-xs font-extrabold">${esc(a.label)}</span>
                          <span class="text-[10px] opacity-80 leading-snug">${esc(a.desc)}</span>
                        </button>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <!-- Admin Governance Roster + Live Logs (Blocked Lockdown Hits & Owner Audit) -->
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div class="rounded-3xl p-5 bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-3">
              <h3 class="text-sm font-extrabold text-primary">🛡️ Aktuelle Admins (${admins.length})</h3>
              <div class="flex flex-col gap-2 max-h-[200px] overflow-y-auto">
                ${admins.map((a) => `
                  <div class="p-2.5 rounded-xl bg-black/40 border border-outline-variant/25 flex items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <div class="font-bold truncate">${esc(a.display_name)} <span class="font-mono text-outline">@${esc(a.username)}</span></div>
                      <div class="text-[10px] font-mono text-outline">IP: ${esc(a.last_ip || '-')}</div>
                    </div>
                    ${a.isOwner
                      ? '<span class="px-2 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-mono font-bold">👑 EIGENTÜMER</span>'
                      : `<button type="button" data-demote-admin="${a.id}" class="px-2.5 py-1 rounded bg-error/15 hover:bg-error/30 text-error text-[10px] font-bold">Entmachten</button>`}
                  </div>
                `).join('')}
              </div>
              <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-outline-variant/20">
                <select id="owUserQuickSelect" class="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-xl bg-black/50 border border-outline-variant/35 text-[11px]">
                  <option value="">Nutzer wählen...</option>
                  ${(typeof getAllUsers === 'function' ? getAllUsers() : []).filter((u) => String(u.username || '').toLowerCase() !== 'nils').map((u) => `<option value="${u.id}">@${esc(u.username)} (${esc(u.role)})</option>`).join('')}
                </select>
                <button id="owPromoteUserBtn" type="button" class="px-2.5 py-1.5 rounded-xl bg-primary/20 text-primary text-[10px] font-bold">⬆️ Admin</button>
                <button id="owGiftThemesUserBtn" type="button" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">🎨 Alle Themes</button>
              </div>
              <div class="text-[10px] font-mono text-outline pt-1 border-t border-outline-variant/20">
                Uptime: ${tel.uptimeSec || 0}s · RAM: ${tel.memoryMb || 0} MB · RateLimits: ${tel.rateLimitEntries || 0} · SSE: ${(tel.chatSseClients || 0) + (tel.devSseClients || 0)}
              </div>
            </div>

            <div class="rounded-3xl p-5 bg-surface-container-lowest border border-error/25 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-extrabold text-error">🚫 Blockierte Verbindungen (${Number(state.lockdownHits || 0)})</h3>
                <button type="button" data-quick-act="clear_lockdown_log" class="text-[11px] text-outline hover:text-error">Leeren</button>
              </div>
              <div class="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto font-mono text-[10px]">
                ${lockLogs.length ? lockLogs.map((l) => `
                  <div class="p-2 rounded-lg bg-black/45 border border-error/20 flex items-center justify-between gap-2">
                    <span class="text-error truncate">${esc(l.ip)} · ${esc(l.method)} ${esc(l.path)}</span>
                    <button type="button" data-wl-allow-ip="${esc(l.ip)}" class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">+ Allow</button>
                  </div>
                `).join('') : '<span class="text-outline italic font-sans text-xs">Keine blockierten Zugriffe aufgezeichnet.</span>'}
              </div>
            </div>

            <div class="rounded-3xl p-5 bg-surface-container-lowest border border-outline-variant/30 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-extrabold text-primary">📒 Eigentümer Audit-Log</h3>
                <button type="button" data-quick-act="clear_owner_audit" class="text-[11px] text-outline hover:text-error">Leeren</button>
              </div>
              <div class="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto text-[11px]">
                ${audit.length ? audit.map((a) => `
                  <div class="p-2 rounded-lg bg-black/40 border border-outline-variant/20">
                    <div class="font-mono text-[10px] text-primary font-bold">${esc(a.action)} · <span class="text-outline">${esc(String(a.ts || '').slice(11, 19))}</span></div>
                    <div class="text-on-surface-variant truncate">${esc(a.details || '')}</div>
                  </div>
                `).join('') : '<span class="text-outline italic text-xs">Noch keine Owner-Einträge.</span>'}
              </div>
            </div>
          </div>
        </div>
      `;

      wireEvents(cfg);
    }

    function wireEvents(cfg) {
      const sInp = document.getElementById('owSearchInput');
      if (sInp) {
        sInp.oninput = (e) => {
          searchQuery = e.target.value;
          const pos = e.target.selectionStart || searchQuery.length;
          render();
          const nextInp = document.getElementById('owSearchInput');
          if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch {} }
        };
      }

      container.querySelectorAll('[data-ow-grp]').forEach((btn) => {
        btn.onclick = () => { activeGroup = btn.getAttribute('data-ow-grp'); render(); };
      });

      container.querySelectorAll('[data-owner-toggle]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-owner-toggle');
          patchConfig({ [k]: !Boolean(cfg[k]) });
        };
      });

      container.querySelectorAll('[data-owner-select]').forEach((sel) => {
        sel.onchange = () => {
          const k = sel.getAttribute('data-owner-select');
          const val = k === 'defaultKindlyUsk' ? Number(sel.value) : sel.value;
          patchConfig({ [k]: val });
        };
      });

      container.querySelectorAll('[data-owner-model]').forEach((btn) => {
        btn.onclick = () => {
          const m = btn.getAttribute('data-owner-model');
          const cur = new Set(Array.isArray(cfg.aiAllowedBotModels) ? cfg.aiAllowedBotModels : ['EB5']);
          if (cur.has(m)) {
            if (cur.size <= 1) return ui.showToast('Mindestens ein Bot-Modell muss aktiv bleiben.', 'error');
            cur.delete(m);
          } else {
            cur.add(m);
          }
          patchConfig({ aiAllowedBotModels: Array.from(cur) });
        };
      });

      container.querySelectorAll('[data-owner-save-key]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-owner-save-key');
          const inp = container.querySelector(`[data-owner-input="${CSS.escape(k)}"]`);
          if (!inp) return;
          const kind = inp.getAttribute('data-input-kind');
          let val = inp.value;
          if (kind === 'number') val = Number(val);
          else if (kind === 'list') val = val.split(/[\r\n,;]+/).map((s) => s.trim()).filter(Boolean);
          patchConfig({ [k]: val });
        };
      });

      container.querySelectorAll('[data-quick-act]').forEach((btn) => {
        btn.onclick = () => runAction(btn.getAttribute('data-quick-act'), {}, btn.getAttribute('data-confirm') || '');
      });

      const addIpBtn = document.getElementById('owAddIpBtn');
      if (addIpBtn) {
        addIpBtn.onclick = () => {
          const ip = document.getElementById('owAddIpInput')?.value.trim();
          if (ip) runAction('whitelist_add_ip', { ip });
        };
      }

      container.querySelectorAll('[data-rm-wl-ip]').forEach((btn) => {
        btn.onclick = () => runAction('whitelist_remove_ip', { ip: btn.getAttribute('data-rm-wl-ip') });
      });

      container.querySelectorAll('[data-wl-allow-ip]').forEach((btn) => {
        btn.onclick = () => runAction('whitelist_add_ip', { ip: btn.getAttribute('data-wl-allow-ip') });
      });

      container.querySelectorAll('[data-rename-dev]').forEach((btn) => {
        btn.onclick = () => {
          const deviceId = btn.getAttribute('data-rename-dev');
          const cur = btn.getAttribute('data-cur-label') || '';
          const label = prompt('Neuer Gerätename:', cur);
          if (label && label.trim()) runAction('rename_device', { deviceId, label: label.trim() });
        };
      });

      container.querySelectorAll('[data-revoke-dev]').forEach((btn) => {
        btn.onclick = () => runAction('revoke_device', { deviceId: btn.getAttribute('data-revoke-dev') });
      });

      container.querySelectorAll('[data-unrevoke-dev]').forEach((btn) => {
        btn.onclick = () => runAction('unrevoke_device', { deviceId: btn.getAttribute('data-unrevoke-dev') });
      });

      container.querySelectorAll('[data-demote-admin]').forEach((btn) => {
        btn.onclick = () => runAction('demote_user_admin', { userId: Number(btn.getAttribute('data-demote-admin')) }, 'Diesem Admin wirklich die Admin-Rechte entziehen?');
      });

      const promBtn = document.getElementById('owPromoteUserBtn');
      if (promBtn) {
        promBtn.onclick = () => {
          const uid = Number(document.getElementById('owUserQuickSelect')?.value || 0);
          if (uid) runAction('promote_user_admin', { userId: uid }, 'Diesen Nutzer zum Admin ernennen?');
        };
      }

      const giftBtn = document.getElementById('owGiftThemesUserBtn');
      if (giftBtn) {
        giftBtn.onclick = () => {
          const uid = Number(document.getElementById('owUserQuickSelect')?.value || 0);
          if (uid) runAction('unlock_all_themes_for_user', { userId: uid });
        };
      }

      const airBtn = document.getElementById('owAirdropBtn');
      if (airBtn) {
        airBtn.onclick = () => {
          const amount = Number(document.getElementById('owAirdropAmt')?.value || 50);
          runAction('airdrop_coins_all', { amount }, `${amount} Coins an alle Nutzer verteilen?`);
        };
      }

      const resetCoinsBtn = document.getElementById('owResetCoinsBtn');
      if (resetCoinsBtn) {
        resetCoinsBtn.onclick = () => {
          const amount = Number(document.getElementById('owAirdropAmt')?.value ?? 15);
          runAction('reset_coins_to_default', { amount }, `Coins ALLER Nutzer (außer @nils) auf ${amount} setzen?`);
        };
      }

      const bcBtn = document.getElementById('owChatBroadcastBtn');
      if (bcBtn) {
        bcBtn.onclick = () => {
          const msg = document.getElementById('owChatBroadcastInp')?.value.trim();
          if (msg) runAction('broadcast_global_chat_notice', { message: msg }, 'System-Nachricht wirklich in alle Nutzer-Chats senden?');
        };
      }

      const purgeBtn = document.getElementById('owPurgeWordBtn');
      if (purgeBtn) {
        purgeBtn.onclick = () => {
          const kw = document.getElementById('owPurgeWordInp')?.value.trim();
          if (kw) runAction('delete_chat_messages_keyword', { keyword: kw }, `Alle Nachrichten mit "${kw}" löschen?`);
        };
      }

      const impBtn = document.getElementById('owImportBtn');
      const impFile = document.getElementById('owImportFile');
      if (impBtn && impFile) {
        impBtn.onclick = () => impFile.click();
        impFile.onchange = async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            const cfgObj = parsed.config || parsed;
            await runAction('import_owner_config', { config: cfgObj }, 'Importierte Owner-Konfiguration jetzt übernehmen?');
          } catch (err) {
            ui.showToast('Ungültige JSON-Datei: ' + err.message, 'error');
          }
          impFile.value = '';
        };
      }
    }

    return { reload: loadState };
  }

  window.EhoserOwnerSuite = { mount, countTotalOwnerCapabilities };
})();
