(() => {
  const workspace = document.getElementById('adminWorkspace');
  if (!workspace) return;
  const section = document.createElement('section');
  section.className = 'legend-card rounded-3xl p-6';
  section.innerHTML = `<h2 class="text-2xl">Ehoser Store</h2>
    <p>Neue Android-App oder ein Update für den Ehoser Store veröffentlichen.</p>
    <form style="display:grid;gap:14px;max-width:640px;margin-top:20px">
      <label>Veröffentlichung <select name="kind"><option value="app">App</option><option value="update">Store-Update</option></select></label>
      <label data-app>Titel <input name="title" maxlength="120" required></label>
      <label data-app>Anbieter <input name="provider" value="Ehoser" required></label>
      <label data-app>Android-Paketname <input name="packageName" placeholder="de.ehoser.meineapp" required></label>
      <label>Beschreibung <textarea name="description" maxlength="10000" required></textarea></label>
      <label data-app>Icon <input name="icon" type="file" accept="image/png,image/jpeg,image/webp" required></label>
      <label data-app>Vorschaubilder (maximal 8) <input name="screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple required></label>
      <label>APK-Datei <input name="apk" type="file" accept=".apk" required></label>
      <label data-update hidden>VersionCode <input name="versionCode" type="number" min="1"></label>
      <label data-update hidden>Versionsname <input name="versionName" placeholder="1.2"></label>
      <p data-update hidden>Das Update muss denselben Paketnamen und Signaturschlüssel wie die installierte Store-App verwenden.</p>
      <button class="btn-legend-gold rounded-xl p-3" type="submit">Hochladen und veröffentlichen</button>
      <p role="status" aria-live="polite"></p>
    </form>`;
  workspace.append(section);
  const form = section.querySelector('form'), status = form.querySelector('[role=status]');
  form.elements.kind.onchange = () => {
    const update = form.elements.kind.value === 'update';
    for (const [selector, visible] of [['[data-app]', !update], ['[data-update]', update]]) {
      form.querySelectorAll(selector).forEach(label => {
        label.hidden = !visible;
        label.querySelectorAll('input').forEach(input => { input.disabled = !visible; });
      });
    }
    form.elements.versionCode.required = update;
  };
  async function api(path, body) {
    const response = await fetch('/api/admin/store/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Veröffentlichung fehlgeschlagen.');
    return result;
  }
  async function upload(file, type) {
    if (!file) throw new Error('Datei fehlt.');
    status.textContent = file.name + ' wird hochgeladen …';
    const signed = await api('upload', { name: file.name, size: file.size, type });
    const response = await fetch(signed.uploadUrl, { method: 'PUT', headers: { 'Content-Type': type === 'apk' ? 'application/vnd.android.package-archive' : file.type }, body: file });
    if (!response.ok) throw new Error('Datei konnte nicht gespeichert werden. Bitte erneut versuchen.');
    return signed.publicUrl;
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button'); button.disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      body.apkUrl = await upload(form.elements.apk.files[0], 'apk');
      if (body.kind === 'app') {
        const shots = [...form.elements.screenshots.files];
        if (!shots.length || shots.length > 8) throw new Error('Bitte 1 bis 8 Vorschaubilder wählen.');
        body.iconUrl = await upload(form.elements.icon.files[0], 'image');
        body.screenshots = [];
        for (const shot of shots) body.screenshots.push(await upload(shot, 'image'));
      } else body.versionCode = Number(body.versionCode);
      status.textContent = 'Wird veröffentlicht …';
      await api('publish', body);
      status.textContent = 'Veröffentlicht. Der Store lädt den Eintrag beim nächsten Öffnen.';
      form.reset(); form.elements.kind.onchange();
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  };
  form.elements.kind.onchange();
})();
