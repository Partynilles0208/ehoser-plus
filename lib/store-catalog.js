'use strict';
const crypto = require('node:crypto');
const bucket = 'ehoser-store';
const key = 'store_catalog_v1';
function storage() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const token = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
  if (!url || !token) throw new Error('Supabase Storage ist noch nicht konfiguriert. SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY setzen.');
  return { url, token };
}
async function request(path, options = {}) {
  const { url, token } = storage();
  const response = await fetch(url + '/storage/v1/' + path, { ...options, headers: {
    apikey: token, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...options.headers
  }});
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || 'Speicherzugriff fehlgeschlagen');
  return data;
}
module.exports = async function store({ req, res, pathname, method, db, readJsonBody, sendJson, authorize }) {
  if (!pathname.startsWith('/api/store/') && !pathname.startsWith('/api/admin/store/')) return false;
  try {
    if (pathname === '/api/store/catalog' && method === 'GET') {
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, JSON.parse(await db.settings.get(key) || '{"apps":[],"update":null}'));
      return true;
    }
    if (!await authorize()) { sendJson(res, 403, { error: 'Admin-Anmeldung erforderlich.' }); return true; }
    if (method === 'POST' && !String(req.headers['content-type'] || '').startsWith('application/json')) {
      sendJson(res, 415, { error: 'JSON erforderlich.' }); return true;
    }
    if (pathname === '/api/admin/store/upload' && method === 'POST') {
      const { name, size, type } = await readJsonBody(req);
      const apk = type === 'apk';
      const extension = String(name).split('.').pop().toLowerCase();
      if (!(apk ? extension === 'apk' : ['png','jpg','jpeg','webp'].includes(extension)) ||
          !Number.isSafeInteger(size) || size < 1 || size > (apk ? 200 : 10) * 1024 * 1024) throw new Error('Ungültiger Dateityp oder Dateigröße. APK maximal 200 MB, Bilder maximal 10 MB.');
      try { await request('bucket/' + bucket); } catch {
        await request('bucket', { method: 'POST', body: JSON.stringify({ id: bucket, name: bucket, public: true, file_size_limit: 209715200, allowed_mime_types: ['application/vnd.android.package-archive','application/octet-stream','image/png','image/jpeg','image/webp'] }) });
      }
      const path = crypto.randomUUID() + '.' + extension;
      const signed = await request('object/upload/sign/' + bucket + '/' + path, { method: 'POST', body: '{}' });
      const { url } = storage();
      const publicUrl = url + '/storage/v1/object/public/' + bucket + '/' + path;
      await db.settings.set('store_upload_' + path, JSON.stringify({ size, apk, publicUrl }));
      const uploadUrl = signed.url.startsWith('http') ? signed.url : url + (signed.url.startsWith('/storage/v1/') ? '' : '/storage/v1') + signed.url;
      sendJson(res, 200, { uploadUrl, publicUrl });
      return true;
    }
    if (pathname === '/api/admin/store/publish' && method === 'POST') {
      const body = await readJsonBody(req);
      const catalog = JSON.parse(await db.settings.get(key) || '{"apps":[],"update":null}');
      const text = (value, max) => String(value || '').trim().slice(0, max);
      async function asset(url, apk) {
        const path = String(url).split('/').pop();
        const file = JSON.parse(await db.settings.get('store_upload_' + path) || 'null');
        if (!file || file.publicUrl !== url || file.apk !== apk) throw new Error('Bitte die Datei zuerst hochladen.');
        const check = await fetch(url, { method: 'HEAD' });
        if (!check.ok || Number(check.headers.get('content-length')) !== file.size) throw new Error('Datei-Upload ist noch nicht vollständig.');
        return url;
      }
      const apkUrl = await asset(body.apkUrl, true);
      if (body.kind === 'update') {
        if (!Number.isSafeInteger(body.versionCode) || body.versionCode < 1) throw new Error('Gültigen Android-VersionCode angeben.');
        if (catalog.update && body.versionCode <= catalog.update.versionCode) throw new Error('Der VersionCode muss höher als beim letzten Update sein.');
        catalog.update = { apkUrl, versionCode: body.versionCode, versionName: text(body.versionName, 50), description: text(body.description, 10000) };
      } else {
        const title = text(body.title, 120), description = text(body.description, 10000), provider = text(body.provider, 120) || 'Ehoser';
        const packageName = text(body.packageName, 200);
        if (!title || !description || !/^[a-zA-Z]\w*(\.[a-zA-Z]\w*)+$/.test(packageName)) throw new Error('Titel, Beschreibung und gültiger Android-Paketname fehlen.');
        const screenshots = [];
        for (const url of (body.screenshots || []).slice(0, 8)) screenshots.push(await asset(url, false));
        if (!screenshots.length) throw new Error('Mindestens ein Vorschaubild auswählen.');
        const app = { id: packageName, packageName, title, provider, description, apkUrl,
          iconUrl: await asset(body.iconUrl, false), screenshots, publishedAt: new Date().toISOString() };
        catalog.apps = [app, ...catalog.apps.filter(a => a.id !== app.id)];
      }
      await db.settings.set(key, JSON.stringify(catalog));
      sendJson(res, 200, { ok: true }); return true;
    }
    sendJson(res, 404, { error: 'Unbekannte Store-Funktion.' });
  } catch (error) { sendJson(res, 400, { error: error.message }); }
  return true;
};
