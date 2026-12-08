(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'Privat', icon: 'lock', color: 'text-amber-300 bg-amber-500/15 border-amber-400/30' },
    { id: 'Passwort', icon: 'key', color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30' },
    { id: 'Notiz', icon: 'sticky_note_2', color: 'text-sky-300 bg-sky-500/15 border-sky-400/30' },
    { id: 'Wichtig', icon: 'verified_user', color: 'text-rose-300 bg-rose-500/15 border-rose-400/30' },
    { id: 'Code', icon: 'code', color: 'text-violet-300 bg-violet-500/15 border-violet-400/30' }
  ];

  function getCategoryMeta(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
  }

  function formatDateDe(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function mount(root) {
    if (!root || !window.EhoserUI) return () => {};
    const { apiFetch, showToast, escHtml, renderAvatarHtml, renderAuthGate } = window.EhoserUI;
    const user = window.__EHOSER_USER__;

    if (!user) {
      renderAuthGate(
        root,
        'ehoser Secrets – Anmeldung erforderlich',
        'Melde dich an, um deine Geheimnisse mit deinem eigenen Passcode zu schützen und mit vertrauten Nutzern zu teilen.'
      );
      return () => {};
    }

    const tokenStorageKey = `ehoser_secrets_tok_${user.id}`;
    const state = {
      loading: true,
      hasPasscode: false,
      unlocked: false,
      secretsCount: 0,
      trustedCount: 0,
      sharedCount: 0,
      activeTab: 'mine', // 'mine' | 'shared' | 'trusted'
      secrets: [],
      trustedUsers: [],
      sharedWithMe: [],
      revealedIds: new Set(),
      editingId: null,
      draftTitle: '',
      draftContent: '',
      selectedCategory: 'Privat',
      searchQuery: '',
      sharedSearchQuery: ''
    };

    let destroyed = false;

    function getSecretsToken() {
      try { return sessionStorage.getItem(tokenStorageKey) || ''; } catch { return ''; }
    }

    function setSecretsToken(tok) {
      try {
        if (tok) sessionStorage.setItem(tokenStorageKey, tok);
        else sessionStorage.removeItem(tokenStorageKey);
      } catch {}
    }

    async function secretsFetch(url, options = {}) {
      const tok = getSecretsToken();
      const headers = Object.assign({}, options.headers || {});
      if (tok) headers['X-Secrets-Token'] = tok;
      try {
        return await apiFetch(url, { ...options, headers });
      } catch (err) {
        if (err && err.status === 403 && err.data && (err.data.code === 'SECRETS_LOCKED' || err.data.code === 'PASSCODE_SETUP_REQUIRED')) {
          setSecretsToken('');
          state.unlocked = false;
          if (err.data.code === 'PASSCODE_SETUP_REQUIRED') state.hasPasscode = false;
          render();
        }
        throw err;
      }
    }

    async function loadAll() {
      state.loading = true;
      render();
      try {
        const status = await secretsFetch('/api/secrets/status');
        if (destroyed) return;
        state.hasPasscode = Boolean(status.hasPasscode);
        state.secretsCount = Number(status.secretsCount || 0);
        state.trustedCount = Number(status.trustedCount || 0);
        state.sharedCount = Number(status.sharedCount || 0);
        state.unlocked = Boolean(status.unlocked);

        if (state.hasPasscode && state.unlocked) {
          const vaultData = await secretsFetch('/api/secrets');
          if (destroyed) return;
          state.secrets = vaultData.secrets || [];
          state.trustedUsers = vaultData.trustedUsers || [];
          state.sharedWithMe = vaultData.sharedWithMe || [];
          state.secretsCount = state.secrets.length;
          state.trustedCount = state.trustedUsers.length;
          state.sharedCount = state.sharedWithMe.length;
        }
      } catch (err) {
        if (!destroyed) showToast(err.message || 'Fehler beim Laden von ehoser Secrets.', 'error');
      } finally {
        if (!destroyed) {
          state.loading = false;
          render();
        }
      }
    }

    function applyVaultPayload(data) {
      state.secrets = data.secrets || [];
      state.trustedUsers = data.trustedUsers || [];
      state.sharedWithMe = data.sharedWithMe || [];
      state.secretsCount = state.secrets.length;
      state.trustedCount = state.trustedUsers.length;
      state.sharedCount = state.sharedWithMe.length;
    }

    function lockVault() {
      setSecretsToken('');
      state.unlocked = false;
      state.secrets = [];
      state.trustedUsers = [];
      state.sharedWithMe = [];
      state.revealedIds.clear();
      state.editingId = null;
      state.draftTitle = '';
      state.draftContent = '';
      showToast('ehoser Secrets gesperrt.');
      loadAll();
    }

    function renderLoading() {
      root.innerHTML = `
        <div class="p-10 flex flex-col items-center justify-center gap-3 text-outline">
          <span class="material-symbols-outlined text-[36px] text-primary animate-pulse">shield_lock</span>
          <span class="text-xs font-mono uppercase tracking-widest">Tresor wird geprüft…</span>
        </div>
      `;
    }

    function renderPasscodeSetup() {
      root.innerHTML = `
        <div class="max-w-md mx-auto py-4">
          <div class="rounded-3xl bg-surface-container-lowest/90 border border-primary/30 p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col gap-5">
            <div class="flex flex-col items-center text-center gap-2.5">
              <div class="w-16 h-16 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_25px_rgba(245,158,11,0.22)]">
                <span class="material-symbols-outlined text-[34px]">shield_lock</span>
              </div>
              <span class="px-3 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-[10px] font-mono uppercase tracking-widest text-primary font-bold">Passcode erstellen</span>
              <h3 class="font-headline-sm text-2xl font-extrabold text-on-surface">ehoser Secrets einrichten</h3>
              <p class="text-xs text-on-surface-variant leading-relaxed">
                Erstelle zuerst deinen persönlichen <strong>Passcode</strong>. Nur mit diesem Passcode lassen sich deine Geheimnisse öffnen – danach kannst du gezielt vertraute Nutzer entsperren.
              </p>
            </div>

            ${state.sharedCount > 0 ? `
              <div class="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-xs text-emerald-300 flex items-center gap-2.5">
                <span class="material-symbols-outlined text-[19px] shrink-0">lock_open</span>
                <span><strong>${state.sharedCount}</strong> ${state.sharedCount === 1 ? 'Geheimnis wurde' : 'Geheimnisse wurden'} von vertrauten Nutzern für dich entsperrt! Erstelle deinen Passcode, um sie zu lesen.</span>
              </div>
            ` : ''}

            <form id="secSetupForm" class="flex flex-col gap-3.5">
              <div>
                <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Neuer Passcode (mind. 4 Zeichen)</label>
                <div class="relative">
                  <input id="secSetupPin" type="password" minlength="4" maxlength="64" required autocomplete="new-password" placeholder="Passcode eingeben..." class="w-full px-4 py-3 pr-11 rounded-xl bg-surface-container-high border border-primary/25 text-sm text-on-surface focus:outline-none focus:border-primary" />
                  <button type="button" id="secSetupToggleEye" class="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary">
                    <span class="material-symbols-outlined text-[19px]">visibility</span>
                  </button>
                </div>
              </div>
              <div>
                <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Passcode bestätigen</label>
                <input id="secSetupPinConfirm" type="password" minlength="4" maxlength="64" required autocomplete="new-password" placeholder="Passcode wiederholen..." class="w-full px-4 py-3 rounded-xl bg-surface-container-high border border-primary/25 text-sm text-on-surface focus:outline-none focus:border-primary" />
              </div>
              <div id="secSetupErr" class="hidden text-xs text-error font-medium"></div>
              <button type="submit" class="w-full py-3 rounded-xl btn-legend-gold text-sm font-extrabold flex items-center justify-center gap-2 mt-1">
                <span class="material-symbols-outlined text-[18px]">verified_user</span>
                <span>Passcode erstellen &amp; Tresor öffnen</span>
              </button>
            </form>
          </div>
        </div>
      `;

      const pinInp = root.querySelector('#secSetupPin');
      const pinConf = root.querySelector('#secSetupPinConfirm');
      const errEl = root.querySelector('#secSetupErr');
      root.querySelector('#secSetupToggleEye').onclick = () => {
        const nextType = pinInp.type === 'password' ? 'text' : 'password';
        pinInp.type = nextType;
        pinConf.type = nextType;
      };

      root.querySelector('#secSetupForm').onsubmit = async (e) => {
        e.preventDefault();
        errEl.classList.add('hidden');
        const p1 = pinInp.value;
        const p2 = pinConf.value;
        if (p1.length < 4) {
          errEl.textContent = 'Bitte wähle einen Passcode mit mindestens 4 Zeichen.';
          errEl.classList.remove('hidden');
          return;
        }
        if (p1 !== p2) {
          errEl.textContent = 'Die beiden Passcodes stimmen nicht überein.';
          errEl.classList.remove('hidden');
          return;
        }
        try {
          const res = await apiFetch('/api/secrets/passcode/setup', {
            method: 'POST',
            body: { passcode: p1 }
          });
          setSecretsToken(res.unlockToken);
          state.hasPasscode = true;
          state.unlocked = true;
          showToast('Passcode erstellt – dein Geheimnis-Tresor ist jetzt offen!');
          await loadAll();
        } catch (err) {
          errEl.textContent = err.message || 'Fehler beim Erstellen des Passcodes.';
          errEl.classList.remove('hidden');
        }
      };
    }

    function renderLockScreen() {
      root.innerHTML = `
        <div class="max-w-md mx-auto py-4">
          <div class="rounded-3xl bg-surface-container-lowest/90 border border-primary/30 p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col gap-5">
            <div class="flex flex-col items-center text-center gap-2.5">
              <div class="w-16 h-16 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_25px_rgba(245,158,11,0.25)]">
                <span class="material-symbols-outlined text-[34px]">lock</span>
              </div>
              <span class="px-3 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-[10px] font-mono uppercase tracking-widest text-primary font-bold">Passcode geschützt</span>
              <h3 class="font-headline-sm text-2xl font-extrabold text-on-surface">ehoser Secrets entsperren</h3>
              <p class="text-xs text-on-surface-variant">
                Gib deinen Passcode ein, um deine verschlüsselten Geheimnisse zu lesen und Nutzer zu entsperren.
              </p>
              <div class="flex flex-wrap items-center justify-center gap-2 mt-1 text-[11px] font-mono text-outline">
                <span class="px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/25">${state.secretsCount} Eigene</span>
                <span class="px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/25">${state.trustedCount} Vertraute Nutzer</span>
              </div>
            </div>

            ${state.sharedCount > 0 ? `
              <div class="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-xs text-emerald-300 flex items-center gap-2.5">
                <span class="material-symbols-outlined text-[19px] shrink-0">lock_open</span>
                <span><strong>${state.sharedCount}</strong> ${state.sharedCount === 1 ? 'Geheimnis wurde' : 'Geheimnisse wurden'} von vertrauten Nutzern für dich entsperrt.</span>
              </div>
            ` : ''}

            <form id="secUnlockForm" class="flex flex-col gap-3.5">
              <div class="relative">
                <input id="secUnlockPin" type="password" required autocomplete="current-password" autofocus placeholder="Deinen Passcode eingeben..." class="w-full px-4 py-3.5 pr-11 rounded-xl bg-surface-container-high border border-primary/30 text-sm text-on-surface focus:outline-none focus:border-primary" />
                <button type="button" id="secUnlockEye" class="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary">
                  <span class="material-symbols-outlined text-[19px]">visibility</span>
                </button>
              </div>
              <div id="secUnlockErr" class="hidden text-xs text-error font-medium"></div>
              <button type="submit" class="w-full py-3 rounded-xl btn-legend-gold text-sm font-extrabold flex items-center justify-center gap-2">
                <span class="material-symbols-outlined text-[18px]">lock_open</span>
                <span>Tresor entsperren</span>
              </button>
            </form>

            <button type="button" id="secForgotResetBtn" class="text-[11px] text-outline hover:text-error transition text-center underline">
              Passcode vergessen? Tresor zurücksetzen
            </button>
          </div>
        </div>
      `;

      const pinInp = root.querySelector('#secUnlockPin');
      const errEl = root.querySelector('#secUnlockErr');
      root.querySelector('#secUnlockEye').onclick = () => {
        pinInp.type = pinInp.type === 'password' ? 'text' : 'password';
      };

      root.querySelector('#secUnlockForm').onsubmit = async (e) => {
        e.preventDefault();
        errEl.classList.add('hidden');
        const passcode = pinInp.value;
        if (!passcode) return;
        try {
          const res = await apiFetch('/api/secrets/unlock', {
            method: 'POST',
            body: { passcode }
          });
          setSecretsToken(res.unlockToken);
          state.unlocked = true;
          showToast('Tresor entsperrt!');
          await loadAll();
        } catch (err) {
          errEl.textContent = err.message || 'Passcode ist falsch.';
          errEl.classList.remove('hidden');
          pinInp.select();
        }
      };

      root.querySelector('#secForgotResetBtn').onclick = () => openResetVaultModal();
    }

    function openResetVaultModal() {
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
      modal.innerHTML = `
        <div class="w-full max-w-md rounded-3xl legend-halo-border legend-card p-6 flex flex-col gap-4 shadow-2xl">
          <div class="flex items-center justify-between">
            <h3 class="font-headline-sm text-lg font-bold text-error flex items-center gap-2">
              <span class="material-symbols-outlined">warning</span> Tresor zurücksetzen
            </h3>
            <button type="button" id="closeResetModal" class="text-outline hover:text-on-surface"><span class="material-symbols-outlined">close</span></button>
          </div>
          <p class="text-xs text-on-surface-variant leading-relaxed">
            Wenn du deinen Passcode vergessen hast, kann der Tresor mit deinem <strong>Account-Passwort</strong> zurückgesetzt werden. <strong class="text-error">Alle bisher gespeicherten eigenen Geheimnisse und Freigaben werden dabei gelöscht.</strong>
          </p>
          <input id="resetAccPw" type="password" placeholder="Dein ehoser+ Account-Passwort..." class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-error" />
          <div id="resetErr" class="hidden text-xs text-error"></div>
          <div class="flex gap-2 justify-end">
            <button type="button" id="cancelResetBtn" class="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold">Abbrechen</button>
            <button type="button" id="confirmResetBtn" class="px-4 py-2 rounded-xl bg-error text-on-error text-xs font-bold">Endgültig zurücksetzen</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#closeResetModal').onclick = close;
      modal.querySelector('#cancelResetBtn').onclick = close;
      modal.onclick = (e) => { if (e.target === modal) close(); };
      modal.querySelector('#confirmResetBtn').onclick = async () => {
        const pw = modal.querySelector('#resetAccPw').value;
        const errBox = modal.querySelector('#resetErr');
        errBox.classList.add('hidden');
        try {
          await apiFetch('/api/secrets/reset', { method: 'POST', body: { accountPassword: pw } });
          setSecretsToken('');
          state.hasPasscode = false;
          state.unlocked = false;
          close();
          showToast('Tresor zurückgesetzt. Du kannst jetzt einen neuen Passcode erstellen.');
          loadAll();
        } catch (err) {
          errBox.textContent = err.message || 'Zurücksetzen fehlgeschlagen.';
          errBox.classList.remove('hidden');
        }
      };
    }

    function openChangePasscodeModal() {
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
      modal.innerHTML = `
        <div class="w-full max-w-md rounded-3xl legend-halo-border legend-card p-6 flex flex-col gap-4 shadow-2xl">
          <div class="flex items-center justify-between">
            <h3 class="font-headline-sm text-lg font-bold text-primary flex items-center gap-2">
              <span class="material-symbols-outlined">key</span> Passcode ändern
            </h3>
            <button type="button" id="closeChgPin" class="text-outline hover:text-on-surface"><span class="material-symbols-outlined">close</span></button>
          </div>
          <form id="chgPinForm" class="flex flex-col gap-3">
            <div>
              <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Aktueller Passcode</label>
              <input id="chgCurPin" type="password" required class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Neuer Passcode (4–64 Zeichen)</label>
              <input id="chgNewPin" type="password" minlength="4" maxlength="64" required class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Neuen Passcode bestätigen</label>
              <input id="chgNewPin2" type="password" minlength="4" maxlength="64" required class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
            </div>
            <div id="chgPinErr" class="hidden text-xs text-error"></div>
            <div class="flex gap-2 justify-end pt-1">
              <button type="button" id="cancelChgPin" class="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold">Abbrechen</button>
              <button type="submit" class="px-4 py-2 rounded-xl btn-legend-gold text-xs font-extrabold">Passcode speichern</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#closeChgPin').onclick = close;
      modal.querySelector('#cancelChgPin').onclick = close;
      modal.onclick = (e) => { if (e.target === modal) close(); };
      modal.querySelector('#chgPinForm').onsubmit = async (e) => {
        e.preventDefault();
        const errBox = modal.querySelector('#chgPinErr');
        errBox.classList.add('hidden');
        const cur = modal.querySelector('#chgCurPin').value;
        const n1 = modal.querySelector('#chgNewPin').value;
        const n2 = modal.querySelector('#chgNewPin2').value;
        if (n1 !== n2) {
          errBox.textContent = 'Die neuen Passcodes stimmen nicht überein.';
          errBox.classList.remove('hidden');
          return;
        }
        try {
          const res = await secretsFetch('/api/secrets/passcode', {
            method: 'PUT',
            body: { currentPasscode: cur, newPasscode: n1 }
          });
          if (res.unlockToken) setSecretsToken(res.unlockToken);
          close();
          showToast('Passcode erfolgreich geändert!');
        } catch (err) {
          errBox.textContent = err.message || 'Änderung fehlgeschlagen.';
          errBox.classList.remove('hidden');
        }
      };
    }

    async function openTrustUserModal(preselectSecretId = null, preselectUser = null) {
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';

      let selectedUser = preselectUser || null;
      let scope = preselectSecretId ? 'selected' : 'all';
      const checkedSecretIds = new Set(preselectSecretId ? [String(preselectSecretId)] : []);

      if (selectedUser) {
        const existingTrust = state.trustedUsers.find((t) => Number(t.userId) === Number(selectedUser.userId || selectedUser.id));
        if (existingTrust) {
          if (!preselectSecretId) scope = existingTrust.scope;
          for (const sid of (existingTrust.secretIds || [])) checkedSecretIds.add(String(sid));
        }
      }

      modal.innerHTML = `
        <div class="w-full max-w-xl rounded-3xl legend-halo-border legend-card p-5 sm:p-6 flex flex-col gap-4 shadow-[0_28px_80px_rgba(0,0,0,0.92)] max-h-[90vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-3 pb-3 border-b border-primary/20">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center text-primary shrink-0">
                <span class="material-symbols-outlined text-[22px]">lock_open</span>
              </div>
              <div>
                <h3 class="font-headline-sm text-lg font-extrabold text-on-surface">Nutzer entsperren</h3>
                <p class="text-xs text-outline">Wähle einen Nutzer aus, dem du vertraust. Dieser kann deine freigegebenen Geheimnisse lesen.</p>
              </div>
            </div>
            <button type="button" id="closeTrustModal" class="text-outline hover:text-on-surface p-1">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <div id="trustStepPickUser" class="flex flex-col gap-2.5">
            <label class="font-label-xs text-[10px] uppercase text-primary font-bold">1. Vertrauten Nutzer auswählen</label>
            <div class="relative">
              <span class="material-symbols-outlined text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2">search</span>
              <input id="trustUserSearch" type="text" placeholder="Nutzername oder Anzeigename suchen..." class="w-full pl-9 pr-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm focus:outline-none focus:border-primary" />
            </div>
            <div id="trustUserList" class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-1">
              <div class="col-span-full text-xs text-outline p-3">Lade Nutzerverzeichnis…</div>
            </div>
          </div>

          <div id="trustStepScope" class="flex flex-col gap-3 pt-2 border-t border-primary/15">
            <label class="font-label-xs text-[10px] uppercase text-primary font-bold">2. Welche Geheimnisse darf dieser Nutzer lesen?</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button type="button" data-scope="all" class="trust-scope-btn p-3 rounded-xl border text-left transition">
                <div class="text-xs font-bold text-on-surface flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[16px] text-primary">all_inclusive</span>
                  <span>Alle Geheimnisse</span>
                </div>
                <div class="text-[11px] text-outline mt-0.5">Alle aktuellen &amp; neuen Geheimnisse lesen</div>
              </button>
              <button type="button" data-scope="selected" class="trust-scope-btn p-3 rounded-xl border text-left transition">
                <div class="text-xs font-bold text-on-surface flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[16px] text-primary">checklist</span>
                  <span>Nur ausgewählte</span>
                </div>
                <div class="text-[11px] text-outline mt-0.5">Einzelne Geheimnisse gezielt freigeben</div>
              </button>
            </div>

            <div id="trustSecretsChecklistWrap" class="hidden flex-col gap-1.5 max-h-[160px] overflow-y-auto p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30"></div>
          </div>

          <div id="trustSelectedSummary" class="px-3.5 py-2.5 rounded-xl bg-primary/10 border border-primary/25 text-xs text-on-surface-variant flex items-center justify-between gap-2">
            <span>Kein Nutzer ausgewählt</span>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button type="button" id="cancelTrustModal" class="px-4 py-2.5 rounded-xl bg-surface-container-high text-xs font-semibold">Abbrechen</button>
            <button type="button" id="confirmTrustBtn" class="px-5 py-2.5 rounded-xl btn-legend-gold text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-40" disabled>
              <span class="material-symbols-outlined text-[17px]">verified_user</span>
              <span>Vertrauen &amp; Nutzer entsperren</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const close = () => modal.remove();
      modal.querySelector('#closeTrustModal').onclick = close;
      modal.querySelector('#cancelTrustModal').onclick = close;
      modal.onclick = (e) => { if (e.target === modal) close(); };

      const listEl = modal.querySelector('#trustUserList');
      const searchInp = modal.querySelector('#trustUserSearch');
      const checklistWrap = modal.querySelector('#trustSecretsChecklistWrap');
      const summaryEl = modal.querySelector('#trustSelectedSummary');
      const confirmBtn = modal.querySelector('#confirmTrustBtn');
      let loadedUsers = [];

      function updateSummaryAndBtn() {
        const uid = selectedUser ? Number(selectedUser.userId || selectedUser.id) : 0;
        const canSubmit = Boolean(uid && (scope === 'all' || checkedSecretIds.size > 0));
        confirmBtn.disabled = !canSubmit;

        if (!selectedUser) {
          summaryEl.innerHTML = '<span class="text-outline">Bitte wähle oben einen Nutzer aus, dem du vertraust.</span>';
          return;
        }
        const scopeLabel = scope === 'all'
          ? 'alle deine Geheimnisse'
          : `${checkedSecretIds.size} ausgewählte(s) Geheimnis(se)`;
        summaryEl.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            ${renderAvatarHtml(selectedUser.display_name, selectedUser.avatar_url, 'w-7 h-7 text-[11px]')}
            <span class="truncate"><strong class="text-primary">@${escHtml(selectedUser.username)}</strong> (${escHtml(selectedUser.display_name)}) kann nach dem Entsperren <strong>${escHtml(scopeLabel)}</strong> lesen.</span>
          </div>
        `;
      }

      function renderScopeControls() {
        modal.querySelectorAll('.trust-scope-btn').forEach((btn) => {
          const active = btn.dataset.scope === scope;
          btn.className = active
            ? 'trust-scope-btn p-3 rounded-xl border border-primary bg-primary/15 text-left transition'
            : 'trust-scope-btn p-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest hover:border-primary/40 text-left transition';
        });

        if (scope === 'selected') {
          checklistWrap.classList.remove('hidden');
          checklistWrap.classList.add('flex');
          if (!state.secrets.length) {
            checklistWrap.innerHTML = '<div class="text-xs text-outline p-2">Du hast noch keine Geheimnisse gespeichert. Erstelle zuerst ein Geheimnis oder wähle "Alle Geheimnisse".</div>';
          } else {
            checklistWrap.innerHTML = state.secrets.map((s) => {
              const checked = checkedSecretIds.has(String(s.id));
              return `
                <label class="flex items-center gap-2.5 p-2 rounded-lg hover:bg-primary/10 cursor-pointer text-xs">
                  <input type="checkbox" data-check-sec="${escHtml(s.id)}" ${checked ? 'checked' : ''} class="accent-amber-400 w-4 h-4 rounded" />
                  <span class="font-semibold text-on-surface truncate flex-1">${escHtml(s.title)}</span>
                  <span class="px-2 py-0.5 rounded-full bg-surface-container-high text-[10px] font-mono text-outline">${escHtml(s.category)}</span>
                </label>
              `;
            }).join('');
            checklistWrap.querySelectorAll('[data-check-sec]').forEach((cb) => {
              cb.onchange = () => {
                if (cb.checked) checkedSecretIds.add(cb.dataset.checkSec);
                else checkedSecretIds.delete(cb.dataset.checkSec);
                updateSummaryAndBtn();
              };
            });
          }
        } else {
          checklistWrap.classList.add('hidden');
          checklistWrap.classList.remove('flex');
        }
        updateSummaryAndBtn();
      }

      function renderUsers() {
        if (!loadedUsers.length) {
          listEl.innerHTML = '<div class="col-span-full text-xs text-outline p-3 text-center">Keine passenden Nutzer gefunden.</div>';
          return;
        }
        const trustedMap = new Map(state.trustedUsers.map((t) => [Number(t.userId), t]));
        const selectedId = selectedUser ? Number(selectedUser.userId || selectedUser.id) : 0;
        listEl.innerHTML = loadedUsers.map((u) => {
          const isSelected = Number(u.id) === selectedId;
          const existing = trustedMap.get(Number(u.id));
          return `
            <button type="button" data-pick-user="${u.id}" class="flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition ${isSelected ? 'border-primary bg-primary/15 shadow-[0_0_16px_rgba(245,158,11,0.2)]' : 'border-outline-variant/25 bg-surface-container-lowest hover:border-primary/45'}">
              ${renderAvatarHtml(u.display_name, u.avatar_url, 'w-9 h-9 text-xs')}
              <div class="min-w-0 flex-1">
                <div class="text-xs font-bold text-on-surface truncate">${escHtml(u.display_name)}</div>
                <div class="text-[11px] font-mono text-outline truncate">@${escHtml(u.username)}</div>
              </div>
              ${existing ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-mono text-emerald-300 shrink-0">Entsperrt</span>' : ''}
            </button>
          `;
        }).join('');

        listEl.querySelectorAll('[data-pick-user]').forEach((btn) => {
          btn.onclick = () => {
            const pick = loadedUsers.find((x) => Number(x.id) === Number(btn.dataset.pickUser));
            if (!pick) return;
            selectedUser = pick;
            const existing = trustedMap.get(Number(pick.id));
            if (existing && !preselectSecretId) {
              scope = existing.scope;
              checkedSecretIds.clear();
              for (const sid of (existing.secretIds || [])) checkedSecretIds.add(String(sid));
            }
            renderUsers();
            renderScopeControls();
          };
        });
      }

      async function fetchUsers(q = '') {
        try {
          const url = q ? `/api/users/search?q=${encodeURIComponent(q)}` : '/api/users/directory';
          const res = await apiFetch(url);
          loadedUsers = res.users || [];
          if (selectedUser && !loadedUsers.some((u) => Number(u.id) === Number(selectedUser.userId || selectedUser.id))) {
            loadedUsers.unshift({
              id: Number(selectedUser.userId || selectedUser.id),
              username: selectedUser.username,
              display_name: selectedUser.display_name,
              avatar_url: selectedUser.avatar_url || ''
            });
          }
          renderUsers();
        } catch (err) {
          listEl.innerHTML = `<div class="col-span-full text-xs text-error p-3">${escHtml(err.message)}</div>`;
        }
      }

      let searchTimer = null;
      searchInp.oninput = () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => fetchUsers(searchInp.value.trim()), 220);
      };

      modal.querySelectorAll('.trust-scope-btn').forEach((btn) => {
        btn.onclick = () => {
          scope = btn.dataset.scope;
          renderScopeControls();
        };
      });

      confirmBtn.onclick = async () => {
        if (!selectedUser) return;
        const targetUserId = Number(selectedUser.userId || selectedUser.id);
        confirmBtn.disabled = true;
        try {
          const data = await secretsFetch('/api/secrets/trust', {
            method: 'POST',
            body: {
              targetUserId,
              scope,
              secretIds: scope === 'selected' ? Array.from(checkedSecretIds) : []
            }
          });
          applyVaultPayload(data);
          close();
          showToast(`@${selectedUser.username} wurde entsperrt und kann deine Geheimnisse lesen!`);
          render();
        } catch (err) {
          confirmBtn.disabled = false;
          showToast(err.message || 'Freigabe fehlgeschlagen.', 'error');
        }
      };

      renderScopeControls();
      fetchUsers();
    }

    function renderVault() {
      const catPillsHtml = CATEGORIES.map((c) => {
        const active = state.selectedCategory === c.id;
        return `
          <button type="button" data-sec-cat="${escHtml(c.id)}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition ${active ? 'border-primary bg-primary/20 text-primary' : 'border-outline-variant/30 bg-surface-container-lowest text-on-surface-variant hover:text-primary'}">
            <span class="material-symbols-outlined text-[14px]">${c.icon}</span>
            <span>${escHtml(c.id)}</span>
          </button>
        `;
      }).join('');

      const editingSecret = state.editingId ? state.secrets.find((s) => s.id === state.editingId) : null;

      root.innerHTML = `
        <div class="flex flex-col gap-5">
          <!-- Vault Top Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface-container-lowest/85 border border-primary/25">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono text-[11px] font-bold flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Tresor entsperrt
              </span>
              <div class="flex items-center gap-1 bg-surface-container-high/80 p-1 rounded-xl border border-primary/15">
                <button type="button" data-sec-tab="mine" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${state.activeTab === 'mine' ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant hover:text-on-surface'}">
                  Meine Geheimnisse (${state.secrets.length})
                </button>
                <button type="button" data-sec-tab="shared" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${state.activeTab === 'shared' ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant hover:text-on-surface'}">
                  <span>Für mich entsperrt</span>
                  <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono ${state.sharedWithMe.length ? 'bg-emerald-500/25 text-emerald-300' : 'bg-black/30 text-outline'}">${state.sharedWithMe.length}</span>
                </button>
                <button type="button" data-sec-tab="trusted" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${state.activeTab === 'trusted' ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant hover:text-on-surface'}">
                  Vertraute Nutzer (${state.trustedUsers.length})
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="secOpenTrustModalBtn" class="px-4 py-2 rounded-xl btn-legend-gold text-xs font-extrabold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[17px]">person_add</span>
                <span>Nutzer entsperren</span>
              </button>
              <button type="button" id="secChangePinBtn" class="px-3 py-2 rounded-xl bg-surface-container-high hover:bg-primary/15 border border-primary/20 text-xs font-semibold text-on-surface-variant hover:text-primary flex items-center gap-1.5 transition">
                <span class="material-symbols-outlined text-[16px]">key</span>
                <span>Passcode</span>
              </button>
              <button type="button" id="secLockNowBtn" class="px-3 py-2 rounded-xl bg-surface-container-high hover:bg-error/20 border border-outline-variant/30 hover:border-error/40 text-xs font-semibold text-on-surface-variant hover:text-error flex items-center gap-1.5 transition">
                <span class="material-symbols-outlined text-[16px]">lock</span>
                <span>Sperren</span>
              </button>
            </div>
          </div>

          <div id="secTabBody"></div>
        </div>
      `;

      root.querySelectorAll('[data-sec-tab]').forEach((btn) => {
        btn.onclick = () => {
          state.activeTab = btn.dataset.secTab;
          renderVault();
        };
      });
      root.querySelector('#secOpenTrustModalBtn').onclick = () => openTrustUserModal(null, null);
      root.querySelector('#secChangePinBtn').onclick = () => openChangePasscodeModal();
      root.querySelector('#secLockNowBtn').onclick = () => lockVault();

      const body = root.querySelector('#secTabBody');

      if (state.activeTab === 'mine') {
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = state.secrets.filter((s) =>
          !q || s.title.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || (state.revealedIds.has(s.id) && s.content.toLowerCase().includes(q))
        );

        body.innerHTML = `
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Create / Edit Secret Form -->
            <form id="secSecretForm" class="lg:col-span-5 rounded-2xl bg-surface-container-lowest/90 border border-primary/25 p-5 flex flex-col gap-3.5">
              <div class="flex items-center justify-between">
                <h4 class="font-headline-sm text-base font-bold text-primary flex items-center gap-2">
                  <span class="material-symbols-outlined text-[19px]">${editingSecret ? 'edit_note' : 'add_moderator'}</span>
                  <span>${editingSecret ? 'Geheimnis bearbeiten' : 'Neues Geheimnis eingeben'}</span>
                </h4>
                <span class="text-[10px] font-mono text-outline">AES-256-GCM</span>
              </div>
              <div>
                <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Titel / Bezeichnung</label>
                <input id="secTitleInput" type="text" maxlength="120" value="${escHtml(state.draftTitle)}" placeholder="z.B. Geheimer Code, Tagebuch, WLAN..." class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label class="font-label-xs text-[10px] uppercase text-outline block mb-1.5">Kategorie</label>
                <div class="flex flex-wrap gap-1.5">${catPillsHtml}</div>
              </div>
              <div>
                <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Geheimnis</label>
                <textarea id="secContentInput" rows="5" maxlength="10000" required placeholder="Schreibe hier dein Geheimnis rein...">${escHtml(state.draftContent)}</textarea>
              </div>
              <div class="flex gap-2">
                <button type="submit" class="flex-1 py-2.5 rounded-xl btn-legend-gold text-xs font-extrabold flex items-center justify-center gap-1.5">
                  <span class="material-symbols-outlined text-[17px]">save</span>
                  <span>${editingSecret ? 'Änderung speichern' : 'Geheimnis speichern'}</span>
                </button>
                ${editingSecret ? '<button type="button" id="secCancelEditBtn" class="px-4 py-2.5 rounded-xl bg-surface-container-high text-xs font-semibold">Abbrechen</button>' : ''}
              </div>
            </form>

            <!-- Secrets List -->
            <div class="lg:col-span-7 flex flex-col gap-3">
              <div class="relative">
                <span class="material-symbols-outlined text-[18px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2">search</span>
                <input id="secSearchInput" type="text" value="${escHtml(state.searchQuery)}" placeholder="Geheimnisse nach Titel oder Kategorie durchsuchen..." class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/35 text-xs focus:outline-none focus:border-primary" />
              </div>
              <div id="secListContainer" class="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-1">
                ${filtered.length ? filtered.map((s) => {
                  const isRevealed = state.revealedIds.has(s.id);
                  const cat = getCategoryMeta(s.category);
                  const sharedBadges = (s.sharedWith || []).map((u) => `
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-mono text-emerald-300">
                      <span class="material-symbols-outlined text-[12px]">lock_open</span>
                      @${escHtml(u.username)}
                    </span>
                  `).join('');
                  return `
                    <div class="p-4 rounded-2xl bg-surface-container-lowest/90 border border-primary/20 hover:border-primary/40 transition flex flex-col gap-3">
                      <div class="flex flex-wrap items-start justify-between gap-2">
                        <div class="min-w-0">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold inline-flex items-center gap-1 ${cat.color}">
                              <span class="material-symbols-outlined text-[12px]">${cat.icon}</span>
                              ${escHtml(s.category)}
                            </span>
                            <h5 class="font-bold text-sm text-on-surface">${escHtml(s.title)}</h5>
                          </div>
                          <div class="text-[10px] font-mono text-outline mt-1">${escHtml(formatDateDe(s.updatedAt || s.createdAt))}</div>
                        </div>
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <button type="button" data-sec-reveal="${escHtml(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary/20 text-xs text-primary font-semibold flex items-center gap-1 transition">
                            <span class="material-symbols-outlined text-[15px]">${isRevealed ? 'visibility_off' : 'visibility'}</span>
                            <span>${isRevealed ? 'Verbergen' : 'Lesen'}</span>
                          </button>
                          <button type="button" data-sec-copy="${escHtml(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs text-on-surface-variant flex items-center gap-1 transition" title="Kopieren">
                            <span class="material-symbols-outlined text-[15px]">content_copy</span>
                          </button>
                          <button type="button" data-sec-trust="${escHtml(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/30 text-xs text-primary font-bold flex items-center gap-1 transition">
                            <span class="material-symbols-outlined text-[14px]">person_add</span>
                            <span>Nutzer entsperren</span>
                          </button>
                          <button type="button" data-sec-edit="${escHtml(s.id)}" class="p-1.5 rounded-lg bg-surface-container-high text-outline hover:text-primary transition" title="Bearbeiten">
                            <span class="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button type="button" data-sec-del="${escHtml(s.id)}" class="p-1.5 rounded-lg bg-surface-container-high text-outline hover:text-error transition" title="Löschen">
                            <span class="material-symbols-outlined text-[15px]">delete</span>
                          </button>
                        </div>
                      </div>

                      <div class="p-3 rounded-xl bg-black/40 border border-outline-variant/25 font-mono text-xs ${isRevealed ? 'text-secondary whitespace-pre-wrap break-words select-all' : 'text-outline tracking-widest select-none'}">
                        ${isRevealed ? escHtml(s.content) : '••••••••••••••••••••••••'}
                      </div>

                      ${sharedBadges ? `<div class="flex flex-wrap items-center gap-1.5 pt-0.5"><span class="text-[10px] text-outline">Freigegeben für:</span>${sharedBadges}</div>` : ''}
                    </div>
                  `;
                }).join('') : `
                  <div class="p-8 rounded-2xl bg-surface-container-lowest/70 border border-outline-variant/25 text-center text-xs text-outline">
                    ${state.secrets.length ? 'Keine Geheimnisse passen zu deiner Suche.' : 'Noch keine Geheimnisse gespeichert. Gib links dein erstes Geheimnis ein!'}
                  </div>
                `}
              </div>
            </div>
          </div>
        `;

        body.querySelector('#secTitleInput').oninput = (e) => { state.draftTitle = e.target.value; };
        body.querySelector('#secContentInput').oninput = (e) => { state.draftContent = e.target.value; };

        body.querySelectorAll('[data-sec-cat]').forEach((btn) => {
          btn.onclick = () => {
            state.selectedCategory = btn.dataset.secCat;
            renderVault();
          };
        });

        const cancelEditBtn = body.querySelector('#secCancelEditBtn');
        if (cancelEditBtn) {
          cancelEditBtn.onclick = () => {
            state.editingId = null;
            state.draftTitle = '';
            state.draftContent = '';
            state.selectedCategory = 'Privat';
            renderVault();
          };
        }

        body.querySelector('#secSecretForm').onsubmit = async (e) => {
          e.preventDefault();
          const title = body.querySelector('#secTitleInput').value.trim() || 'Geheimnis';
          const content = body.querySelector('#secContentInput').value.trim();
          if (!content) return showToast('Bitte gib ein Geheimnis ein.', 'error');
          try {
            let res;
            if (state.editingId) {
              res = await secretsFetch(`/api/secrets/${encodeURIComponent(state.editingId)}`, {
                method: 'PUT',
                body: { title, content, category: state.selectedCategory }
              });
              state.editingId = null;
              showToast('Geheimnis aktualisiert!');
            } else {
              res = await secretsFetch('/api/secrets', {
                method: 'POST',
                body: { title, content, category: state.selectedCategory }
              });
              showToast('Geheimnis verschlüsselt gespeichert!');
            }
            applyVaultPayload(res);
            state.draftTitle = '';
            state.draftContent = '';
            state.selectedCategory = 'Privat';
            renderVault();
          } catch (err) {
            showToast(err.message || 'Fehler beim Speichern.', 'error');
          }
        };

        const searchInp = body.querySelector('#secSearchInput');
        searchInp.oninput = () => {
          state.searchQuery = searchInp.value;
          const cursorPos = searchInp.selectionStart;
          renderVault();
          const nextInp = root.querySelector('#secSearchInput');
          if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(cursorPos, cursorPos); } catch {}
          }
        };

        body.querySelectorAll('[data-sec-reveal]').forEach((btn) => {
          btn.onclick = () => {
            const id = btn.dataset.secReveal;
            if (state.revealedIds.has(id)) state.revealedIds.delete(id);
            else state.revealedIds.add(id);
            renderVault();
          };
        });

        body.querySelectorAll('[data-sec-copy]').forEach((btn) => {
          btn.onclick = async () => {
            const sec = state.secrets.find((x) => x.id === btn.dataset.secCopy);
            if (!sec) return;
            try {
              await navigator.clipboard.writeText(sec.content);
              showToast('Geheimnis kopiert!');
            } catch {
              showToast('Kopieren nicht möglich.', 'error');
            }
          };
        });

        body.querySelectorAll('[data-sec-trust]').forEach((btn) => {
          btn.onclick = () => openTrustUserModal(btn.dataset.secTrust, null);
        });

        body.querySelectorAll('[data-sec-edit]').forEach((btn) => {
          btn.onclick = () => {
            const sec = state.secrets.find((x) => x.id === btn.dataset.secEdit);
            if (!sec) return;
            state.editingId = sec.id;
            state.draftTitle = sec.title || '';
            state.draftContent = sec.content || '';
            state.selectedCategory = sec.category || 'Privat';
            renderVault();
          };
        });

        body.querySelectorAll('[data-sec-del]').forEach((btn) => {
          btn.onclick = async () => {
            const sec = state.secrets.find((x) => x.id === btn.dataset.secDel);
            if (!sec) return;
            if (!window.confirm(`Geheimnis "${sec.title}" wirklich endgültig löschen?`)) return;
            try {
              const res = await secretsFetch(`/api/secrets/${encodeURIComponent(sec.id)}`, { method: 'DELETE' });
              state.revealedIds.delete(sec.id);
              if (state.editingId === sec.id) state.editingId = null;
              applyVaultPayload(res);
              showToast('Geheimnis gelöscht.');
              renderVault();
            } catch (err) {
              showToast(err.message || 'Löschen fehlgeschlagen.', 'error');
            }
          };
        });
      } else if (state.activeTab === 'shared') {
        const sq = state.sharedSearchQuery.trim().toLowerCase();
        const filteredShared = state.sharedWithMe.filter((s) =>
          !sq || s.title.toLowerCase().includes(sq) || s.ownerUsername.toLowerCase().includes(sq) || s.ownerDisplayName.toLowerCase().includes(sq)
        );

        body.innerHTML = `
          <div class="flex flex-col gap-3">
            <div class="relative max-w-md">
              <span class="material-symbols-outlined text-[18px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2">search</span>
              <input id="secSharedSearch" type="text" value="${escHtml(state.sharedSearchQuery)}" placeholder="Nach Titel oder Absender suchen..." class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/35 text-xs focus:outline-none focus:border-primary" />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              ${filteredShared.length ? filteredShared.map((s) => {
                const revealKey = `shared:${s.ownerId}:${s.id}`;
                const isRevealed = state.revealedIds.has(revealKey);
                const cat = getCategoryMeta(s.category);
                return `
                  <div class="p-4 rounded-2xl bg-surface-container-lowest/90 border border-emerald-400/25 flex flex-col gap-3">
                    <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/20">
                      <div class="flex items-center gap-2.5 min-w-0">
                        ${renderAvatarHtml(s.ownerDisplayName, s.ownerAvatarUrl, 'w-9 h-9 text-xs')}
                        <div class="min-w-0">
                          <div class="text-xs font-bold text-on-surface truncate">${escHtml(s.ownerDisplayName)}</div>
                          <div class="text-[11px] font-mono text-outline truncate">@${escHtml(s.ownerUsername)}</div>
                        </div>
                      </div>
                      <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-300 font-bold shrink-0">Für dich entsperrt</span>
                    </div>

                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold inline-flex items-center gap-1 ${cat.color}">
                          <span class="material-symbols-outlined text-[12px]">${cat.icon}</span>
                          ${escHtml(s.category)}
                        </span>
                        <h5 class="font-bold text-sm text-on-surface truncate">${escHtml(s.title)}</h5>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-shared-reveal="${escHtml(revealKey)}" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary/20 text-xs text-primary font-semibold flex items-center gap-1 transition">
                          <span class="material-symbols-outlined text-[15px]">${isRevealed ? 'visibility_off' : 'visibility'}</span>
                          <span>${isRevealed ? 'Verbergen' : 'Lesen'}</span>
                        </button>
                        <button type="button" data-shared-copy="${escHtml(revealKey)}" class="px-2 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs text-on-surface-variant" title="Kopieren">
                          <span class="material-symbols-outlined text-[15px]">content_copy</span>
                        </button>
                      </div>
                    </div>

                    <div class="p-3 rounded-xl bg-black/40 border border-outline-variant/25 font-mono text-xs ${isRevealed ? 'text-secondary whitespace-pre-wrap break-words select-all' : 'text-outline tracking-widest select-none'}">
                      ${isRevealed ? escHtml(s.content) : '••••••••••••••••••••••••'}
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="col-span-full p-8 rounded-2xl bg-surface-container-lowest/70 border border-outline-variant/25 text-center text-xs text-outline">
                  ${state.sharedWithMe.length ? 'Keine Treffer für deine Suche.' : 'Noch hat kein vertrauter Nutzer Geheimnisse für dich entsperrt.'}
                </div>
              `}
            </div>
          </div>
        `;

        const sSearch = body.querySelector('#secSharedSearch');
        sSearch.oninput = () => {
          state.sharedSearchQuery = sSearch.value;
          const pos = sSearch.selectionStart;
          renderVault();
          const next = root.querySelector('#secSharedSearch');
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch {}
          }
        };

        body.querySelectorAll('[data-shared-reveal]').forEach((btn) => {
          btn.onclick = () => {
            const key = btn.dataset.sharedReveal;
            if (state.revealedIds.has(key)) state.revealedIds.delete(key);
            else state.revealedIds.add(key);
            renderVault();
          };
        });

        body.querySelectorAll('[data-shared-copy]').forEach((btn) => {
          btn.onclick = async () => {
            const key = btn.dataset.sharedCopy;
            const item = state.sharedWithMe.find((s) => `shared:${s.ownerId}:${s.id}` === key);
            if (!item) return;
            try {
              await navigator.clipboard.writeText(item.content);
              showToast('Geteiltes Geheimnis kopiert!');
            } catch {
              showToast('Kopieren fehlgeschlagen.', 'error');
            }
          };
        });
      } else {
        body.innerHTML = `
          <div class="flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-surface-container-lowest/80 border border-primary/20">
              <div>
                <h4 class="font-bold text-sm text-on-surface">Entsperrte &amp; vertraute Nutzer</h4>
                <p class="text-xs text-outline mt-0.5">Diese Personen dürfen deine freigegebenen Geheimnisse lesen. Du kannst den Zugriff jederzeit wieder entziehen.</p>
              </div>
              <button type="button" id="secTrustedAddBtn" class="px-4 py-2 rounded-xl btn-legend-gold text-xs font-extrabold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[16px]">person_add</span>
                <span>Nutzer entsperren</span>
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              ${state.trustedUsers.length ? state.trustedUsers.map((t) => `
                <div class="p-4 rounded-2xl bg-surface-container-lowest/90 border border-primary/20 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    ${renderAvatarHtml(t.display_name, t.avatar_url, 'w-11 h-11 text-sm')}
                    <div class="min-w-0">
                      <div class="font-bold text-sm text-on-surface truncate">${escHtml(t.display_name)}</div>
                      <div class="text-xs font-mono text-outline truncate">@${escHtml(t.username)}</div>
                      <div class="text-[11px] text-emerald-300 mt-0.5">
                        ${t.scope === 'all' ? 'Kann alle Geheimnisse lesen' : `Kann ${t.secretIds.length} ausgewählte(s) Geheimnis(se) lesen`}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" data-edit-trust="${t.userId}" class="px-3 py-1.5 rounded-lg bg-surface-container-high hover:text-primary text-xs font-semibold">Anpassen</button>
                    <button type="button" data-revoke-trust="${t.userId}" class="px-3 py-1.5 rounded-lg bg-error/15 hover:bg-error/25 text-error text-xs font-bold">Entziehen</button>
                  </div>
                </div>
              `).join('') : `
                <div class="col-span-full p-8 rounded-2xl bg-surface-container-lowest/70 border border-outline-variant/25 text-center text-xs text-outline">
                  Du hast noch keinen vertrauten Nutzer entsperrt. Klicke auf <strong>"Nutzer entsperren"</strong>, um jemanden auszuwählen.
                </div>
              `}
            </div>
          </div>
        `;

        body.querySelector('#secTrustedAddBtn').onclick = () => openTrustUserModal(null, null);
        body.querySelectorAll('[data-edit-trust]').forEach((btn) => {
          btn.onclick = () => {
            const t = state.trustedUsers.find((x) => Number(x.userId) === Number(btn.dataset.editTrust));
            if (t) openTrustUserModal(null, t);
          };
        });
        body.querySelectorAll('[data-revoke-trust]').forEach((btn) => {
          btn.onclick = async () => {
            const uid = Number(btn.dataset.revokeTrust);
            const t = state.trustedUsers.find((x) => Number(x.userId) === uid);
            if (!t) return;
            try {
              const res = await secretsFetch(`/api/secrets/trust/${uid}`, { method: 'DELETE' });
              applyVaultPayload(res);
              showToast(`Zugriff für @${t.username} wurde entzogen.`);
              renderVault();
            } catch (err) {
              showToast(err.message || 'Fehler beim Entziehen.', 'error');
            }
          };
        });
      }
    }

    function render() {
      if (destroyed) return;
      if (state.loading) return renderLoading();
      if (!state.hasPasscode) return renderPasscodeSetup();
      if (!state.unlocked) return renderLockScreen();
      return renderVault();
    }

    loadAll();

    return () => {
      destroyed = true;
    };
  }

  window.EhoserSecrets = { mount };
})();
