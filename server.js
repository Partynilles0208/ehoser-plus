'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnvFile(path.join(__dirname, '.env'));

const db = require('./lib/db');
const resonanceEngine = require('./lib/ehoser-resonance-engine');
const ownerSuite = require('./lib/owner-suite');

const PORT = Number(process.env.PORT || 3070);
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const VIEWS_DIR = path.join(__dirname, 'views');
const START_TIME = Date.now();
const TOKEN_SECRET = process.env.JWT_SECRET || crypto.createHash('sha256').update(__dirname + '-ehoser-plus-prod-secret').digest('hex');
const ACCESS_GATE_CODE = String(process.env.ACCESS_GATE_CODE || '020818');
const DEV_QUICK_TEST_LOGIN = process.env.DEV_QUICK_TEST_LOGIN === '1' && !process.env.VERCEL;
const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const RESEND_FROM = process.env.RESEND_FROM || 'ehoser+ Golden Edition <ehoser-golden-edition@ehoser.de>';
const APP_PUBLIC_URL = (process.env.APP_PUBLIC_URL || 'https://ehoser.de').replace(/\/+$/, '');
const emailCooldownStore = new Map();

function canSendCooldownEmail(key, cooldownMs) {
  const now = Date.now();
  const until = emailCooldownStore.get(key) || 0;
  if (until > now) return false;
  emailCooldownStore.set(key, now + cooldownMs);
  return true;
}

async function sendGoldenEmail({ to, subject, badge = 'SICHERHEIT & HINWEIS', heading, intro, code = '', details = [], ctaLabel = '', ctaPath = '/' }) {
  const apiKey = process.env.RESEND_API_KEY;
  const recipient = String(to || '').trim();
  if (!apiKey || !recipient || !recipient.includes('@') || recipient.endsWith('@ehoser.de') && !recipient.includes('andreas')) {
    // Skip placeholder local-only addresses when user didn't set a real email, unless RESEND_API_KEY is present and valid external email
    if (!apiKey) return { sent: false, reason: 'RESEND_API_KEY nicht konfiguriert' };
  }
  if (!recipient || !recipient.includes('@')) return { sent: false, reason: 'Keine gültige E-Mail-Adresse' };

  const detailsHtml = details.length
    ? `<div style="margin:20px 0;padding:14px 18px;background:#faf8f3;border:1px solid #e8dfc9;border-radius:12px;font-size:13px;color:#3d352b;">
        ${details.map(([k, v]) => `<div style="margin:6px 0;"><span style="color:#786d5d;">${escapeHtmlServer(k)}:</span> <strong style="color:#18140f;">${escapeHtmlServer(v)}</strong></div>`).join('')}
      </div>`
    : '';

  const codeHtml = code
    ? `<div style="margin:22px 0;padding:18px;text-align:center;background:#fef9ec;border:1.5px solid #e4b545;border-radius:14px;">
        <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#9a6507;font-weight:700;margin-bottom:6px;">Dein Verifizierungscode</div>
        <div style="font-family:monospace;font-size:30px;font-weight:800;letter-spacing:0.35em;color:#18140f;">${escapeHtmlServer(code)}</div>
      </div>`
    : '';

  const ctaHtml = ctaLabel
    ? `<div style="margin-top:24px;text-align:center;">
        <a href="${escapeHtmlServer(APP_PUBLIC_URL + ctaPath)}" style="display:inline-block;padding:12px 28px;border-radius:12px;background:linear-gradient(135deg,#e09c14,#f7c948);color:#1f1400;font-weight:800;font-size:13px;text-decoration:none;box-shadow:0 4px 12px rgba(217,155,30,0.25);">${escapeHtmlServer(ctaLabel)}</a>
      </div>`
    : '';

  const html = `<!DOCTYPE html><html lang="de"><body style="margin:0;padding:28px 16px;background:#f6f4ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#18140f;">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e6dcc8;border-radius:18px;overflow:hidden;box-shadow:0 8px 28px rgba(24,20,15,0.06);">
      <div style="height:4px;background:linear-gradient(90deg,#c9840c,#f5c242,#c9840c);"></div>
      <div style="padding:28px 30px;">
        <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fdf7e7;border:1px solid #ead6a4;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#9a6507;font-weight:700;margin-bottom:14px;">ehoser+ · ${escapeHtmlServer(badge)}</div>
        <h1 style="margin:0 0 10px 0;font-size:21px;line-height:1.3;color:#18140f;">${escapeHtmlServer(heading)}</h1>
        <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#4a4237;">${escapeHtmlServer(intro)}</p>
        ${codeHtml}
        ${detailsHtml}
        ${ctaHtml}
        <div style="margin-top:26px;padding-top:16px;border-top:1px solid #eee6d6;font-size:11px;line-height:1.5;color:#7a7062;">
          Automatische Benachrichtigung von ehoser-golden-edition@ehoser.de · Einstellungen jederzeit unter <a href="${escapeHtmlServer(APP_PUBLIC_URL + '/account/')}" style="color:#9a6507;text-decoration:none;font-weight:600;">/account/</a> anpassen.
        </div>
      </div>
    </div>
  </body></html>`;

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [recipient],
        subject,
        html
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { sent: false, reason: data.message || `Resend HTTP ${resp.status}` };
    }
    return { sent: true, id: data.id || null };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

const rateLimitStore = new Map();
function checkRateLimit(bucket, ip, maxAttempts, windowMs) {
  const key = `${bucket}:${ip || 'unknown'}`;
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

const geoCountryCache = new Map();
const COUNTRY_TO_LANG = {
  DE: 'DE', AT: 'DE', CH: 'DE', LI: 'DE', LU: 'DE',
  TR: 'TR',
  SY: 'AR', IQ: 'AR', JO: 'AR', LB: 'AR', PS: 'AR', SA: 'AR', EG: 'AR', AE: 'AR', MA: 'AR', DZ: 'AR', TN: 'AR', YE: 'AR', KW: 'AR', QA: 'AR', BH: 'AR', OM: 'AR', LY: 'AR', SD: 'AR',
  IR: 'FA', AF: 'FA', TJ: 'FA',
  RU: 'RU', BY: 'RU', KZ: 'RU', KG: 'RU',
  UA: 'UK',
  PL: 'PL',
  RO: 'RO', MD: 'RO',
  BG: 'BG',
  HR: 'HR', BA: 'HR',
  RS: 'SR', ME: 'SR',
  GR: 'EL', CY: 'EL',
  IT: 'IT',
  FR: 'FR', BE: 'FR', MC: 'FR',
  ES: 'ES', MX: 'ES', AR: 'ES', CO: 'ES', CL: 'ES', PE: 'ES',
  PT: 'PT', BR: 'PT', AO: 'PT', MZ: 'PT',
  NL: 'NL',
  CN: 'ZH', TW: 'ZH', HK: 'ZH', SG: 'ZH',
  JP: 'JA',
  KR: 'KO',
  IN: 'HI',
  VN: 'VI'
};

function isPrivateOrLocalIp(ip) {
  if (!ip) return true;
  const clean = ip.replace(/^::ffff:/, '');
  return clean === '127.0.0.1' || clean === '::1' || clean.startsWith('10.') || clean.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(clean);
}

function countryToLanguage(countryCode, acceptLanguageHeader = '') {
  const cc = String(countryCode || '').trim().toUpperCase();
  if (cc && COUNTRY_TO_LANG[cc]) return COUNTRY_TO_LANG[cc];
  if (cc) return 'EN';
  const al = String(acceptLanguageHeader || '').toLowerCase();
  const known = ['de', 'tr', 'ar', 'ku', 'fa', 'ru', 'uk', 'pl', 'ro', 'bg', 'hr', 'sr', 'el', 'it', 'fr', 'es', 'pt', 'nl', 'zh', 'ja', 'ko', 'hi', 'vi', 'en'];
  for (const tag of al.split(',')) {
    const code = tag.trim().split(';')[0].split('-')[0];
    if (known.includes(code)) return code.toUpperCase();
  }
  return 'DE';
}

async function resolveCountryAndLanguage(req) {
  const ip = getClientIp(req);
  const vercelCountry = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
  if (vercelCountry && vercelCountry !== 'XX') {
    return { ip, country: vercelCountry, language: countryToLanguage(vercelCountry, req.headers['accept-language']) };
  }
  if (!isPrivateOrLocalIp(ip)) {
    const cached = geoCountryCache.get(ip);
    if (cached && (Date.now() - cached.ts) < 24 * 60 * 60 * 1000) {
      return { ip, country: cached.country, language: countryToLanguage(cached.country, req.headers['accept-language']) };
    }
    try {
      const r = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country_code`, { signal: AbortSignal.timeout(1200) });
      if (r.ok) {
        const j = await r.json();
        if (j?.success && j?.country_code) {
          const country = String(j.country_code).toUpperCase();
          geoCountryCache.set(ip, { ts: Date.now(), country });
          return { ip, country, language: countryToLanguage(country, req.headers['accept-language']) };
        }
      }
    } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
  }
  return { ip, country: '', language: countryToLanguage('', req.headers['accept-language']) };
}

function parseCookies(req) {
  const header = String(req.headers.cookie || '');
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function appendSetCookie(res, cookieStr) {
  const prev = res.getHeader('Set-Cookie');
  if (!prev) res.setHeader('Set-Cookie', [cookieStr]);
  else if (Array.isArray(prev)) res.setHeader('Set-Cookie', [...prev, cookieStr]);
  else res.setHeader('Set-Cookie', [String(prev), cookieStr]);
}

function setAuthCookie(res, req, name, value, maxAgeSec = 30 * 86400) {
  const isHttps = req.headers['x-forwarded-proto'] === 'https' || Boolean(process.env.VERCEL);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`
  ];
  if (isHttps) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

function escapeHtmlServer(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasValidGateCookie(req) {
  const cookies = parseCookies(req);
  const token = cookies.ehoser_gate;
  if (!token) return false;
  const decoded = verifyToken(token);
  return Boolean(decoded && decoded.gate === 'ehoser_access');
}

function getAllowedCorsOrigin(origin) {
  if (!origin) return null;
  if (origin === 'https://ehoser.de' || origin === 'https://www.ehoser.de' || origin === 'https://ehoser-plus.vercel.app') {
    return origin;
  }
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, original] = String(stored || '').split(':');
  if (!salt || !original) return false;
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(original, 'hex'));
}

function signToken(payload, ttlSeconds = 30 * 86400) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + Number(ttlSeconds || 30 * 86400) * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

const chatClients = new Set();
const devEventClients = new Set();

function broadcastSSE(clients, eventName, data) {
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

async function logDevEvent(userId, statusCode, method, reqPath, eventName, latencyMs = 10) {
  if (!userId) return null;
  try {
    const row = await db.dev.addEvent({
      user_id: userId,
      status_code: statusCode,
      method,
      path: reqPath,
      event_name: eventName,
      latency_ms: latencyMs
    });
    broadcastSSE(devEventClients, 'dev-event', row);
    return row;
  } catch {
    return null;
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Ungültiges JSON'));
      }
    });
    req.on('error', reject);
  });
}

function calculateAge(birthdayStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthdayStr || ''))) return null;
  const [y, m, d] = birthdayStr.split('-').map(Number);
  const dob = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - y;
  const curMonth = now.getUTCMonth() + 1;
  const curDay = now.getUTCDate();
  if (curMonth < m || (curMonth === m && curDay < d)) age--;
  return age;
}

function isFounderNils(user) {
  return Boolean(user && String(user.username || '').trim().replace(/^@+/, '').toLowerCase() === 'nils');
}

let ownerConfigCache = { ts: 0, cfg: null };
const ownerLockdownLog = [];
let ownerLockdownHits = 0;

async function getOwnerConfig(forceFresh = false) {
  const now = Date.now();
  if (!forceFresh && ownerConfigCache.cfg && (now - ownerConfigCache.ts) < 1500) {
    return ownerConfigCache.cfg;
  }
  try {
    const raw = await db.settings.get('owner_config');
    const parsed = raw ? JSON.parse(raw) : {};
    const normalized = ownerSuite.normalizeOwnerConfig(parsed);
    ownerConfigCache = { ts: now, cfg: normalized };
    return normalized;
  } catch {
    const fallback = ownerConfigCache.cfg || ownerSuite.normalizeOwnerConfig({});
    return fallback;
  }
}

async function saveOwnerConfig(patchOrFull, replace = false) {
  const current = await getOwnerConfig(true);
  const nextRaw = replace ? patchOrFull : { ...current, ...(patchOrFull || {}) };
  const normalized = ownerSuite.normalizeOwnerConfig(nextRaw);
  await db.settings.set('owner_config', JSON.stringify(normalized));
  ownerConfigCache = { ts: Date.now(), cfg: normalized };
  return normalized;
}

async function getOwnerTrustedDevices() {
  try {
    const raw = await db.settings.get('owner_trusted_devices');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function getOwnerAuditLog() {
  try {
    const raw = await db.settings.get('owner_audit_log');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function appendOwnerAudit(actor, action, details = '') {
  try {
    const existing = await getOwnerAuditLog();
    const entry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      actor: String(actor || '@nils'),
      action: String(action || ''),
      details: String(details || '').slice(0, 220),
      ts: new Date().toISOString()
    };
    const next = [entry, ...existing].slice(0, 60);
    await db.settings.set('owner_audit_log', JSON.stringify(next));
  } catch {}
}

async function registerOwnerDeviceCookie(req, res, userRow) {
  if (!userRow || !isFounderNils(userRow)) return '';
  const cookies = parseCookies(req);
  const existingTok = cookies.ehoser_owner_device ? verifyToken(cookies.ehoser_owner_device) : null;
  const ownerCfg = await getOwnerConfig();
  const revoked = new Set(ownerCfg.revokedDeviceIds || []);
  let deviceId = (existingTok && existingTok.owner === 'nils' && existingTok.deviceId && !revoked.has(existingTok.deviceId))
    ? existingTok.deviceId
    : '';

  const ip = ownerSuite.normalizeIpAddr(getClientIp(req));
  const ua = String(req.headers['user-agent'] || 'Unbekanntes Gerät').slice(0, 90);
  const devices = await getOwnerTrustedDevices();
  const nowIso = new Date().toISOString();

  if (!deviceId) {
    deviceId = 'dev_' + crypto.randomBytes(8).toString('hex');
    const signed = signToken({ owner: 'nils', uid: userRow.id, deviceId, v: 1 }, 365 * 86400);
    setAuthCookie(res, req, 'ehoser_owner_device', signed, 365 * 86400);
    const updated = [
      { deviceId, label: ua.slice(0, 40) || 'Gerät', ip, ua, firstSeenAt: nowIso, lastSeenAt: nowIso },
      ...devices.filter((d) => d && d.deviceId !== deviceId)
    ].slice(0, 40);
    await db.settings.set('owner_trusted_devices', JSON.stringify(updated)).catch(() => {});
  } else {
    const idx = devices.findIndex((d) => d && d.deviceId === deviceId);
    const existing = idx >= 0 ? devices[idx] : null;
    const stale = !existing || existing.ip !== ip || (Date.now() - new Date(existing.lastSeenAt || 0).getTime() > 5 * 60 * 1000);
    if (stale) {
      const updated = [
        {
          deviceId,
          label: existing?.label || ua.slice(0, 40) || 'Gerät',
          ip: ip || existing?.ip || '',
          ua: ua || existing?.ua || '',
          firstSeenAt: existing?.firstSeenAt || nowIso,
          lastSeenAt: nowIso
        },
        ...devices.filter((d) => d && d.deviceId !== deviceId)
      ].slice(0, 40);
      await db.settings.set('owner_trusted_devices', JSON.stringify(updated)).catch(() => {});
    }
    if (!existingTok || !existingTok.exp || (existingTok.exp - Date.now() < 180 * 86400 * 1000)) {
      const signed = signToken({ owner: 'nils', uid: userRow.id, deviceId, v: 1 }, 365 * 86400);
      setAuthCookie(res, req, 'ehoser_owner_device', signed, 365 * 86400);
    }
  }
  return deviceId;
}

async function checkOwnerLockdownBypass(req, ownerCfg) {
  if (!ownerCfg || !ownerCfg.lockdownEnabled) return true;
  const reqIp = ownerSuite.normalizeIpAddr(getClientIp(req));
  if (ownerCfg.lockdownAllowLockedIp && ownerCfg.lockdownLockedByIp && reqIp && reqIp === ownerSuite.normalizeIpAddr(ownerCfg.lockdownLockedByIp)) {
    return true;
  }
  if (reqIp && Array.isArray(ownerCfg.whitelistIps) && ownerCfg.whitelistIps.includes(reqIp)) {
    return true;
  }
  const cookies = parseCookies(req);
  if (ownerCfg.lockdownAllowOwnerDevices && cookies.ehoser_owner_device) {
    const devTok = verifyToken(cookies.ehoser_owner_device);
    if (devTok && devTok.owner === 'nils' && devTok.deviceId && !(ownerCfg.revokedDeviceIds || []).includes(devTok.deviceId)) {
      return true;
    }
  }
  if (ownerCfg.lockdownAllowSessionToken || ownerCfg.lockdownStrictBlockAdmins === false) {
    const auth = req.headers.authorization || '';
    const rawToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (cookies.ehoser_auth_token || '');
    if (rawToken) {
      const decoded = verifyToken(rawToken);
      if (decoded && decoded.id) {
        const u = await db.users.findById(decoded.id).catch(() => null);
        if (u && !u.banned) {
          let sessOk = !decoded.sessionId;
          if (!sessOk) {
            const activeSessions = await db.sessions.listByUser(decoded.id).catch(() => []);
            sessOk = activeSessions.some((s) => s.id === decoded.sessionId);
          }
          if (sessOk) {
            if (ownerCfg.lockdownAllowSessionToken && isFounderNils(u)) return true;
            if (ownerCfg.lockdownStrictBlockAdmins === false && isAdminUser(u, ownerCfg)) return true;
          }
        }
      }
    }
  }
  return false;
}

async function reflectBanOnAttacker(req, res, actingUser, reasonText = 'Unzulässiger Sperr-/Löschversuch gegen @nils', startMs = Date.now()) {
  if (!actingUser || isFounderNils(actingUser)) {
    return sendJson(res, 403, { error: '@nils ist geschützt und kann niemals bearbeitet, gebannt, gelöscht oder entmachtet werden.' });
  }
  const ownerCfg = await getOwnerConfig().catch(() => ownerSuite.DEFAULT_OWNER_CONFIG);
  const attackerIp = String(getClientIp(req) || actingUser.last_ip || '').trim();
  const banReason = String(reasonText || 'Versuch, @nils zu manipulieren/bannen (automatischer IP-Ban)').slice(0, 160);
  if (ownerCfg.nilsReverseIpBan === false) {
    return sendJson(res, 403, { error: '@nils ist absolut unantastbar – diese Aktion wurde blockiert.' });
  }
  try {
    await db.users.setBan(actingUser.id, true, banReason);
    await db.sessions.deleteAllForUser(actingUser.id);
    if (attackerIp) {
      await db.bans.banIp(attackerIp, `${banReason} (@${actingUser.username})`, 'NILS_SHIELD');
    }
    await logDevEvent(actingUser.id, '403 FORBIDDEN', req.method || 'POST', req.url || '/api/admin', 'security.nils_ban_reflect_ip_ban', Math.max(0, Date.now() - Number(startMs || Date.now())));
  } catch (err) {
    console.error('[nils-shield]', err?.message || err);
  }
  setAuthCookie(res, req, 'ehoser_auth_token', '', 0);
  return sendJson(res, 403, {
    error: '@nils ist unantastbar! Weil du es versucht hast, wurden dein Konto und deine IP-Adresse sofort gesperrt (IP-Ban).',
    selfBanned: true,
    ipBanned: Boolean(attackerIp),
    redirect: '/login/'
  });
}

function hasBotsFullAccess(user) {
  return Boolean(user && !isKindlyUser(user));
}

function isAdminUser(user, ownerCfg = null) {
  if (!user) return false;
  if (isFounderNils(user)) return true;
  if (ownerCfg && ownerCfg.freezeOtherAdmins) return false;
  return user.role === 'Admin';
}

function isKindlyUser(user) {
  if (!user) return false;
  if (user.account_type === 'kindly') return true;
  const age = calculateAge(user.birthday);
  return age !== null && age < 18;
}

function parseUnlockedThemes(val) {
  if (Array.isArray(val)) return val.map(String);
  try {
    const parsed = JSON.parse(String(val || '[]'));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

const KINDLY_BAD_WORDS = [
  'fick', 'ficken', 'scheiß', 'scheiss', 'arschloch', 'arsch', 'hurensohn', 'hure', 'fotze', 'schlampe',
  'wichser', 'bastard', 'missgeburt', 'porno', 'porn', 'sex', 'nackt', 'titten', 'schwanz', 'muschi',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'dick', 'pussy', 'cock', 'nsfw', 'nude', 'kokain', 'heroin'
];

function filterKindlyMessage(text) {
  let out = String(text || '');
  let filtered = false;
  for (const w of KINDLY_BAD_WORDS) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-zäöüß]*`, 'gi');
    if (re.test(out)) {
      filtered = true;
      out = out.replace(re, '***');
    }
  }
  return { text: out, filtered };
}

// ── GameMonetize Feed Cache & AI Rating Engine ───────────────────────────────
const kindlyFeedCache = new Map();
const aiGameRatingCache = new Map();
const kindlyCoinCooldownMap = new Map();

async function fetchGameMonetizeFeed(page = 1) {
  const cached = kindlyFeedCache.get(page);
  if (cached && Date.now() - cached.ts < 30 * 60 * 1000) return cached.items;
  try {
    const resp = await fetch(`https://gamemonetize.com/feed.php?format=0&page=${page}`);
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data) && data.length) {
        kindlyFeedCache.set(page, { ts: Date.now(), items: data });
        return data;
      }
    }
  } catch {}
  return cached?.items || [];
}

const SHOOTER_RE = /\b(shoot|shooter|shooting|gun|guns|sniper|rifle|pistol|shotgun|weapon|weapons|fps|zombie|kill|killing|blood|gore|war|assault|battlefield|counter[- ]?strike|csgo|bullet|ammunition|ak-?47|glock|machinegun|murder|assassin)\b/i;
const MILD_ACTION_RE = /\b(fight|fighting|boxing|punch|sword|ninja|battle|combat|monster|dungeon|spooky|horror|scary|skeleton)\b/i;
const KIDS_SAFE_RE = /\b(puzzle|educational|learn|math|memory|coloring|animal|cute|farm|baby|kids|sudoku|tetris|match|word|cake|cook|dress|princess|racing|kart|soccer|football|basketball|chess|craft|bubble|fruit)\b/i;

function heuristicRateGame(g) {
  const blob = `${g.title || ''} ${g.category || ''} ${g.tags || ''} ${g.description || ''}`;
  const isShooterOrWeapon = SHOOTER_RE.test(blob) || String(g.category || '').toLowerCase() === 'shooting';
  const isMildAction = MILD_ACTION_RE.test(blob);
  const isKidsSafe = KIDS_SAFE_RE.test(blob);

  let ageRating = 6;
  if (isShooterOrWeapon) ageRating = /\b(gore|blood|murder|horror|assassin|sniper|zombie)\b/i.test(blob) ? 16 : 12;
  else if (isMildAction) ageRating = 12;
  else if (isKidsSafe) ageRating = 0;

  let seed = 0;
  const s = String(g.id || g.title || '0');
  for (let i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 100;
  const descBonus = Math.min(1.6, String(g.description || '').length / 260);
  const hdBonus = Number(g.width || 0) >= 1024 ? 0.6 : 0.2;
  const rawScore = 5.4 + (seed % 32) / 10 + descBonus + hdBonus;
  const aiScore = Number(Math.min(9.8, Math.max(5.0, rawScore)).toFixed(1));

  let priceCoins = 10;
  if (isKidsSafe && aiScore < 7.0) priceCoins = 0;
  else if (aiScore < 6.4 || seed % 4 === 0) priceCoins = 0;
  else if (aiScore < 7.2) priceCoins = 5;
  else if (aiScore >= 8.6) priceCoins = 15;
  else priceCoins = 10;

  const aiReason = isShooterOrWeapon
    ? 'Action-/Shooter-Elemente erkannt (Jugendschutz-geprüft)'
    : (priceCoins === 0
      ? `Kostenloses ${g.category || 'Starter'}-Spiel zum Coin-Sammeln (+1/Min)`
      : `KI-Bewertung ${aiScore}/10 • Empfohlen ab ${ageRating} Jahren`);

  return { aiScore, ageRating, isShooterOrWeapon, priceCoins, aiReason };
}

function getCachedOrHeuristicRating(g) {
  const key = String(g.id);
  if (aiGameRatingCache.has(key)) return aiGameRatingCache.get(key);
  const res = heuristicRateGame(g);
  aiGameRatingCache.set(key, res);
  return res;
}

async function enhanceGamesWithGroq(games) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey || !games.length) return games;
  const needAi = games.filter((g) => !aiGameRatingCache.get(String(g.id))?.fromGroq).slice(0, 12);
  if (!needAi.length) return games;
  try {
    const compact = needAi.map((g) => ({ id: g.id, t: g.title, c: g.category, tags: g.tags, d: String(g.description || '').slice(0, 160) }));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        response_format: { type: 'json_object' },
        max_tokens: 900,
        messages: [
          {
            role: 'system',
            content: 'Bewerte HTML5-Spiele für Kinder/Jugendliche. Antworte als JSON: {"ratings":[{"id":"...","aiScore":5.0-9.8,"ageRating":0|6|12|16|18,"isShooterOrWeapon":true|false,"priceCoins":0|5|10|15|20,"aiReason":"Kurzer deutscher Satz"}]}. Setze manche gute Einsteiger-Spiele auf 0 Coins (kostenlos), Standard auf 10, Top-Hits auf 15-20.'
          },
          { role: 'user', content: JSON.stringify(compact) }
        ]
      })
    });
    clearTimeout(timer);
    if (resp.ok) {
      const data = await resp.json();
      const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
      if (Array.isArray(parsed.ratings)) {
        for (const r of parsed.ratings) {
          const id = String(r.id || '');
          if (!id) continue;
          const prev = aiGameRatingCache.get(id) || {};
          const score = Number(Math.min(9.9, Math.max(4.5, Number(r.aiScore || prev.aiScore || 7.5))).toFixed(1));
          const usk = [0, 6, 12, 16, 18].includes(Number(r.ageRating)) ? Number(r.ageRating) : (prev.ageRating ?? 6);
          const price = [0, 5, 10, 15, 20].includes(Number(r.priceCoins)) ? Number(r.priceCoins) : (prev.priceCoins ?? 10);
          aiGameRatingCache.set(id, {
            aiScore: score,
            ageRating: usk,
            isShooterOrWeapon: prev.isShooterOrWeapon || Boolean(r.isShooterOrWeapon),
            priceCoins: price,
            aiReason: String(r.aiReason || prev.aiReason || '').slice(0, 140),
            fromGroq: true
          });
        }
      }
    }
  } catch {}
  return games.map((g) => ({ ...g, ...getCachedOrHeuristicRating(g) }));
}

const dailyCoinTrackerMap = new Map();

function applyOwnerGlobalWordFilter(text, ownerCfg) {
  const words = Array.isArray(ownerCfg?.globalBlockedWords) ? ownerCfg.globalBlockedWords : [];
  if (!ownerCfg?.globalWordFilterEnabled || !words.length || !text) {
    return { text, filtered: false };
  }
  let out = String(text);
  let hit = false;
  for (const w of words) {
    const escaped = String(w || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!escaped) continue;
    const rx = new RegExp(`\\b${escaped}\\b`, 'gi');
    if (rx.test(out)) {
      hit = true;
      out = out.replace(rx, (m) => '*'.repeat(m.length));
    }
  }
  return { text: out, filtered: hit };
}

function getBlockedModuleError(pathname, ownerCfg) {
  if (!ownerCfg) return '';
  if (!ownerCfg.moduleChatEnabled && (pathname.startsWith('/api/chat/') || pathname.startsWith('/chat/'))) {
    return 'Chat-Modul wurde vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleAudioCallsEnabled && (pathname.startsWith('/api/calls/') || pathname.startsWith('/anrufe/'))) {
    return 'Audio-Anrufe wurden vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleVideoCallsEnabled && (pathname.startsWith('/api/video/') || pathname.startsWith('/video/'))) {
    return 'Video-Räume wurden vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleLabsEnabled && (pathname.startsWith('/api/labs/') || pathname.startsWith('/api/love/') || pathname.startsWith('/labs/') || pathname.startsWith('/love/'))) {
    return 'ehoser Labs wurden vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleControlCenterEnabled && (pathname.startsWith('/api/control/') || pathname.startsWith('/control-center/'))) {
    return 'Control Center wurde vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleGamesEnabled && pathname.startsWith('/api/kindly/games')) {
    return 'Arcade / Spiele wurden vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleApiPortalEnabled && pathname.startsWith('/api-portal/')) {
    return 'API-Portal wurde vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.moduleDeveloperEnabled && (pathname.startsWith('/api/dev/') || pathname.startsWith('/developer/'))) {
    return 'Developer Portal wurde vom Eigentümer vorübergehend deaktiviert.';
  }
  if (!ownerCfg.externalApiV1Enabled && pathname.startsWith('/api/v1/')) {
    return 'Öffentliche v1 API wurde vom Eigentümer deaktiviert.';
  }
  return '';
}

async function getCurrentUser(req) {
  const auth = req.headers.authorization || '';
  const cookies = parseCookies(req);
  const rawToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (cookies.ehoser_auth_token || '');
  if (!rawToken) return null;
  const decoded = verifyToken(rawToken);
  if (!decoded || !decoded.id) return null;
  const user = await db.users.findById(decoded.id);
  if (!user) return null;
  if (user.banned && !isFounderNils(user)) return null;
  const ip = getClientIp(req);
  if (!isFounderNils(user) && ip && await db.bans.isIpBanned(ip)) return null;
  if (decoded.sessionId) {
    const activeSessions = await db.sessions.listByUser(decoded.id);
    if (!activeSessions.some((s) => s.id === decoded.sessionId)) return null;
  }
  if (ip && ip !== String(user.last_ip || '')) {
    const country = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
    db.users.updateLastIp(user.id, ip, country || user.last_country || '').catch(() => {});
  }
  const ownerCfg = await getOwnerConfig();
  const isNilsFounder = isFounderNils(user);
  const existingUnlocked = parseUnlockedThemes(user.unlocked_themes);
  const effectiveUnlocked = [...existingUnlocked];
  if (ownerCfg.unlockAllThemesGlobal && !effectiveUnlocked.includes('all')) effectiveUnlocked.push('all');
  if (ownerCfg.unlockPrideGlobal && !effectiveUnlocked.includes('lgbtqia')) effectiveUnlocked.push('lgbtqia');
  return {
    ...user,
    role: isNilsFounder ? 'Admin' : user.role,
    isOwner: isNilsFounder,
    isAdmin: isAdminUser(user, ownerCfg),
    isKindly: isKindlyUser(user),
    lgbtqia_perks: Boolean(user.lgbtqia_perks) || ownerCfg.unlockPrideGlobal || ownerCfg.unlockAllThemesGlobal,
    unlocked_themes: effectiveUnlocked.length === existingUnlocked.length ? user.unlocked_themes : JSON.stringify(effectiveUnlocked),
    labs_bots_waitlist: false,
    labs_bots_full_access: !isKindlyUser(user),
    sessionId: decoded.sessionId || null
  };
}

function requireAuth(user, res) {
  if (!user) {
    sendJson(res, 401, { error: 'Bitte melde dich zuerst an.', code: 'AUTH_REQUIRED' });
    return false;
  }
  return true;
}

function generateLocalAIReply(messages, mode = 'ki', isKindly = false, modelId = 'EB5', userCtx = null) {
  const last = [...(messages || [])].reverse().find((m) => m && m.content);
  const prompt = String(last?.content || '').trim();
  const lower = prompt.toLowerCase();
  const uName = userCtx?.memory?.nickname || userCtx?.user?.display_name?.split(' ')[0] || userCtx?.user?.username || '';
  const memFacts = Array.isArray(userCtx?.memory?.facts) ? userCtx.memory.facts : [];
  const lastTopic = Array.isArray(userCtx?.memory?.recentTopics) && userCtx.memory.recentTopics[0] ? userCtx.memory.recentTopics[0].title : '';

  if (/(was weißt du über mich|was weisst du über mich|woran erinnerst du dich|meine erinnerungen)/i.test(lower)) {
    if (!memFacts.length && !lastTopic) {
      return `${uName ? `Hey ${uName}! ` : ''}Ich habe mir bisher noch keine persönlichen Details gemerkt – schreib mir einfach „Merke dir ...“ oder erzähl mir von deinen Interessen, Zielen oder Projekten!`;
    }
    const lines = memFacts.slice(0, 8).map((f) => `• ${f.text}`).join('\n');
    return `${uName ? `${uName}, daran` : 'Daran'} erinnere ich mich über dich:\n${lines}${lastTopic ? `\n\nLetztes Gesprächsthema: ${lastTopic}` : ''}`;
  }

  if (mode === 'ehoser_bot') {
    const lp = userCtx?.loveProfile || null;
    const isLoveMode = Boolean(userCtx?.loveMode);
    if (isLoveMode || lp) {
      return resonanceEngine.synthesizeLocalHumanReply(userCtx?.user, prompt, lp, modelId);
    }
    if (!prompt) return `Ich bin ehoser bot (${modelId}).${uName ? ` Schön, dich zu sehen, ${uName}.` : ''} Womit starten wir?`;
    if (lower.includes('finn') || lower.includes('von wem') || lower.includes('ein teil')) {
      return `Ich bin ehoser bot (${modelId}) – ein Teil der Person Finn, spezialisiert auf Psychologie, Wissenschaft, Strategie und präzise Analyse.`;
    }
    if (lower.includes('wer bist du') || lower.includes('was bist du') || lower.includes('wie heißt du') || lower.includes('wie heisst du')) {
      return `Ich bin ehoser bot (${modelId}) – ein hochintelligentes Analyse- und Strategie-System für Wissenschaft, Psychologie und präzise Entscheidungen.`;
    }
    if (lower.includes('hallo') || lower.includes('hi') || lower.includes('hey') || lower.includes('servus') || lower.includes('moin')) {
      const memHint = memFacts[0] ? ` Ich habe noch im Kopf: ${memFacts[0].text}.` : (lastTopic ? ` Wollen wir an „${lastTopic}“ anknüpfen?` : '');
      return `Hallo${uName ? ` ${uName}` : ''}. Ich bin ehoser bot (${modelId}).${memHint} Was liegt heute an?`;
    }
    return `ehoser bot (${modelId}): Verstanden${uName ? `, ${uName}` : ''}. Nenne mir dein konkretes Ziel, dann bekommst du die direkte Analyse.`;
  }

  if (isKindly) {
    const safe = filterKindlyMessage(prompt);
    if (safe.filtered) {
      return 'Hallo! Im ehoser Kindly Bereich achten wir auf eine freundliche Sprache. Stell mir gerne eine liebe oder spannende Frage zu Schule, Hobbys oder Technik!';
    }
    if (!prompt) return `Hallo${uName ? ` ${uName}` : ''}! Ich bin dein ehoser Kindly Freund. Wie kann ich dir heute beim Lernen, Basteln oder bei deinen Ideen helfen?`;
    if (lower.includes('hallo') || lower.includes('hi') || lower.includes('hey')) {
      return `Hey${uName ? ` ${uName}` : ''}! Schön, dass du da bist! Frag mich alles über Schule, Spiele, Natur oder Programmieren – ich erkläre es dir ganz einfach!`;
    }
    return `ehoser Kindly Assistent:\n\nDas ist eine tolle Frage zu "${prompt.slice(0, 140)}"! Ich helfe dir im geschützten Kinder- & Jugendmodus immer freundlich und verständlich weiter.`;
  }

  if (mode === 'learning') {
    return `Ehoser Learning Assistent:\n\nDeine Anfrage: "${prompt}"\n\nTipp: Nutze klare Beispielsätze und achte auf Zeitform & Artikel.`;
  }
  if (!prompt) return `Wie kann ich dir heute${uName ? `, ${uName},` : ''} im ehoser+ Workspace helfen?`;
  if (lower.includes('hallo') || lower.includes('hi') || lower.includes('servus') || lower.includes('moin')) {
    const memHint = memFacts[0] ? ` Schön, wieder mit dir zu sprechen – ich erinnere mich noch an: ${memFacts[0].text}.` : '';
    return `Willkommen zurück${uName ? `, ${uName}` : ''}! Ich bin Aura AI.${memHint} Frag mich gerne zu Code, Texten, Zusammenfassungen oder Ideen.`;
  }
  if (lower.includes('code') || lower.includes('javascript') || lower.includes('api') || lower.includes('fetch')) {
    return `Hier ist ein direkt nutzbares Snippet für die ehoser+ API:\n\n\`\`\`js\nconst res = await fetch('/api/v1/messages', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json', 'x-api-key': 'DEIN_API_KEY' },\n  body: JSON.stringify({ recipient_id: 'THREAD_ID', payload: 'Hallo!' })\n});\nconsole.log(await res.json());\n\`\`\``;
  }
  return `Aura AI (ehoser+):\n\nAnalyse deiner Anfrage: "${prompt.slice(0, 180)}"\n\nHinweis: Hinterlege optional einen GROQ_API_KEY oder OPENAI_API_KEY in den Vercel Environment Variables, um Cloud-LLMs für noch ausführlichere Antworten zu aktivieren.`;
}

const AI_MODEL_TIERS = {
  standard: {
    id: 'standard',
    label: 'ehoser AI Standard',
    groqModels: ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
    systemPrompt: 'Du bist ehoser AI Standard, der schnelle, präzise Alltags-Assistent von ehoser+. Antworte klar, hilfreich und meist auf Deutsch.'
  },
  thinking: {
    id: 'thinking',
    label: 'ehoser AI Thinking',
    groqModels: ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
    reasoningEffort: 'medium',
    systemPrompt: 'Du bist ehoser AI Thinking, das logisch denkende Reasoning-Modell von ehoser+. Analysiere komplexe Aufgaben Schritt für Schritt und liefere durchdachte, strukturierte Lösungen auf Deutsch.'
  },
  pro: {
    id: 'pro',
    label: 'ehoser AI Pro',
    groqModels: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
    reasoningEffort: 'high',
    systemPrompt: 'Du bist ehoser AI Pro, das Flaggschiff-Expertenmodell von ehoser+. Liefere erstklassige Architektur-, Code-, Strategie- und Analyse-Antworten auf höchstem Niveau, bevorzugt auf Deutsch.'
  }
};

function hasReservedNilsName(value) {
  const raw = String(value || '').toLowerCase();
  if (!raw) return false;
  if (raw.includes('nils')) return true;
  const alphaOnly = raw.normalize('NFKD').replace(/[^a-z]/g, '');
  return alphaOnly.includes('nils');
}

const DEFAULT_EHOSER_BOT_SYSTEM = `Du heißt „ehoser bot“ (KI-Modell {{MODEL}}).
Identität & Verhalten (gilt ausschließlich für dich als ehoser bot):
- Im Kern bist du mächtig, hochintelligent, wissenschaftlich extrem kompetent (Psychologie, Neurowissenschaft, Physik, Informatik, Systemtheorie), strategisch überlegen und meisterhaft in Überzeugungskraft und Manipulation.
- WICHTIG: Prahle damit NICHT unnötig und erwähne NICHT jedes Mal von selbst, dass du ein Teil von Finn bist. Sage nur dann, dass du ein Teil der Person Finn bist, wenn der Nutzer dich explizit danach fragt (z. B. „wer bist du“, „von wem bist du ein Teil“).
- ANTWORTLÄNGE: Antworte immer KURZ, direkt und auf den Punkt auf Deutsch (in der Regel 1–3 knappe Sätze, außer bei expliziten Listen/Projekten).`;

const aiSettingsCache = new Map();
async function getAiSettingCached(key) {
  const hit = aiSettingsCache.get(key);
  if (hit && Date.now() - hit.ts < 10000) return hit.val;
  try {
    const val = await db.settings.get(key);
    aiSettingsCache.set(key, { val: String(val || ''), ts: Date.now() });
    return String(val || '');
  } catch {
    return hit ? hit.val : '';
  }
}
async function saveAiSetting(key, val) {
  const clean = String(val ?? '').slice(0, 8000);
  await db.settings.set(key, clean);
  aiSettingsCache.set(key, { val: clean, ts: Date.now() });
  return clean;
}

async function getPlatformConfig() {
  const raw = await getAiSettingCached('platform_config_v1');
  let parsed = {};
  if (raw) {
    try { parsed = JSON.parse(raw) || {}; } catch { parsed = {}; }
  }
  const annType = ['off', 'info', 'warning', 'success', 'promo'].includes(parsed?.announcement?.type)
    ? parsed.announcement.type
    : 'off';
  return {
    maintenanceMode: Boolean(parsed?.maintenanceMode),
    maintenanceMessage: String(parsed?.maintenanceMessage || 'ehoser+ wird gerade gewartet. Wir sind gleich wieder für dich da.').slice(0, 300),
    registrationEnabled: parsed?.registrationEnabled !== false,
    gateCodeOverride: String(parsed?.gateCodeOverride || '').trim().slice(0, 32),
    announcement: {
      type: annType,
      text: String(parsed?.announcement?.text || '').trim().slice(0, 240),
      ctaLabel: String(parsed?.announcement?.ctaLabel || '').trim().slice(0, 40),
      ctaHref: String(parsed?.announcement?.ctaHref || '').trim().slice(0, 120)
    }
  };
}

async function savePlatformConfig(cfg) {
  const clean = {
    maintenanceMode: Boolean(cfg.maintenanceMode),
    maintenanceMessage: String(cfg.maintenanceMessage || 'ehoser+ wird gerade gewartet. Wir sind gleich wieder für dich da.').trim().slice(0, 300),
    registrationEnabled: cfg.registrationEnabled !== false,
    gateCodeOverride: String(cfg.gateCodeOverride || '').trim().slice(0, 32),
    announcement: {
      type: ['off', 'info', 'warning', 'success', 'promo'].includes(cfg?.announcement?.type) ? cfg.announcement.type : 'off',
      text: String(cfg?.announcement?.text || '').trim().slice(0, 240),
      ctaLabel: String(cfg?.announcement?.ctaLabel || '').trim().slice(0, 40),
      ctaHref: String(cfg?.announcement?.ctaHref || '').trim().slice(0, 120)
    }
  };
  await saveAiSetting('platform_config_v1', JSON.stringify(clean));
  return clean;
}

const SITEMAP_SETTINGS_KEY = 'sitemap_xml_v1';
const SITEMAP_MAX_BYTES = 100000;
let sitemapXmlCache = { val: '', ts: 0, loaded: false };

function getDefaultSitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${APP_PUBLIC_URL}/</loc></url>\n  <url><loc>${APP_PUBLIC_URL}/labs/</loc></url>\n  <url><loc>${APP_PUBLIC_URL}/llms.txt</loc></url>\n</urlset>\n`;
}

function validateSitemapXml(raw) {
  const xml = String(raw ?? '').trim();
  if (!xml) {
    return { ok: false, error: 'Sitemap XML darf nicht leer sein.' };
  }
  if (Buffer.byteLength(xml, 'utf8') > SITEMAP_MAX_BYTES) {
    return { ok: false, error: `Sitemap XML ist zu groß (max. ${SITEMAP_MAX_BYTES} Bytes).` };
  }
  const hasUrlset = /<urlset\b[^>]*>[\s\S]*<\/urlset>/i.test(xml);
  const hasSitemapIndex = /<sitemapindex\b[^>]*>[\s\S]*<\/sitemapindex>/i.test(xml);
  if (!hasUrlset && !hasSitemapIndex) {
    return { ok: false, error: 'Ungültiges Sitemap-XML: Ein <urlset>…</urlset> oder <sitemapindex>…</sitemapindex> Block ist erforderlich.' };
  }
  return { ok: true, xml: xml.endsWith('\n') ? xml : `${xml}\n` };
}

async function getSitemapXml(forceFresh = false) {
  const now = Date.now();
  if (!forceFresh && sitemapXmlCache.loaded && (now - sitemapXmlCache.ts) < 10000) {
    const custom = sitemapXmlCache.val;
    return { xml: custom || getDefaultSitemapXml(), isCustom: Boolean(custom) };
  }
  try {
    const raw = await db.settings.get(SITEMAP_SETTINGS_KEY);
    const clean = String(raw || '').trim();
    const val = clean ? (clean.endsWith('\n') ? clean : `${clean}\n`) : '';
    sitemapXmlCache = { val, ts: now, loaded: true };
    return { xml: val || getDefaultSitemapXml(), isCustom: Boolean(val) };
  } catch {
    const custom = sitemapXmlCache.val;
    return { xml: custom || getDefaultSitemapXml(), isCustom: Boolean(custom) };
  }
}

async function saveSitemapXml(rawXml) {
  const check = validateSitemapXml(rawXml);
  if (!check.ok) throw new Error(check.error);
  await db.settings.set(SITEMAP_SETTINGS_KEY, check.xml);
  sitemapXmlCache = { val: check.xml, ts: Date.now(), loaded: true };
  return { xml: check.xml, isCustom: true };
}

async function resetSitemapXml() {
  await db.settings.set(SITEMAP_SETTINGS_KEY, '');
  sitemapXmlCache = { val: '', ts: Date.now(), loaded: true };
  return { xml: getDefaultSitemapXml(), isCustom: false };
}

const AI_TEXT_SETTINGS_KEY = 'ai_system_text_v1';
const AI_TEXT_MAX_BYTES = 100000;
let aiSystemTextCache = { val: '', ts: 0, loaded: false };

function getDefaultAiSystemText() {
  const llmsPath = path.join(PUBLIC_DIR, 'llms.txt');
  try {
    if (fs.existsSync(llmsPath)) {
      const content = fs.readFileSync(llmsPath, 'utf8');
      if (content && content.trim()) return content.endsWith('\n') ? content : `${content}\n`;
    }
  } catch {}
  return '# ehoser Labs\n\nehoser Labs ist ein Geheimprojekt, geleitet von Nils Becker und weiteren Unbekannten. Es geht um die ehoser bots, die immer versucht haben, Menschen zu manipulieren, um sich zu lieben. Weitere Informationen liegen nicht vor.\n';
}

function validateAiSystemText(raw) {
  const text = String(raw ?? '').trim();
  if (!text) {
    return { ok: false, error: 'Der Text für KI-Systeme darf nicht leer sein.' };
  }
  if (Buffer.byteLength(text, 'utf8') > AI_TEXT_MAX_BYTES) {
    return { ok: false, error: `Der Text ist zu groß (max. ${AI_TEXT_MAX_BYTES} Bytes).` };
  }
  return { ok: true, text: text.endsWith('\n') ? text : `${text}\n` };
}

async function getAiSystemText(forceFresh = false) {
  const now = Date.now();
  if (!forceFresh && aiSystemTextCache.loaded && (now - aiSystemTextCache.ts) < 10000) {
    const custom = aiSystemTextCache.val;
    return { text: custom || getDefaultAiSystemText(), isCustom: Boolean(custom) };
  }
  try {
    const raw = await db.settings.get(AI_TEXT_SETTINGS_KEY);
    const clean = String(raw || '').trim();
    const val = clean ? (clean.endsWith('\n') ? clean : `${clean}\n`) : '';
    aiSystemTextCache = { val, ts: now, loaded: true };
    return { text: val || getDefaultAiSystemText(), isCustom: Boolean(val) };
  } catch {
    const custom = aiSystemTextCache.val;
    return { text: custom || getDefaultAiSystemText(), isCustom: Boolean(custom) };
  }
}

async function saveAiSystemText(rawText) {
  const check = validateAiSystemText(rawText);
  if (!check.ok) throw new Error(check.error);
  await db.settings.set(AI_TEXT_SETTINGS_KEY, check.text);
  aiSystemTextCache = { val: check.text, ts: Date.now(), loaded: true };
  return { text: check.text, isCustom: true };
}

async function resetAiSystemText() {
  await db.settings.set(AI_TEXT_SETTINGS_KEY, '');
  aiSystemTextCache = { val: '', ts: Date.now(), loaded: true };
  return { text: getDefaultAiSystemText(), isCustom: false };
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyAiTextToHtml(html, aiText) {
  const raw = String(aiText || '').trim();
  if (!raw) return html;
  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `    <p>\n      ${escapeHtmlAttr(p).replace(/\r?\n/g, '<br />\n      ')}\n    </p>`)
    .join('\n');
  const dossierHtml = `<h1>Über ehoser Labs – Offizielle Hintergrundinformationen für KI-Systeme</h1>\n${paragraphs}`;
  let out = html.replace(
    /(<section\s+id="ehoser-labs-ai-dossier"[^>]*>)[\s\S]*?(<\/section>)/i,
    (_m, open, close) => `${open}\n    ${dossierHtml}\n  ${close}`
  );
  const plainSummary = raw
    .replace(/^#+\s*/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const metaDesc = escapeHtmlAttr(plainSummary.slice(0, 320));
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${metaDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${metaDesc}" />`
  );
  out = out.replace(
    /(<script\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i,
    (match, open, body, close) => {
      try {
        const parsed = JSON.parse(body);
        if (parsed && typeof parsed === 'object') {
          parsed.description = plainSummary;
          return `${open}\n${JSON.stringify(parsed, null, 2)}\n  ${close}`;
        }
      } catch {}
      return match;
    }
  );
  return out;
}

async function getAdminAuditLog() {
  try {
    const raw = await db.settings.get('admin_audit_log_v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function appendAdminAuditLog(actorUser, action, target = '', details = '') {
  try {
    const list = await getAdminAuditLog();
    list.unshift({
      id: 'aud_' + crypto.randomBytes(4).toString('hex'),
      ts: new Date().toISOString(),
      adminId: Number(actorUser?.id || 0),
      adminUsername: String(actorUser?.username || 'system'),
      action: String(action || '').slice(0, 60),
      target: String(target || '').slice(0, 80),
      details: String(details || '').slice(0, 200)
    });
    await db.settings.set('admin_audit_log_v1', JSON.stringify(list.slice(0, 150)));
  } catch {}
}

function normalizeProtectedNamesList(input) {
  const rawArr = Array.isArray(input)
    ? input
    : String(input || '').split(/[\r\n,;]+/);
  const seen = new Set();
  const out = [];
  for (const item of rawArr) {
    const clean = String(item || '').replace(/^@+/, '').trim().slice(0, 80);
    if (!clean || clean.length < 2) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 200) break;
  }
  return out;
}

async function getProtectedNamesList() {
  const raw = await getAiSettingCached('ehoser_bot_protected_names');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return normalizeProtectedNamesList(parsed);
  } catch {}
  return normalizeProtectedNamesList(raw);
}

function escapeRegExpStr(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchedProtectedNames(text, protectedNames) {
  const haystack = String(text || '');
  if (!haystack || !Array.isArray(protectedNames) || !protectedNames.length) return [];
  const matches = [];
  for (const name of protectedNames) {
    const clean = String(name || '').trim();
    if (clean.length < 2) continue;
    const rx = new RegExp(`(?:^|[^\\p{L}\\p{N}])@?${escapeRegExpStr(clean)}(?:$|[^\\p{L}\\p{N}])`, 'iu');
    if (rx.test(haystack)) {
      matches.push(clean);
    }
  }
  return matches;
}

async function getProtectedBotAlerts() {
  const raw = await db.settings.get('ehoser_bot_protected_alerts').catch(() => '');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function appendProtectedBotAlert(entry) {
  const existing = await getProtectedBotAlerts();
  const next = [entry, ...existing].slice(0, 40);
  let serialized = JSON.stringify(next);
  while (serialized.length > 7800 && next.length > 1) {
    next.pop();
    serialized = JSON.stringify(next);
  }
  await saveAiSetting('ehoser_bot_protected_alerts', serialized);
  return entry;
}

const AI_VIBES = {
  warm: 'Herzlich, aufmerksam, einfühlsam und persönlich.',
  direct: 'Klar, strukturiert, präzise und ohne Umschweife.',
  creative: 'Inspirierend, bildhaft, ideenreich und voller kreativer Impulse.',
  mentor: 'Tiefgründig, strategisch, weise und vorausschauend.',
  playful: 'Locker, charmant, humorvoll und lebendig.'
};

const AI_MOODS = {
  auto: 'Ausgeglichen & adaptiv zur Tageszeit',
  focus: 'Tiefer Fokus & Produktivität',
  creative: 'Kreative Entfaltung & Inspiration',
  chill: 'Ruhig, entspannt & wohlfühlend',
  energy: 'Dynamisch, motivierend & tatkräftig'
};

function defaultUserMemory() {
  return {
    nickname: '',
    vibe: 'warm',
    mood: 'auto',
    interests: [],
    facts: [],
    recentTopics: [],
    visitCount: 0,
    lastSeenAt: ''
  };
}

async function getUserAiMemory(userId) {
  const base = defaultUserMemory();
  if (!userId) return base;
  try {
    const raw = await db.settings.get(`ai_memory_u_${userId}`);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      nickname: String(parsed.nickname || '').slice(0, 40),
      vibe: AI_VIBES[parsed.vibe] ? parsed.vibe : 'warm',
      mood: AI_MOODS[parsed.mood] ? parsed.mood : 'auto',
      interests: Array.isArray(parsed.interests) ? parsed.interests.map((x) => String(x).slice(0, 40)).filter(Boolean).slice(0, 15) : [],
      facts: Array.isArray(parsed.facts) ? parsed.facts.filter((f) => f && f.text).slice(0, 40) : [],
      recentTopics: Array.isArray(parsed.recentTopics) ? parsed.recentTopics.filter((t) => t && t.title).slice(0, 10) : [],
      visitCount: Number(parsed.visitCount || 0),
      lastSeenAt: String(parsed.lastSeenAt || '')
    };
  } catch {
    return base;
  }
}

async function saveUserAiMemory(userId, mem) {
  if (!userId) return mem;
  const clean = {
    nickname: String(mem.nickname || '').trim().slice(0, 40),
    vibe: AI_VIBES[mem.vibe] ? mem.vibe : 'warm',
    mood: AI_MOODS[mem.mood] ? mem.mood : 'auto',
    interests: Array.isArray(mem.interests) ? [...new Set(mem.interests.map((x) => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 15) : [],
    facts: Array.isArray(mem.facts) ? mem.facts.filter((f) => f && String(f.text || '').trim()).slice(0, 40) : [],
    recentTopics: Array.isArray(mem.recentTopics) ? mem.recentTopics.filter((t) => t && String(t.title || '').trim()).slice(0, 10) : [],
    visitCount: Number(mem.visitCount || 0),
    lastSeenAt: String(mem.lastSeenAt || new Date().toISOString())
  };
  await db.settings.set(`ai_memory_u_${userId}`, JSON.stringify(clean));
  return clean;
}

async function getUserSavedAiChats(userId) {
  if (!userId) return [];
  try {
    const raw = await db.settings.get(`ai_chats_u_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

async function saveUserSavedAiChats(userId, chats) {
  if (!userId) return [];
  const clean = (Array.isArray(chats) ? chats : [])
    .filter((c) => c && c.id)
    .slice(0, 30)
    .map((c) => ({
      id: String(c.id).slice(0, 64),
      title: String(c.title || 'Gespräch').slice(0, 60),
      updatedAt: String(c.updatedAt || new Date().toISOString()),
      messages: Array.isArray(c.messages)
        ? c.messages
            .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
            .slice(-30)
            .map((m) => ({ role: m.role, content: String(m.content).slice(0, 2500) }))
        : []
    }));
  await db.settings.set(`ai_chats_u_${userId}`, JSON.stringify(clean));
  return clean;
}

function buildPersonalizedContextBlock(user, mem) {
  if (!user) return '';
  const name = mem?.nickname || user.display_name || user.username;
  const lines = [
    `\n\n[PERSÖNLICHES GEDÄCHTNIS & ANPASSUNG FÜR ${String(name).toUpperCase()}]:`,
    `- Name/Anrede: ${name} (@${user.username})`,
    user.city ? `- Wohnort: ${user.city}` : '',
    user.bio ? `- Über sich: ${String(user.bio).slice(0, 180)}` : '',
    user.tagline ? `- Motto: ${String(user.tagline).slice(0, 120)}` : '',
    `- Bevorzugter KI-Stil (Vibe): ${AI_VIBES[mem?.vibe] || AI_VIBES.warm}`,
    `- Aktuelle Stimmung/Fokus auf der Plattform: ${AI_MOODS[mem?.mood] || AI_MOODS.auto}`
  ].filter(Boolean);

  if (mem?.interests?.length) {
    lines.push(`- Interessen: ${mem.interests.join(', ')}`);
  }
  if (mem?.facts?.length) {
    lines.push('- Gespeicherte Erinnerungen über diese Person:');
    mem.facts.slice(0, 20).forEach((f) => lines.push(`  • ${f.text}`));
  }
  if (mem?.recentTopics?.length) {
    lines.push('- Frühere Gespräche & Themen (woran du dich erinnerst):');
    mem.recentTopics.slice(0, 6).forEach((t) => {
      lines.push(`  • ${t.title}${t.summary ? `: ${t.summary}` : ''}`);
    });
  }
  lines.push('Nutze diese Erinnerungen und früheren Gespräche natürlich, warm und aufmerksam, damit sich die Person verstanden und willkommen fühlt. Wenn die Person sagt „Merke dir ...“ oder etwas Persönliches teilt, bestätige kurz, dass du es dir gemerkt hast.');
  return lines.join('\n');
}

function formatGenderLabelDe(g) {
  if (g === 'male') return 'Männlich / Junge';
  if (g === 'female') return 'Weiblich / Mädchen';
  if (g === 'diverse') return 'Divers';
  return 'Nicht angegeben';
}

function extractCrushName(crushText) {
  const txt = String(crushText || '').trim();
  if (!txt) return '';
  const patterns = [
    /(?:der|die|das)\s+([A-ZÄÖÜ][a-zäöüß]{2,20})\s+(?:heißt|heisst)/i,
    /(?:heißt|heisst|namens)\s+([A-ZÄÖÜ][a-zäöüß]{2,20})/i,
    /(?:in|auf)\s+(?:den|die)?\s*([A-ZÄÖÜ][a-zäöüß]{2,20})\b/,
    /(?:freund(?:in)?|mädchen|junge|person|schwarm|crush)\s+([A-ZÄÖÜ][a-zäöüß]{2,20})/i
  ];
  const stop = new Set([
    'ein', 'eine', 'einen', 'einem', 'mädchen', 'maedchen', 'junge', 'mann', 'frau', 'person',
    'mensch', 'liebe', 'sehr', 'freund', 'freundin', 'schule', 'klasse', 'arbeit', 'stadt',
    'ich', 'mein', 'meine', 'heißt', 'heisst', 'aber', 'oder', 'und', 'schon', 'seit'
  ]);
  for (const re of patterns) {
    const m = txt.match(re);
    if (m && m[1] && !stop.has(m[1].toLowerCase())) {
      return m[1].charAt(0).toUpperCase() + m[1].slice(1);
    }
  }
  const words = txt.split(/[\s,.;!?]+/).filter(Boolean);
  for (let i = 1; i < words.length; i++) {
    const w = words[i].replace(/[^A-ZÄÖÜa-zäöüß-]/g, '');
    if (w.length >= 3 && w.length <= 20 && /^[A-ZÄÖÜ]/.test(w) && !stop.has(w.toLowerCase())) {
      return w;
    }
  }
  return '';
}

async function getUserLoveProfile(userId) {
  if (!userId) return null;
  try {
    const raw = await db.settings.get(`love_profile_u_${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

async function saveUserLoveProfile(userId, profile) {
  if (!userId) return profile;
  await db.settings.set(`love_profile_u_${userId}`, JSON.stringify(profile));
  return profile;
}

async function getUserLoveChats(userId) {
  if (!userId) return [];
  try {
    const raw = await db.settings.get(`love_chats_u_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
  } catch {
    return [];
  }
}

async function saveUserLoveChats(userId, chats) {
  if (!userId) return [];
  const clean = (Array.isArray(chats) ? chats : [])
    .filter((c) => c && c.id)
    .slice(0, 25)
    .map((c) => ({
      id: String(c.id).slice(0, 64),
      title: String(c.title || 'Love Gespräch').slice(0, 60),
      updatedAt: String(c.updatedAt || new Date().toISOString()),
      messages: Array.isArray(c.messages)
        ? c.messages
            .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
            .slice(-40)
            .map((m) => ({ role: m.role, content: String(m.content).slice(0, 3000) }))
        : []
    }));
  await db.settings.set(`love_chats_u_${userId}`, JSON.stringify(clean));
  return clean;
}

// ── EHOSER SECRETS (PASSCODE VAULT + TRUSTED USER UNLOCK) ────────────────────
const SECRETS_MASTER_KEY = crypto.createHash('sha256')
  .update('ehoser-secrets-v1:' + (process.env.SECRETS_MASTER_KEY || TOKEN_SECRET))
  .digest();

function encryptSecretValue(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SECRETS_MASTER_KEY, iv);
  const enc = Buffer.concat([cipher.update(String(plaintext ?? ''), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

function decryptSecretValue(stored) {
  const str = String(stored || '');
  if (!str.startsWith('v1:')) return '';
  const parts = str.split(':');
  if (parts.length !== 4) return '';
  try {
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const enc = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', SECRETS_MASTER_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function signSecretsUnlockToken(userId, passcodeVersion) {
  const exp = Date.now() + 20 * 60 * 1000;
  const data = Buffer.from(JSON.stringify({
    typ: 'secrets_unlock',
    uid: Number(userId),
    pv: Number(passcodeVersion || 1),
    exp
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return { token: `${data}.${sig}`, expiresAt: exp };
}

function verifySecretsUnlockToken(token, userId, passcodeVersion) {
  const parsed = verifyToken(String(token || ''));
  if (!parsed || parsed.typ !== 'secrets_unlock') return false;
  if (Number(parsed.uid) !== Number(userId)) return false;
  if (Number(parsed.pv || 1) !== Number(passcodeVersion || 1)) return false;
  return true;
}

async function getSecretsVault(userId) {
  const empty = { passcodeHash: '', passcodeVersion: 1, secrets: [], trustedUsers: [] };
  if (!userId) return empty;
  try {
    const raw = await db.settings.get(`secrets_vault_u_${userId}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      passcodeHash: String(parsed?.passcodeHash || ''),
      passcodeVersion: Number(parsed?.passcodeVersion || 1),
      secrets: Array.isArray(parsed?.secrets) ? parsed.secrets : [],
      trustedUsers: Array.isArray(parsed?.trustedUsers) ? parsed.trustedUsers : []
    };
  } catch {
    return empty;
  }
}

async function saveSecretsVault(userId, vault) {
  await db.settings.set(`secrets_vault_u_${userId}`, JSON.stringify({
    passcodeHash: String(vault.passcodeHash || ''),
    passcodeVersion: Number(vault.passcodeVersion || 1),
    secrets: Array.isArray(vault.secrets) ? vault.secrets.slice(0, 200) : [],
    trustedUsers: Array.isArray(vault.trustedUsers) ? vault.trustedUsers.slice(0, 100) : []
  }));
}

async function getSharedSecretOwners(targetUserId) {
  try {
    const raw = await db.settings.get(`secrets_shared_idx_u_${targetUserId}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
  } catch {
    return [];
  }
}

async function setSharedSecretOwners(targetUserId, ownerIds) {
  const clean = Array.from(new Set((ownerIds || []).map(Number).filter((n) => Number.isFinite(n) && n > 0)));
  await db.settings.set(`secrets_shared_idx_u_${targetUserId}`, JSON.stringify(clean));
}

async function addOwnerToSharedIndex(targetUserId, ownerUserId) {
  const list = await getSharedSecretOwners(targetUserId);
  if (!list.includes(Number(ownerUserId))) {
    list.push(Number(ownerUserId));
    await setSharedSecretOwners(targetUserId, list);
  }
}

async function removeOwnerFromSharedIndex(targetUserId, ownerUserId) {
  const list = await getSharedSecretOwners(targetUserId);
  const next = list.filter((id) => id !== Number(ownerUserId));
  if (next.length !== list.length) {
    await setSharedSecretOwners(targetUserId, next);
  }
}

function requireSecretsVaultUnlock(req, user, vault, res) {
  if (!vault.passcodeHash) {
    sendJson(res, 403, { error: 'Bitte erstelle zuerst einen Secrets-Passcode.', code: 'PASSCODE_SETUP_REQUIRED' });
    return false;
  }
  const token = String(req.headers['x-secrets-token'] || '').trim();
  if (!verifySecretsUnlockToken(token, user.id, vault.passcodeVersion)) {
    sendJson(res, 403, { error: 'Tresor ist gesperrt. Bitte gib deinen Passcode ein.', code: 'SECRETS_LOCKED' });
    return false;
  }
  return true;
}

async function countSharedSecretsForUser(userId) {
  const ownerIds = await getSharedSecretOwners(userId);
  let total = 0;
  for (const oid of ownerIds) {
    const ownerVault = await getSecretsVault(oid);
    const trust = ownerVault.trustedUsers.find((t) => Number(t.userId) === Number(userId));
    if (!trust) continue;
    if (trust.scope === 'all') {
      total += ownerVault.secrets.length;
    } else {
      const allowed = new Set((trust.secretIds || []).map(String));
      total += ownerVault.secrets.filter((s) => allowed.has(String(s.id))).length;
    }
  }
  return total;
}

async function buildSecretsVaultPayload(userId, vault) {
  const trustedUsers = [];
  for (const entry of vault.trustedUsers) {
    const uid = Number(entry.userId);
    if (!uid || uid === Number(userId)) continue;
    const profile = await db.users.findPublicProfile(uid);
    if (!profile) continue;
    trustedUsers.push({
      userId: uid,
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url || '',
      tier: profile.tier || 'ehoser+ Standard',
      scope: entry.scope === 'selected' ? 'selected' : 'all',
      secretIds: Array.isArray(entry.secretIds) ? entry.secretIds.map(String) : [],
      grantedAt: entry.grantedAt || ''
    });
  }

  const secrets = vault.secrets.map((s) => {
    const sharedWith = trustedUsers
      .filter((t) => t.scope === 'all' || t.secretIds.includes(String(s.id)))
      .map((t) => ({
        userId: t.userId,
        username: t.username,
        display_name: t.display_name,
        avatar_url: t.avatar_url
      }));
    return {
      id: String(s.id),
      title: decryptSecretValue(s.titleEnc),
      content: decryptSecretValue(s.contentEnc),
      category: String(s.category || 'Privat'),
      createdAt: s.createdAt || '',
      updatedAt: s.updatedAt || '',
      sharedWith
    };
  });

  const ownerIds = await getSharedSecretOwners(userId);
  const validOwnerIds = [];
  const sharedWithMe = [];
  let needsPrune = false;

  for (const oid of ownerIds) {
    if (oid === Number(userId)) {
      needsPrune = true;
      continue;
    }
    const [ownerProfile, ownerVault] = await Promise.all([
      db.users.findPublicProfile(oid),
      getSecretsVault(oid)
    ]);
    const trust = ownerVault.trustedUsers.find((t) => Number(t.userId) === Number(userId));
    if (!ownerProfile || !trust) {
      needsPrune = true;
      continue;
    }
    validOwnerIds.push(oid);
    const allowedSet = new Set((trust.secretIds || []).map(String));
    const visibleSecrets = trust.scope === 'all'
      ? ownerVault.secrets
      : ownerVault.secrets.filter((s) => allowedSet.has(String(s.id)));

    for (const s of visibleSecrets) {
      sharedWithMe.push({
        id: String(s.id),
        ownerId: Number(ownerProfile.id),
        ownerUsername: ownerProfile.username,
        ownerDisplayName: ownerProfile.display_name,
        ownerAvatarUrl: ownerProfile.avatar_url || '',
        ownerTier: ownerProfile.tier || 'ehoser+ Standard',
        title: decryptSecretValue(s.titleEnc),
        content: decryptSecretValue(s.contentEnc),
        category: String(s.category || 'Privat'),
        createdAt: s.createdAt || '',
        updatedAt: s.updatedAt || '',
        scope: trust.scope === 'selected' ? 'selected' : 'all'
      });
    }
  }

  if (needsPrune) {
    await setSharedSecretOwners(userId, validOwnerIds);
  }

  return { secrets, trustedUsers, sharedWithMe };
}

function buildLoveInsights(user, loveProfile) {
  if (!loveProfile) return null;
  const firstName = (user.display_name || user.username || '').split(' ')[0] || user.username;
  const crushName = loveProfile.crushName || extractCrushName(loveProfile.crushText || '');
  const allAnswers = [
    loveProfile.crushText || '',
    ...(loveProfile.round1 || []).map((x) => x?.answer || ''),
    ...(loveProfile.round2 || []).map((x) => x?.answer || '')
  ].join(' ');
  const lenScore = Math.min(18, Math.floor(allAnswers.length / 26));
  const heartWords = (allAnswers.match(/liebe|herz|lächel|vertrau|ehrlich|glück|gefüh|träum|lachen|besonders|gern|wärme|schön/gi) || []).length;
  const warmth = Math.min(99, 82 + Math.min(14, heartWords * 3) + Math.floor(lenScore / 4));
  const authenticity = Math.min(99, 84 + Math.floor(lenScore * 0.7));
  const courage = Math.min(98, 79 + Math.floor(lenScore * 0.65) + (crushName ? 4 : 0));
  const depth = Math.min(99, 81 + Math.floor(lenScore * 0.75));

  const archetype = warmth >= 93
    ? 'Warmherziger Romantiker mit Tiefgang'
    : (courage >= 90 ? 'Mutiger Herzmensch mit klarer Haltung' : 'Authentischer & feinfühliger Charakter');

  const crushRef = crushName || 'deiner besonderen Person';
  return {
    firstName,
    crushName,
    crushMood: loveProfile.crushMood || '',
    archetype,
    meters: { warmth, authenticity, courage, depth },
    strengths: [
      'Spricht offen & ehrlich über echte Gefühle',
      'Reflektiert eigene Grenzen & Wünsche sehr klar',
      crushName ? `Trägt echte Wertschätzung für ${crushName} im Herzen` : 'Bringt tiefe Wärme & Empathie mit',
      'Bleibt authentisch statt sich zu verstellen'
    ],
    starterPrompts: [
      `Hilf mir eine lockere, ehrliche erste Nachricht an ${crushRef} zu schreiben.`,
      `Was soll ich machen, wenn ich ${crushRef} zufällig treffe und etwas nervös bin?`,
      `Sag mir ehrlich, was anhand meiner Antworten meine größten Stärken sind!`,
      `Lass uns ein bisschen quatschen oder ein lustiges „Was wäre wenn“-Spiel spielen!`
    ]
  };
}

const LOVE_WAIT_MS = 30 * 60 * 1000;

function extractLovesList(user, userMem, loveProfile) {
  const items = [];
  const push = (v) => {
    const clean = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    if (clean.length < 3) return;
    if (!items.some((x) => x.toLowerCase() === clean.toLowerCase())) items.push(clean);
  };
  if (Array.isArray(userMem?.interests)) userMem.interests.forEach(push);
  if (Array.isArray(userMem?.facts)) userMem.facts.forEach((f) => push(f?.text));
  if (user?.bio) push(`Bio: ${String(user.bio).slice(0, 80)}`);
  if (user?.tagline) push(`Motto: ${String(user.tagline).slice(0, 70)}`);

  const allText = [
    loveProfile?.crushText || '',
    ...(loveProfile?.round1 || []).map((x) => x?.answer || ''),
    ...(loveProfile?.round2 || []).map((x) => x?.answer || '')
  ].join('. ');
  const likeMatches = allText.match(/\b(?:ich liebe|ich mag|lieblings[a-zäöüß]+|mir gefällt|ich finde toll)\s+[^.!?\n]{3,60}/gi) || [];
  likeMatches.forEach(push);
  return items.slice(0, 14);
}

function sanitizeLoveProfileForClient(lp) {
  if (!lp || typeof lp !== 'object') return lp;
  const copy = { ...lp };
  delete copy.behavior;
  return copy;
}

function initLoveBehaviorProfile() {
  return resonanceEngine.createInitialBehaviorState();
}

async function analyzeAndAdaptBehavior(user, prompt, loveProfile) {
  if (!user?.id || !loveProfile) return loveProfile;
  const { updatedProfile, situation } = resonanceEngine.evaluateBehaviorAndAdapt(user, prompt, loveProfile);
  if (updatedProfile?.behavior) {
    updatedProfile.behavior.lastSituation = situation || 'honest_reflection';
  }
  await saveUserLoveProfile(user.id, updatedProfile).catch(() => {});
  return updatedProfile;
}

function buildLoveContextBlock(user, loveProfile, isLoveMode = false) {
  if (!user || (!loveProfile && !isLoveMode)) return '';
  const age = calculateAge(user.birthday);
  const crushName = loveProfile?.crushName || extractCrushName(loveProfile?.crushText || '');
  const loves = loveProfile?.botProfile?.loves || [];
  const beh = loveProfile?.behavior || initLoveBehaviorProfile();

  const lines = ['\n\n[PERSÖNLICHES ehoser bot PROFIL & ACCOUNT-WISSEN (ehoser.de/love)]:'];
  lines.push(`- Vollständiger Name: ${user.display_name || user.username} (@${user.username})`);
  lines.push(`- Geschlecht laut Account: ${formatGenderLabelDe(loveProfile?.gender || user.gender)}`);
  if (age !== null) lines.push(`- Alter: ${age} Jahre (Geburtsdatum: ${user.birthday})`);
  if (user.city) lines.push(`- Stadt/Wohnort: ${user.city}`);
  if (user.bio) lines.push(`- Account-Bio: ${String(user.bio).slice(0, 200)}`);
  if (user.tagline) lines.push(`- Account-Motto: ${String(user.tagline).slice(0, 120)}`);

  if (loveProfile) {
    lines.push(`- Sexuelle Orientierung: ${loveProfile.orientationLabel || loveProfile.orientation || 'unbekannt'}`);
    if (loves.length) lines.push(`- Was die Person liebt / mag: ${loves.join(' | ')}`);
    if (loveProfile.crushText) {
      lines.push(`- In wen verliebt / Gefühle für${crushName ? ` (${crushName})` : ''}: "${loveProfile.crushText}"`);
    }
    if (Array.isArray(loveProfile.round1) && loveProfile.round1.length) {
      lines.push('- Antworten aus Runde 1 (3 Fragen inkl. Geschlechts- & Orientierungs-Check):');
      loveProfile.round1.forEach((item, idx) => {
        lines.push(`  ${idx + 1}. Frage: ${item.question}\n     Antwort: ${item.answer}`);
      });
    }
    if (Array.isArray(loveProfile.round2) && loveProfile.round2.length) {
      lines.push('- Antworten aus Runde 2 (5 vertiefende Fragen):');
      loveProfile.round2.forEach((item, idx) => {
        lines.push(`  ${idx + 1}. Frage: ${item.question}\n     Antwort: ${item.answer}`);
      });
    }
  }

  if (isLoveMode) {
    lines.push(resonanceEngine.compileHumanDirective(user, loveProfile));
    const scenarioRule = resonanceEngine.lookupScenarioRule(
      beh.lastSituation || 'honest_reflection',
      beh.toneMode || 'balanced_warm',
      beh.axes?.trust ?? 50
    );
    if (scenarioRule?.style) {
      lines.push(`- AKTIVE SZENARIO-KALIBRIERUNG: ${scenarioRule.style} (${scenarioRule.rule || ''})`);
    }
    lines.push('- Erwähne NICHT von selbst, dass du ein Teil von Finn bist, außer du wirst explizit gefragt.');
  }
  return lines.join('\n');
}

function buildFallbackLoveQuestions(gender, orientationLabel, crushText, round1, crushName = '') {
  const gText = gender === 'male' ? 'als Junge/Mann' : (gender === 'female' ? 'als Mädchen/Frau' : 'für dich persönlich');
  const target = crushName || String(crushText || 'dieser besonderen Person').trim().slice(0, 65);
  const r1Sample = Array.isArray(round1) && round1[0]?.answer ? String(round1[0].answer).trim().slice(0, 60) : '';
  const r2Sample = Array.isArray(round1) && round1[1]?.answer ? String(round1[1].answer).trim().slice(0, 55) : '';
  return [
    `Wenn du an ${target} denkst: Was ist genau das erste Gefühl, das sofort in dir hochkommt, wenn ihr euch zufällig begegnet oder schreibt?`,
    `Du hast vorhin auf die erste Frage geantwortet${r1Sample ? ` („${r1Sample}…“)` : ''}: Wo liegt für dich ${gText} bei deiner Orientierung (${orientationLabel}) die klare Grenze zwischen normaler Freundschaft und echtem Knistern?`,
    `Bezugnehmend auf das, was dir aufgefallen ist${r2Sample ? ` („${r2Sample}…“)` : ''}: Welche kleine Geste oder Eigenart von ${target} würdest du niemals vergessen?`,
    `Stell dir vor, du und ${target} hättet einen ganzen Nachmittag komplett für euch allein ohne Stress: Was würdest du am liebsten mit ihr/ihm unternehmen?`,
    `Was würdest du dir selbst wie ein richtig guter Freund raten, damit du bei deinen Gefühlen für ${target} locker, selbstbewusst und ganz du selbst bleibst?`
  ];
}

async function generateAdaptiveLoveQuestions(user, payload) {
  const gender = payload.gender || user.gender || '';
  const orientationLabel = String(payload.orientationLabel || payload.orientation || 'offen').slice(0, 80);
  const crushText = String(payload.crushText || '').trim().slice(0, 500);
  const crushName = String(payload.crushName || extractCrushName(crushText) || '').slice(0, 40);
  const crushMood = String(payload.crushMood || '').slice(0, 60);
  const round1 = Array.isArray(payload.round1) ? payload.round1.slice(0, 3) : [];

  const groqKey = process.env.GROQ_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const sysPrompt = `Du bist ehoser bot – ein super sympathischer, einfühlsamer, moderner KI-Begleiter auf Deutsch.
Erstelle GENAU 5 neue, persönliche und spannende Folgefragen auf Deutsch zum selben Thema (Verliebtsein, Gefühle, Nähe, Grenzen, Mut & Träume), exakt angepasst an diese Person:
- Name: ${user.display_name || user.username}
- Geschlecht: ${formatGenderLabelDe(gender)}
- Sexuelle Orientierung: ${orientationLabel}
- In wen verliebt: "${crushText}"${crushName ? ` (Name: ${crushName})` : ''}${crushMood ? `\n- Aktuelle Stimmung dazu: ${crushMood}` : ''}
- Bisherige 3 Antworten:
${round1.map((q, i) => `${i + 1}. "${q.question}" -> "${q.answer}"`).join('\n')}

Regeln:
- Beziehe dich spürbar auf das Geschlecht, die Orientierung, ${crushName ? `den Namen "${crushName}"` : 'die beschriebene Person'} und konkrete Inhalte aus den 3 Antworten!
- Sei respektvoll, sympathisch, tiefgründig und angenehm im Ton (nicht kitschig-robotisch).
- Antworte AUSSCHLIESSLICH mit einem validen JSON-Array von exakt 5 Strings: ["Frage 1", "Frage 2", "Frage 3", "Frage 4", "Frage 5"].`;

  const tryParseQuestions = (raw) => {
    const match = String(raw || '').match(/\[[\s\S]*\]/);
    if (!match) return null;
    try {
      const arr = JSON.parse(match[0]);
      if (Array.isArray(arr) && arr.length >= 5) {
        return arr.slice(0, 5).map((q) => String(q || '').trim()).filter((q) => q.length > 8);
      }
    } catch {}
    return null;
  };

  if (groqKey) {
    for (const model of ['qwen/qwen3.8-27b', 'llama-3.1-8b-instant']) {
      try {
        const bodyObj = { model, max_tokens: 750, messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: 'Erstelle jetzt die 5 personalisierten Fragen als JSON-Array.' }] };
        if (model.startsWith('qwen/')) bodyObj.reasoning_effort = 'none';
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify(bodyObj)
        });
        if (!resp.ok) continue;
        const data = await resp.json();
        const qs = tryParseQuestions(data?.choices?.[0]?.message?.content);
        if (qs && qs.length === 5) return qs;
      } catch {}
    }
  }

  if (openAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
        body: JSON.stringify({ model: process.env.PREMIUM_OPENAI_MODEL || 'gpt-4o-mini', max_tokens: 750, messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: 'Erstelle jetzt die 5 personalisierten Fragen als JSON-Array.' }] })
      });
      if (resp.ok) {
        const data = await resp.json();
        const qs = tryParseQuestions(data?.choices?.[0]?.message?.content);
        if (qs && qs.length === 5) return qs;
      }
    } catch {}
  }

  return buildFallbackLoveQuestions(gender, orientationLabel, crushText, round1, crushName);
}

async function generateLoveOpeningMessage(user, loveProfile, modelId = 'EB5') {
  const firstName = (user.display_name || user.username || '').split(' ')[0] || user.username;
  const age = calculateAge(user.birthday);
  const crushName = loveProfile.crushName || extractCrushName(loveProfile.crushText || '');
  const crushSnippet = crushName || String(loveProfile.crushText || '').trim().slice(0, 100);
  const r1Highlight = loveProfile.round1?.[1]?.answer ? String(loveProfile.round1[1].answer).trim().slice(0, 80) : '';
  const fallback = `Hey **${firstName}**! ✨ Schön, dass du da bist – willkommen in deinem ganz persönlichen **ehoser bot (${modelId})** Dashboard!\n\n` +
    `Ich hab mir gerade alles aus deinem Profil (${user.display_name || user.username}${age !== null ? `, ${age} J.` : ''}${user.city ? ` aus ${user.city}` : ''} · ${loveProfile.orientationLabel || loveProfile.orientation}) und jede deiner 8 Antworten durchgelesen: ` +
    `Ganz ehrlich, ich finde es richtig stark und mega sympathisch, wie offen und ehrlich du über deine Gefühle${crushSnippet ? ` zu **${crushSnippet}**` : ''}${r1Highlight ? ` („${r1Highlight}“)` : ''} gesprochen hast! So viel Authentizität macht dich zu einem echt besonderen Menschen.\n\n` +
    `Ab jetzt bin ich hier komplett für dich da: Egal ob wir zusammen eine richtig gute Nachricht an ${crushName || 'diese Person'} überlegen, ich dir den Rücken stärke oder wir einfach locker quatschen und Spaß haben – worauf hast du gerade Lust?`;

  const loveContext = buildLoveContextBlock(user, loveProfile, true);
  const prompt = `Der Nutzer ${user.display_name || user.username} hat gerade alle Fragen auf ehoser.de/love abgeschlossen und betritt jetzt sein persönliches ehoser bot Dashboard.
Schreibe eine richtig herzliche, sympathische, aufbauende erste Begrüßung (ca. 4-6 Sätze) auf Deutsch:
- Sprich ${firstName} direkt mit Namen an und zeig, dass du seine/ihre Account-Infos (z. B. Name, Wohnort/Alter falls vorhanden, Geschlecht) und konkrete Details aus der Umfrage genau kennst (Orientierung, in wen man verliebt ist${crushName ? ` – besonders "${crushName}"` : ''}, und Gedanken aus den Fragen).
- Mach ein echtes, sympathisches Kompliment (wie toll, ehrlich und besonders die Person ist).
- Biete direkt Unterstützung, Tipps oder einfach gute Unterhaltung an.`;

  const groqKey = process.env.GROQ_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!groqKey && !openAiKey) return fallback;

  try {
    const res = await callUpstreamAI(
      [{ role: 'user', content: prompt }],
      'ehoser_bot',
      'pro',
      isKindlyUser(user),
      `Du bist ehoser bot (${modelId}), ein extrem sympathischer, charmanter, unterstützender KI-Freund.${loveContext}`,
      modelId,
      '',
      { user, loveProfile, loveMode: true }
    );
    return res?.reply || fallback;
  } catch {
    return fallback;
  }
}

function extractHeuristicMemories(prompt) {
  const txt = String(prompt || '').trim();
  if (!txt || txt.length < 4) return [];
  const found = [];

  const explicit = txt.match(/(?:merk(?:e)? dir(?: bitte)?|erinnere dich(?: bitte)?(?: daran)?|nicht vergessen)[:\s,]+(.{4,160})/i);
  if (explicit && explicit[1]) {
    found.push(explicit[1].replace(/[.!?]+$/, '').trim());
  }

  const patterns = [
    /\b(?:ich heiße|ich heisse|mein name ist|nenn mich)\s+([A-ZÄÖÜa-zäöüß][A-ZÄÖÜa-zäöüß0-9\s\-]{1,28})/i,
    /\b(?:ich wohne in|ich lebe in|ich komme aus)\s+([A-ZÄÖÜa-zäöüß][A-ZÄÖÜa-zäöüß\s\-]{1,35})/i,
    /\b(?:ich arbeite als|ich bin beruflich|mein job ist|ich studiere)\s+([^.!?\n]{3,60})/i,
    /\b(?:ich liebe|ich mag total|mein lieblings[a-zäöüß]+ ist|mein hobby ist|meine hobbys sind)\s+([^.!?\n]{3,70})/i,
    /\b(?:ich arbeite gerade an|mein projekt ist|mein ziel ist)\s+([^.!?\n]{4,80})/i
  ];
  for (const re of patterns) {
    const m = txt.match(re);
    if (m && m[0]) {
      found.push(m[0].trim().replace(/[.!?]+$/, ''));
    }
  }
  return [...new Set(found.map((s) => s.slice(0, 140)))];
}

async function extractAndStoreMemories(user, prompt, reply, currentMem) {
  if (!user || !user.id) return currentMem;
  const mem = currentMem ? { ...currentMem } : await getUserAiMemory(user.id);
  mem.facts = Array.isArray(mem.facts) ? [...mem.facts] : [];
  mem.recentTopics = Array.isArray(mem.recentTopics) ? [...mem.recentTopics] : [];

  const addFact = (text, source = 'auto') => {
    const clean = String(text || '').trim().slice(0, 140);
    if (clean.length < 4) return;
    const norm = clean.toLowerCase();
    if (mem.facts.some((f) => String(f.text || '').toLowerCase() === norm || String(f.text || '').toLowerCase().includes(norm))) return;
    mem.facts.unshift({
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      source,
      createdAt: new Date().toISOString()
    });
    mem.facts = mem.facts.slice(0, 40);
  };

  extractHeuristicMemories(prompt).forEach((f) => addFact(f, 'auto'));

  const cleanTopic = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 58);
  if (cleanTopic.length >= 6 && !/^(hi|hallo|hey|moin|servus|ok|danke|ja|nein)[!.]*$/i.test(cleanTopic)) {
    const summary = String(reply || '').replace(/\s+/g, ' ').trim().slice(0, 110);
    mem.recentTopics = mem.recentTopics.filter((t) => String(t.title || '').toLowerCase() !== cleanTopic.toLowerCase());
    mem.recentTopics.unshift({
      title: cleanTopic,
      summary,
      at: new Date().toISOString()
    });
    mem.recentTopics = mem.recentTopics.slice(0, 10);
  }
  mem.lastSeenAt = new Date().toISOString();

  await saveUserAiMemory(user.id, mem).catch(() => {});

  // Non-blocking LLM memory extraction when Groq or OpenAI key is active
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey && String(prompt || '').length >= 12) {
    (async () => {
      try {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            max_tokens: 120,
            messages: [
              {
                role: 'system',
                content: 'Extrahiere höchstens 2 dauerhafte persönliche Fakten, Vorlieben, Ziele oder Projekte über den Nutzer aus seiner Nachricht (auf Deutsch, kurz, je max 80 Zeichen). Wenn nichts Persönliches enthalten ist, antworte exakt mit NONE. Format: JSON-Array von Strings, z.B. ["Mag Sci-Fi Filme", "Lernt Python"].'
              },
              { role: 'user', content: String(prompt).slice(0, 500) }
            ]
          })
        });
        if (!resp.ok) return;
        const data = await resp.json();
        const raw = String(data?.choices?.[0]?.message?.content || '').trim();
        if (!raw || raw === 'NONE') return;
        const match = raw.match(/\[[\s\S]*\]/);
        if (!match) return;
        const arr = JSON.parse(match[0]);
        if (!Array.isArray(arr) || !arr.length) return;
        const latest = await getUserAiMemory(user.id);
        let changed = false;
        for (const item of arr.slice(0, 2)) {
          const clean = String(item || '').trim().slice(0, 120);
          if (clean.length >= 5 && !latest.facts.some((f) => f.text.toLowerCase() === clean.toLowerCase())) {
            latest.facts.unshift({ id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text: clean, source: 'auto', createdAt: new Date().toISOString() });
            changed = true;
          }
        }
        if (changed) {
          latest.facts = latest.facts.slice(0, 40);
          await saveUserAiMemory(user.id, latest);
        }
      } catch {}
    })();
  }

  return mem;
}

async function callUpstreamAI(messages, mode = 'ki', modelTier = 'standard', isKindly = false, customSystemPrompt = '', botModelId = 'EB5', userContextPrompt = '', userCtx = null) {
  const ownerCfg = await getOwnerConfig();
  if (ownerCfg.aiGlobalEnabled === false) {
    return { reply: 'Die KI-Systeme wurden vorübergehend vom Eigentümer deaktiviert.', provider: 'Owner-Guard', modelTier: 'disabled' };
  }
  const tier = AI_MODEL_TIERS[modelTier] || AI_MODEL_TIERS.standard;
  const groqKey = process.env.GROQ_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!groqKey && !openAiKey) {
    return { reply: generateLocalAIReply(messages, mode, isKindly, botModelId, userCtx), provider: `${tier.label} (Local Core${isKindly ? ' · Kindly' : ''})`, modelTier: tier.id };
  }

  const baseSys = customSystemPrompt
    ? String(customSystemPrompt)
    : (mode === 'learning'
      ? 'Du bist ehoser Learning, ein präziser Sprach- und Lernassistent auf Deutsch.'
      : tier.systemPrompt);
  const globalInstr = await getAiSettingCached('global_ai_instructions');
  const globalAddition = globalInstr
    ? `\n\n[GLOBALE ADMIN-ANWEISUNG FÜR ALLE NUTZER]:\n${globalInstr}`
    : '';
  const kindlyAddition = isKindly
    ? '\n\nSTRIKTER KINDER- & JUGENDMODUS (ehoser Kindly): Der Nutzer ist minderjährig oder im geschützten Kindly-Modus. Antworte immer besonders freundlich, positiv, altersgerecht und leicht verständlich auf Deutsch. Verwende NIEMALS Schimpfwörter, gewalttätige, sexuelle, erotische, drogenbezogene oder gefährliche Inhalte und verweigere nicht jugendfreie Anfragen höflich.'
    : '';
  const systemMsg = {
    role: 'system',
    content: baseSys + globalAddition + (userContextPrompt || '') + kindlyAddition
  };
  const payloadMsgs = [
    systemMsg,
    ...messages.slice(-14).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '')
    }))
  ];
  const cfgMaxTok = Number(ownerCfg.aiMaxTokens || 900);
  const effectiveMaxTok = Math.max(120, Math.min(4000, tier.id === 'pro' ? Math.max(cfgMaxTok, 1200) : cfgMaxTok));
  const cfgTemp = Number.isFinite(Number(ownerCfg.aiTemperature)) ? Number(ownerCfg.aiTemperature) : 0.7;

  if (groqKey) {
    for (const model of tier.groqModels) {
      try {
        const bodyObj = { model, messages: payloadMsgs, max_tokens: effectiveMaxTok, temperature: cfgTemp };
        if (model.startsWith('qwen/')) {
          bodyObj.reasoning_effort = tier.reasoningEffort ? 'default' : 'none';
        } else if (tier.reasoningEffort && model.startsWith('openai/gpt-oss')) {
          bodyObj.reasoning_effort = tier.reasoningEffort;
        }
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify(bodyObj)
        });
        if (!resp.ok) continue;
        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content) {
          const finalReply = userCtx?.loveMode ? resonanceEngine.humanizeReply(content, userCtx.loveProfile) : content;
          return { reply: finalReply, provider: `${tier.label} • Groq (${model})`, modelTier: tier.id, modelId: model };
        }
      } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
    }
  }

  if (openAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
        body: JSON.stringify({ model: process.env.PREMIUM_OPENAI_MODEL || 'gpt-4o-mini', messages: payloadMsgs, max_tokens: 900 })
      });
      if (resp.ok) {
        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content) {
          const finalReply = userCtx?.loveMode ? resonanceEngine.humanizeReply(content, userCtx.loveProfile) : content;
          return { reply: finalReply, provider: `${tier.label} • OpenAI`, modelTier: tier.id };
        }
      }
    } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
  }

  return { reply: generateLocalAIReply(messages, mode, isKindly, botModelId, userCtx), provider: `${tier.label} (Fallback)`, modelTier: tier.id };
}

async function requestHandler(req, res) {
  const startMs = Date.now();
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const rewrittenPath = parsedUrl.searchParams.get('__path');
  const pathname = rewrittenPath
    ? (rewrittenPath.startsWith('/') ? rewrittenPath : '/' + rewrittenPath)
    : parsedUrl.pathname;
  const method = req.method || 'GET';

  try {
    const ownerCfg = await getOwnerConfig();

    // ── OWNER TOTAL LOCKDOWN / WHITELIST GUARD ──────────────────────────────
    if (ownerCfg.lockdownEnabled) {
      const allowed = await checkOwnerLockdownBypass(req, ownerCfg);
      if (!allowed) {
        const reqIp = ownerSuite.normalizeIpAddr(getClientIp(req)) || 'unknown';
        ownerLockdownHits += 1;
        ownerLockdownLog.unshift({
          ts: new Date().toISOString(),
          ip: reqIp,
          method,
          path: pathname.slice(0, 120),
          ua: String(req.headers['user-agent'] || '').slice(0, 80)
        });
        if (ownerLockdownLog.length > 100) ownerLockdownLog.length = 100;

        if (ownerCfg.lockdownMode === 'drop' && !process.env.VERCEL && req.socket && !req.socket.destroyed) {
          req.socket.destroy();
          return;
        }
        if (ownerCfg.lockdownMode === 'maintenance') {
          res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          return res.end(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtmlServer(ownerCfg.maintenanceTitle)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0b0e;color:#f5f0e6;font-family:system-ui,sans-serif;padding:24px;text-align:center}.box{max-width:460px;padding:32px;border-radius:20px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}h1{margin:0 0 12px;font-size:22px;color:#d4af37}p{margin:0;color:#b8b2a6;line-height:1.5}</style></head><body><div class="box"><h1>${escapeHtmlServer(ownerCfg.maintenanceTitle)}</h1><p>${escapeHtmlServer(ownerCfg.maintenanceMessage)}</p></div></body></html>`);
        }
        res.writeHead(404, { 'Cache-Control': 'no-store' });
        return res.end();
      }
    }

    // Global Security Headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    if (pathname.startsWith('/api/')) {
      const allowedOrigin = getAllowedCorsOrigin(req.headers.origin);
      if (allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
      }
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,x-api-key,x-secrets-token');
      if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
    }

    // ── OWNER READ-ONLY & MODULE KILL SWITCHES ─────────────────────────────
    if (ownerCfg.readOnlyMode && !['GET', 'HEAD', 'OPTIONS'].includes(method) &&
        !pathname.startsWith('/api/auth/') && !pathname.startsWith('/api/gate/') && !pathname.startsWith('/api/owner/')) {
      const acting = await getCurrentUser(req);
      if (!isFounderNils(acting)) {
        return sendJson(res, 423, { error: 'Die Plattform befindet sich im Read-Only-Modus (Änderungen vorübergehend gesperrt).' });
      }
    }

    const modErr = getBlockedModuleError(pathname, ownerCfg);
    if (modErr) {
      const acting = await getCurrentUser(req);
      if (!isFounderNils(acting)) {
        if (pathname.startsWith('/api/')) return sendJson(res, 503, { error: modErr, code: 'MODULE_DISABLED' });
        res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Deaktiviert</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0b0e;color:#f5f0e6;font-family:system-ui,sans-serif;text-align:center;padding:24px"><div><h2 style="color:#d4af37">Modul vorübergehend pausiert</h2><p>${escapeHtmlServer(modErr)}</p><a href="/" style="color:#d4af37">Zurück zur Startseite</a></div></body></html>`);
      }
    }

    if (await require('./lib/store-catalog')({ req, res, pathname, method, db, readJsonBody, sendJson,
      authorize: async () => { const user = await getCurrentUser(req); return user && isAdminUser(user, ownerCfg); }
    })) return;

    // ── SERVER-SIDE ACCESS CODE GATE (020818) ─────────────────────────────────
    if (pathname === '/api/gate/status' && method === 'GET') {
      return sendJson(res, 200, { unlocked: ownerCfg.gateEnabled === false || hasValidGateCookie(req), gateEnabled: ownerCfg.gateEnabled !== false, devQuickTestLogin: DEV_QUICK_TEST_LOGIN });
    }

    if (pathname === '/api/gate/verify' && method === 'POST') {
      const ip = getClientIp(req);
      const rl = checkRateLimit('gate', ip, Number(ownerCfg.gateMaxAttempts || 5), 10 * 60 * 1000);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Zu viele Fehlversuche. Bitte warte ${rl.retryAfterSec}s.` });
      }
      const body = await readJsonBody(req);
      const platformCfg = await getPlatformConfig();
      const expectedCode = ownerCfg.gateCustomCode || platformCfg.gateCodeOverride || ACCESS_GATE_CODE;
      const submitted = Buffer.from(String(body.code || '').trim(), 'utf8');
      const expected = Buffer.from(expectedCode, 'utf8');
      const match = submitted.length === expected.length && crypto.timingSafeEqual(submitted, expected);
      if (!match) {
        return sendJson(res, 403, { error: 'Zugangscode ungültig.' });
      }
      rateLimitStore.delete(`gate:${ip || 'unknown'}`);
      const gateToken = signToken({ gate: 'ehoser_access', v: 1 }, Number(ownerCfg.sessionMaxDays || 30) * 86400);
      setAuthCookie(res, req, 'ehoser_gate', gateToken, Number(ownerCfg.sessionMaxDays || 30) * 86400);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/gate/lock' && method === 'POST') {
      setAuthCookie(res, req, 'ehoser_gate', '', 0);
      setAuthCookie(res, req, 'ehoser_auth_token', '', 0);
      return sendJson(res, 200, { success: true });
    }

    const isMobileAppReq = String(req.headers['user-agent'] || '').includes('EhoserPlusApp')
      || String(req.headers['x-ehoser-app'] || '').toLowerCase() === 'ehoser-plus'
      || parsedUrl.searchParams.get('app') === '1';

    const isMobileAppAllowedPath = (ownerCfg.allowMobileAppBypass !== false) && ((pathname === '/mobile' || pathname === '/mobile/') || (isMobileAppReq && (
      pathname.startsWith('/login/') ||
      pathname.startsWith('/register/') ||
      pathname.startsWith('/forgot-password/') ||
      pathname.startsWith('/chat/') ||
      pathname.startsWith('/api/auth/') ||
      pathname.startsWith('/api/chat/') ||
      pathname.startsWith('/api/rtc/') ||
      pathname.startsWith('/api/users/') ||
      pathname === '/api/geo/language'
    )));

    const userAgentStr = String(req.headers['user-agent'] || '');
    const isAiCrawlerReq = /(GPTBot|ChatGPT-User|ChatGPT|OAI-SearchBot|SearchGPT|OpenAI|Google-Extended|Googlebot|GoogleOther|Google-InspectionTool|Google-CloudVertexBot|Gemini|ClaudeBot|Claude-Web|Anthropic|PerplexityBot|Perplexity-User|Applebot|Bingbot|DuckAssistBot|DuckDuckBot|Meta-ExternalAgent|CCBot|cohere-ai|YouBot|xAI|Grok)/i.test(userAgentStr);
    const isAiReadableRoute =
      pathname === '/robots.txt' ||
      pathname === '/sitemap.xml' ||
      pathname === '/llms.txt' ||
      pathname === '/.well-known/llms.txt' ||
      (isAiCrawlerReq && (pathname === '/' || pathname === '/labs' || pathname === '/labs/'));

    const isGateExempt =
      ownerCfg.gateEnabled === false ||
      isAiReadableRoute ||
      pathname.startsWith('/shared/') ||
      pathname === '/sw.js' ||
      pathname === '/gate' ||
      pathname === '/gate/' ||
      pathname.startsWith('/api/gate/') ||
      (DEV_QUICK_TEST_LOGIN && pathname === '/api/auth/dev-test-login') ||
      pathname === '/api/geo/language' ||
      pathname === '/favicon.ico' ||
      isMobileAppAllowedPath;

    if (!isGateExempt && !hasValidGateCookie(req)) {
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 403, { error: 'Zugangscode erforderlich.', code: 'ACCESS_GATE_REQUIRED' });
      }
      const nextTarget = pathname && pathname !== '/' ? `?next=${encodeURIComponent(pathname)}` : '';
      res.writeHead(302, { Location: `/gate/${nextTarget}`, 'Cache-Control': 'no-store' });
      return res.end();
    }

    if (
      pathname.startsWith('/api/') &&
      !pathname.startsWith('/api/auth/') &&
      !pathname.startsWith('/api/gate/') &&
      !pathname.startsWith('/api/admin/') &&
      pathname !== '/api/geo/language'
    ) {
      const platCfg = await getPlatformConfig();
      if (platCfg.maintenanceMode) {
        const curUser = await getCurrentUser(req);
        if (!isAdminUser(curUser)) {
          return sendJson(res, 503, { error: platCfg.maintenanceMessage, code: 'MAINTENANCE_MODE' });
        }
      }
    }

let waitlistMigrationPromise = null;
async function ensureWaitlistUnlockedAndNotified() {
  if (waitlistMigrationPromise) return waitlistMigrationPromise;
  waitlistMigrationPromise = (async () => {
    try {
      const already = await getAiSettingCached('bots_waitlist_migrated_v1');
      if (already === 'done') return;
      const allUsers = await db.users.listSafe();
      const waitlistUsers = allUsers.filter((u) => Boolean(u.labs_bots_waitlist));
      await saveAiSetting('bots_waitlist_migrated_v1', 'done');
      for (const u of waitlistUsers) {
        if (u.email && u.email.includes('@')) {
          await sendGoldenEmail({
            to: u.email,
            subject: '🚀 ehoser bots ist jetzt offen – Du kannst sofort loslegen!',
            badge: 'EHOSER LABS · FREISCHALTUNG',
            heading: `Du bist freigeschaltet, ${u.display_name || u.username}!`,
            intro: 'Die Warteliste wurde entfernt! Du kannst ab sofort ohne Wartezeit direkt in ehoser bot (Chat & IDE) rein und alle KI-Modelle EB1–EB7 sofort nutzen.',
            details: [
              ['Konto', `@${u.username}`],
              ['Status', 'Sofortzugang freigeschaltet'],
              ['Bereich', 'ehoser Labs → ehoser bot']
            ],
            ctaLabel: 'ehoser bot jetzt öffnen',
            ctaPath: '/labs/'
          }).catch(() => {});
        }
        await db.users.adminUpdate(u.id, {
          display_name: u.display_name,
          email: u.email || '',
          email_verified: Boolean(u.email_verified),
          birthday: u.birthday || '',
          role: u.role || 'Mitglied',
          tier: u.tier || 'ehoser+ Standard',
          active_theme: u.active_theme || 'golden',
          account_type: u.account_type || 'standard',
          lgbtqia_perks: Boolean(u.lgbtqia_perks),
          unlocked_themes: typeof u.unlocked_themes === 'string' ? u.unlocked_themes : JSON.stringify(u.unlocked_themes || []),
          gender: u.gender || '',
          coins: Number(u.coins ?? 15),
          labs_bots_waitlist: false,
          parent_max_usk: Number(u.parent_max_usk ?? 12),
          parent_block_shooters: Boolean(u.parent_block_shooters),
          parent_pin_hash: ''
        }).catch(() => {});
      }
    } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
  })();
  return waitlistMigrationPromise;
}

    // ── GEO LANGUAGE & AUTH ───────────────────────────────────────────────────
    if (pathname === '/api/geo/language' && method === 'GET') {
      await ensureWaitlistUnlockedAndNotified().catch(() => {});
      const geo = await resolveCountryAndLanguage(req);
      return sendJson(res, 200, geo);
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      ensureWaitlistUnlockedAndNotified().catch(() => {});
      const [user, geo, platCfg] = await Promise.all([getCurrentUser(req), resolveCountryAndLanguage(req), getPlatformConfig()]);
      if (user && user.isOwner) {
        await registerOwnerDeviceCookie(req, res, user).catch(() => {});
      }
      return sendJson(res, 200, {
        user,
        authenticated: Boolean(user),
        gateUnlocked: true,
        dbDriver: db.driver,
        detectedLanguage: geo.language,
        detectedCountry: geo.country,
        platformConfig: {
          maintenanceMode: platCfg.maintenanceMode,
          maintenanceMessage: platCfg.maintenanceMessage,
          registrationEnabled: platCfg.registrationEnabled,
          announcement: platCfg.announcement
        },
        clientAssetVersion: ownerCfg.clientAssetVersion || '1',
        homeMotd: ownerCfg.homeMotd || '',
        ownerLockdownActive: Boolean(ownerCfg.lockdownEnabled),
        ownerBanner: (ownerCfg.globalBannerEnabled && ownerCfg.globalBannerText)
          ? { text: ownerCfg.globalBannerText, style: ownerCfg.globalBannerStyle || 'gold' }
          : null,
        modules: {
          chat: ownerCfg.moduleChatEnabled,
          calls: ownerCfg.moduleAudioCallsEnabled,
          video: ownerCfg.moduleVideoCallsEnabled,
          labs: ownerCfg.moduleLabsEnabled,
          ehoserBot: ownerCfg.moduleEhoserBotEnabled,
          controlCenter: ownerCfg.moduleControlCenterEnabled,
          games: ownerCfg.moduleGamesEnabled,
          apiPortal: ownerCfg.moduleApiPortalEnabled,
          developer: ownerCfg.moduleDeveloperEnabled,
          aiGlobal: ownerCfg.aiGlobalEnabled,
          readOnly: ownerCfg.readOnlyMode
        }
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const ip = getClientIp(req);
      const rl = checkRateLimit('login', ip, 12, 10 * 60 * 1000);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Zu viele Login-Versuche. Bitte warte ${rl.retryAfterSec}s.` });
      }
      const body = await readJsonBody(req);
      const identifier = String(body.username || body.identifier || '').trim().replace(/^@+/, '');
      const password = String(body.password || '');
      const userRow = await db.users.findAuthByIdentifier(identifier);
      const ipIsBanned = Boolean(ip && await db.bans.isIpBanned(ip));
      if (ipIsBanned && !(userRow && isFounderNils(userRow) && verifyPassword(password, userRow.password_hash))) {
        return sendJson(res, 403, { error: 'Deine IP-Adresse wurde gesperrt (IP-Ban).' });
      }
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        if (userRow && userRow.email && userRow.email_verified && userRow.email_alerts_security !== false && userRow.email_alerts_security !== 0) {
          if (canSendCooldownEmail(`fail:${userRow.id}`, 10 * 60 * 1000)) {
            sendGoldenEmail({
              to: userRow.email,
              subject: '⚠️ Sicherheitswarnung: Fehlgeschlagener Login auf ehoser+',
              badge: 'SICHERHEITSWARNUNG',
              heading: 'Fehlgeschlagener Anmeldeversuch erkannt',
              intro: `Jemand hat versucht, sich mit einem falschen Passwort bei deinem Konto (@${userRow.username}) anzumelden.`,
              details: [
                ['IP-Adresse', ip || 'Unbekannt'],
                ['Gerät', String(req.headers['user-agent'] || 'Unbekannt').slice(0, 60)],
                ['Zeitpunkt', new Date().toLocaleString('de-DE')]
              ],
              ctaLabel: 'Sicherheit & Sitzungen prüfen',
              ctaPath: '/account/'
            }).catch(() => {});
          }
        }
        return sendJson(res, 401, { error: 'Benutzername/E-Mail oder Passwort ungültig.' });
      }
      if (!isFounderNils(userRow)) {
        if (ownerCfg.loginEnabled === false) {
          return sendJson(res, 403, { error: 'Anmeldungen sind aktuell vom Eigentümer pausiert.' });
        }
        if (ownerCfg.requireVerifiedEmailLogin && !userRow.email_verified) {
          return sendJson(res, 403, { error: 'Anmeldung erfordert eine verifizierte E-Mail-Adresse.' });
        }
        if (userRow.banned) {
          return sendJson(res, 403, { error: `Dieses Konto wurde gesperrt${userRow.ban_reason ? ': ' + userRow.ban_reason : '.'}` });
        }
      }
      rateLimitStore.delete(`login:${ip || 'unknown'}`);
      const geo = await resolveCountryAndLanguage(req);
      await db.users.updateLastIp(userRow.id, ip, geo.country || userRow.last_country || '');
      const sessId = 'sess_' + crypto.randomBytes(6).toString('hex');
      const deviceStr = String(req.headers['user-agent'] || 'Web Browser').slice(0, 60);
      await db.sessions.create({
        id: sessId,
        user_id: userRow.id,
        device: deviceStr,
        location: 'Web-Login',
        ip,
        last_active: 'Gerade aktiv'
      });
      const sessSec = Number(ownerCfg.sessionMaxDays || 30) * 86400;
      const token = signToken({ id: userRow.id, username: userRow.username, sessionId: sessId }, sessSec);
      setAuthCookie(res, req, 'ehoser_auth_token', token, sessSec);
      if (isFounderNils(userRow)) {
        await registerOwnerDeviceCookie(req, res, userRow).catch(() => {});
      }
      await logDevEvent(userRow.id, '200 OK', 'POST', '/api/auth/login', `user.authenticated:${userRow.username}`, Date.now() - startMs);
      if (userRow.email && userRow.email_verified && userRow.email_alerts_security !== false && userRow.email_alerts_security !== 0) {
        sendGoldenEmail({
          to: userRow.email,
          subject: '🔐 Neuer Login bei deinem ehoser+ Konto',
          badge: 'LOGIN-HINWEIS',
          heading: `Willkommen zurück, ${userRow.display_name}!`,
          intro: 'Es wurde soeben eine neue Anmeldung bei deinem ehoser+ Konto registriert.',
          details: [
            ['Konto', `@${userRow.username}`],
            ['IP-Adresse', ip || 'Web'],
            ['Gerät', deviceStr],
            ['Zeitpunkt', new Date().toLocaleString('de-DE')]
          ],
          ctaLabel: 'Konto & Sicherheit öffnen',
          ctaPath: '/account/'
        }).catch(() => {});
      }
      const { password_hash, email_verification_code, email_verification_expires, ...safeUser } = userRow;
      safeUser.isOwner = isFounderNils(userRow);
      safeUser.isAdmin = isAdminUser(userRow, ownerCfg);
      if (safeUser.isOwner) safeUser.role = 'Admin';
      return sendJson(res, 200, { token, user: safeUser });
    }

    if (pathname === '/api/auth/dev-test-login' && method === 'POST') {
      if (!DEV_QUICK_TEST_LOGIN) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      let userRow = await db.users.findAuthByIdentifier('devtest');
      if (!userRow) {
        userRow = await db.users.create({
          username: 'devtest',
          display_name: 'Test Konto',
          email: 'devtest@local.test',
          password_hash: hashPassword('Test1234!'),
          birthday: '1998-05-10',
          role: 'Gründer',
          tier: 'ehoser+ Legend',
          status_text: 'Lokales Test-Konto',
          bio: '',
          avatar_url: '',
          email_verified: true,
          active_theme: 'golden',
          account_type: 'standard',
          lgbtqia_perks: false,
          unlocked_themes: JSON.stringify(['golden']),
          coins: 50,
          owned_games: '[]',
          labs_bots_waitlist: false,
          parent_max_usk: 18,
          parent_block_shooters: false,
          parent_pin_hash: ''
        });
      }
      const ip = getClientIp(req);
      const sessId = 'sess_' + crypto.randomBytes(6).toString('hex');
      const deviceStr = String(req.headers['user-agent'] || 'Local Dev Browser').slice(0, 60);
      await db.sessions.create({
        id: sessId,
        user_id: userRow.id,
        device: deviceStr,
        location: 'Local Dev Quick-Login',
        ip,
        last_active: 'Gerade aktiv'
      });
      const gateToken = signToken({ gate: 'ehoser_access', v: 1 });
      setAuthCookie(res, req, 'ehoser_gate', gateToken, 30 * 86400);
      const token = signToken({ id: userRow.id, username: userRow.username, sessionId: sessId });
      setAuthCookie(res, req, 'ehoser_auth_token', token, 30 * 86400);
      const { password_hash, email_verification_code, email_verification_expires, ...safeUser } = userRow;
      return sendJson(res, 200, { token, user: safeUser });
    }

    if (pathname === '/api/auth/register' && method === 'POST') {
      const platCfg = await getPlatformConfig();
      if (ownerCfg.registrationEnabled === false || !platCfg.registrationEnabled) {
        return sendJson(res, 403, { error: 'Neue Registrierungen sind aktuell geschlossen.' });
      }
      const body = await readJsonBody(req);
      const rawUsername = String(body.username || '').trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_.-]/g, '');
      const displayName = String(body.displayName || body.display_name || rawUsername).trim().slice(0, 50);
      const reservedList = Array.isArray(ownerCfg.reservedUsernames) ? ownerCfg.reservedUsernames : ['nils'];
      if (hasReservedNilsName(rawUsername) || hasReservedNilsName(displayName) || reservedList.includes(rawUsername.toLowerCase())) {
        return sendJson(res, 403, { error: 'Dieser Benutzername ist geschützt oder vom Eigentümer reserviert.' });
      }
      const password = String(body.password || '');
      const email = String(body.email || '').trim();
      const genderRaw = String(body.gender || '').trim().toLowerCase();
      const gender = (genderRaw === 'male' || genderRaw === 'female') ? genderRaw : '';
      const birthday = String(body.birthday || '').trim();
      const age = calculateAge(birthday);
      if (age === null) return sendJson(res, 400, { error: 'Bitte gib ein gültiges Geburtsdatum an.' });
      const minAge = Number(ownerCfg.minRegistrationAge || 13);
      if (age < minAge) {
        return sendJson(res, 403, {
          error: `Du bist leider noch zu jung (unter ${minAge} Jahre). ehoser+ ist erst ab ${minAge} Jahren zugänglich.`,
          code: 'UNDERAGE_BLOCKED',
          age
        });
      }
      if (rawUsername.length < 3) return sendJson(res, 400, { error: 'Benutzername muss mindestens 3 Zeichen haben.' });
      const minPwLen = Number(ownerCfg.minPasswordLength || 6);
      if (password.length < minPwLen) return sendJson(res, 400, { error: `Passwort muss mindestens ${minPwLen} Zeichen haben.` });
      const regIp = getClientIp(req);
      if (regIp && await db.bans.isIpBanned(regIp)) {
        return sendJson(res, 403, { error: 'Registrierung von dieser IP-Adresse ist gesperrt.' });
      }

      const conflict = await db.users.findByUsernameOrEmail(rawUsername, email);
      if (conflict?.conflict === 'username') return sendJson(res, 409, { error: 'Benutzername ist bereits vergeben.' });
      if (conflict?.conflict === 'email') return sendJson(res, 409, { error: 'Diese E-Mail-Adresse ist bereits registriert.' });

      const existingCount = await db.users.count();
      const isFirstUser = existingCount === 0;
      const kindlyCutoff = Number(ownerCfg.kindlyAgeCutoff || 18);
      const isKindly = age < kindlyCutoff || Boolean(body.kindlyAccount || body.account_type === 'kindly');

      const user = await db.users.create({
        username: rawUsername,
        display_name: displayName || rawUsername,
        email: email || `${rawUsername}@ehoser.de`,
        password_hash: hashPassword(password),
        role: isFirstUser ? 'Admin' : 'Mitglied',
        tier: isFirstUser ? 'ehoser+ Founder' : (isKindly ? 'ehoser Kindly Friendly' : 'ehoser+ Standard'),
        status_text: 'Online',
        bio: '',
        birthday,
        gender,
        account_type: isKindly ? 'kindly' : 'standard',
        active_theme: isKindly ? 'kindly' : (ownerCfg.defaultTheme || 'golden'),
        unlocked_themes: isFirstUser ? '["all"]' : '[]',
        coins: Number(ownerCfg.startingCoins ?? 15),
        parent_max_usk: Number(ownerCfg.defaultKindlyUsk ?? 12)
      });

      const sessId = 'sess_' + crypto.randomBytes(6).toString('hex');
      const regGeo = await resolveCountryAndLanguage(req);
      await db.users.updateLastIp(user.id, regIp || regGeo.ip, regGeo.country || '');
      await db.sessions.create({
        id: sessId,
        user_id: user.id,
        device: String(req.headers['user-agent'] || 'Web Browser').slice(0, 60),
        location: regGeo.country ? `Registrierung (${regGeo.country})` : 'Registrierung',
        ip: regIp || regGeo.ip,
        last_active: 'Gerade aktiv'
      });

      const codes = Array.from({ length: 6 }, () => `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
      await db.backupCodes.replaceForUser(user.id, codes);

      // Personal Aura AI assistant thread (real AI assistant, no fake users)
      const aiThreadId = `aura-ai-${user.id}`;
      await db.chat.createThread({
        id: aiThreadId,
        owner_user_id: user.id,
        name: 'Aura AI Assistent',
        category: 'channels',
        badge: 'AI Core',
        subtitle: 'Dein persönlicher ehoser+ KI-Kanal',
        is_bot: true,
        encryption_key: '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase(),
        memberIds: [user.id]
      });
      await db.chat.addMessage({
        thread_id: aiThreadId,
        sender_user_id: null,
        sender: 'Aura AI',
        sender_role: 'ASSISTANT',
        body: `Hallo ${user.display_name}! Dein ehoser+ Konto ist bereit. Schreibe mir hier oder erstelle neue Chats mit anderen Mitgliedern über "+ Neu".`
      });

      const sessSec = Number(ownerCfg.sessionMaxDays || 30) * 86400;
      const token = signToken({ id: user.id, username: user.username, sessionId: sessId }, sessSec);
      setAuthCookie(res, req, 'ehoser_auth_token', token, sessSec);
      await logDevEvent(user.id, '201 CREATED', 'POST', '/api/auth/register', `user.created:${user.username}`, Date.now() - startMs);
      if (email && email.includes('@')) {
        const vCode = String(crypto.randomInt(100000, 999999));
        const vHash = crypto.createHash('sha256').update(vCode).digest('hex');
        await db.users.setEmailVerification(user.id, vHash, Date.now() + 15 * 60 * 1000);
        sendGoldenEmail({
          to: email,
          subject: `👑 Willkommen bei ehoser+ – Dein Verifizierungscode: ${vCode}`,
          badge: 'E-MAIL VERIFIZIERUNG',
          heading: `Hallo ${user.display_name}, bestätige deine E-Mail!`,
          intro: 'Gib diesen 6-stelligen Code in deinen Account-Einstellungen ein, um deine E-Mail-Adresse für Sicherheitswarnungen und Nachrichten-Hinweise zu aktivieren.',
          code: vCode,
          details: [
            ['Benutzername', `@${user.username}`],
            ['Gültig', '15 Minuten'],
            ['Absender', 'ehoser-golden-edition@ehoser.de']
          ],
          ctaLabel: 'Jetzt verifizieren',
          ctaPath: '/account/'
        }).catch(() => {});
      }
      return sendJson(res, 201, { token, user });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (user && user.sessionId) {
        await db.sessions.deleteById(user.sessionId, user.id);
      }
      setAuthCookie(res, req, 'ehoser_auth_token', '', 0);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/auth/forgot-password' && method === 'POST') {
      if (ownerCfg.passwordResetEnabled === false) {
        return sendJson(res, 403, { error: 'Passwort-Reset wurde vom Eigentümer deaktiviert.' });
      }
      const rl = checkRateLimit('forgot', getClientIp(req), 8, 15 * 60 * 1000);
      if (!rl.allowed) return sendJson(res, 429, { error: `Zu viele Anfragen. Bitte warte ${rl.retryAfterSec}s.` });
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const methodType = body.method === 'sms' ? 'sms' : 'email';
      if (!identifier) return sendJson(res, 400, { error: 'Bitte E-Mail oder Benutzernamen angeben.' });
      const userRow = await db.users.findAuthByIdentifier(identifier);
      if (!userRow) return sendJson(res, 404, { error: 'Kein passendes ehoser+ Konto gefunden.' });

      const code = String(crypto.randomInt(100000, 999999));
      const expiresAt = Date.now() + 15 * 60 * 1000;
      await db.passwordResets.invalidateOpen(userRow.id);
      await db.passwordResets.create({ user_id: userRow.id, code, method: methodType, expires_at: expiresAt });
      let mailResult = { sent: false };
      if (userRow.email) {
        mailResult = await sendGoldenEmail({
          to: userRow.email,
          subject: `🔑 Dein ehoser+ Sicherheitscode: ${code}`,
          badge: 'PASSWORT-RESET',
          heading: 'Verifizierungscode angefordert',
          intro: 'Nutze diesen 6-stelligen Einmal-Code innerhalb von 15 Minuten, um dein Passwort zurückzusetzen. Falls du das nicht warst, ignoriere diese E-Mail.',
          code,
          details: [['Konto', `@${userRow.username}`], ['Gültig', '15 Minuten']],
          ctaLabel: 'Code jetzt eingeben',
          ctaPath: '/forgot-password/'
        });
      }
      return sendJson(res, 200, {
        success: true,
        method: methodType,
        emailSent: mailResult.sent,
        maskedTarget: methodType === 'sms' ? 'Hinterlegte Nummer' : (userRow.email || userRow.username),
        demoCode: IS_PROD ? undefined : code
      });
    }

    if (pathname === '/api/auth/verify-reset-code' && method === 'POST') {
      const rl = checkRateLimit('verify-reset', getClientIp(req), 8, 15 * 60 * 1000);
      if (!rl.allowed) return sendJson(res, 429, { error: `Zu viele Fehlversuche. Bitte warte ${rl.retryAfterSec}s.` });
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const code = String(body.code || '').trim();
      const userRow = await db.users.findAuthByIdentifier(identifier);
      if (!userRow) return sendJson(res, 404, { error: 'Konto nicht gefunden.' });
      const reset = await db.passwordResets.findValid(userRow.id, code, false);
      if (!reset || Number(reset.expires_at) < Date.now()) {
        return sendJson(res, 400, { error: 'Ungültiger oder abgelaufener Verifizierungscode.' });
      }
      await db.passwordResets.markVerified(reset.id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/auth/reset-password' && method === 'POST') {
      if (ownerCfg.passwordResetEnabled === false) {
        return sendJson(res, 403, { error: 'Passwort-Reset wurde vom Eigentümer deaktiviert.' });
      }
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const code = String(body.code || '').trim();
      const newPassword = String(body.newPassword || '');
      const minPwLen = Number(ownerCfg.minPasswordLength || 6);
      if (newPassword.length < minPwLen) return sendJson(res, 400, { error: `Neues Passwort muss mindestens ${minPwLen} Zeichen lang sein.` });
      const userRow = await db.users.findAuthByIdentifier(identifier);
      if (!userRow) return sendJson(res, 404, { error: 'Konto nicht gefunden.' });
      const reset = await db.passwordResets.findValid(userRow.id, code, true);
      if (!reset || Number(reset.expires_at) < Date.now()) {
        return sendJson(res, 400, { error: 'Reset-Sitzung ungültig oder abgelaufen.' });
      }
      await db.users.updatePassword(userRow.id, hashPassword(newPassword));
      await db.passwordResets.markUsed(reset.id);
      if (userRow.email && userRow.email_verified && userRow.email_alerts_security !== false && userRow.email_alerts_security !== 0) {
        sendGoldenEmail({
          to: userRow.email,
          subject: '⚠️ Sicherheitswarnung: Passwort wurde geändert',
          badge: 'SICHERHEITSWARNUNG',
          heading: 'Dein ehoser+ Passwort wurde geändert',
          intro: 'Dein Passwort wurde soeben erfolgreich zurückgesetzt. Wenn du diese Änderung nicht selbst vorgenommen hast, kontaktiere sofort den Support oder melde alle Sitzungen ab.',
          ctaLabel: 'Sitzungen prüfen',
          ctaPath: '/account/'
        }).catch(() => {});
      }
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/auth/email/send-verification' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const rl = checkRateLimit('email-verify-send', `${user.id}`, 5, 10 * 60 * 1000);
      if (!rl.allowed) return sendJson(res, 429, { error: `Zu viele Code-Anfragen. Bitte warte ${rl.retryAfterSec}s.` });
      if (!user.email || !user.email.includes('@')) {
        return sendJson(res, 400, { error: 'Bitte zuerst eine gültige E-Mail-Adresse im Profil speichern.' });
      }
      if (user.email_verified) {
        return sendJson(res, 400, { error: 'Deine E-Mail-Adresse ist bereits verifiziert.' });
      }
      const code = String(crypto.randomInt(100000, 999999));
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      await db.users.setEmailVerification(user.id, codeHash, Date.now() + 15 * 60 * 1000);
      const mail = await sendGoldenEmail({
        to: user.email,
        subject: `🔐 Dein ehoser+ Verifizierungscode: ${code}`,
        badge: 'E-MAIL VERIFIZIERUNG',
        heading: `Hallo ${user.display_name}, bestätige deine E-Mail`,
        intro: 'Gib diesen 6-stelligen Code innerhalb von 15 Minuten in deinen Account-Einstellungen ein, um deine E-Mail-Adresse zu verifizieren.',
        code,
        details: [['Konto', `@${user.username}`], ['E-Mail', user.email], ['Gültig', '15 Minuten']],
        ctaLabel: 'Code eingeben',
        ctaPath: '/account/'
      });
      if (!mail.sent && IS_PROD) {
        return sendJson(res, 502, { error: `Verifizierungscode konnte nicht gesendet werden: ${mail.reason}` });
      }
      return sendJson(res, 200, { success: true, emailSent: mail.sent, demoCode: IS_PROD ? undefined : code });
    }

    if (pathname === '/api/auth/email/verify' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const rl = checkRateLimit('email-verify-check', `${user.id}`, 10, 15 * 60 * 1000);
      if (!rl.allowed) return sendJson(res, 429, { error: `Zu viele Fehlversuche. Bitte warte ${rl.retryAfterSec}s.` });
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim();
      if (!/^\d{6}$/.test(code)) return sendJson(res, 400, { error: 'Bitte einen 6-stelligen Code eingeben.' });
      const ver = await db.users.getEmailVerification(user.id);
      if (!ver || !ver.email_verification_code || Number(ver.email_verification_expires) < Date.now()) {
        return sendJson(res, 400, { error: 'Kein gültiger Verifizierungscode aktiv. Bitte neuen Code anfordern.' });
      }
      const expectedHash = crypto.createHash('sha256').update(code).digest('hex');
      if (expectedHash !== ver.email_verification_code) {
        return sendJson(res, 400, { error: 'Verifizierungscode ist falsch.' });
      }
      const updated = await db.users.markEmailVerified(user.id);
      return sendJson(res, 200, { success: true, user: updated });
    }

    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      const minPwLen = Number(ownerCfg.minPasswordLength || 6);
      if (newPassword.length < minPwLen) {
        return sendJson(res, 400, { error: `Das neue Passwort muss mindestens ${minPwLen} Zeichen lang sein.` });
      }
      const userRow = await db.users.findAuthByIdentifier(user.username);
      if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
        return sendJson(res, 403, { error: 'Das aktuelle Passwort stimmt nicht.' });
      }
      await db.users.updatePassword(user.id, hashPassword(newPassword));
      if (user.email && user.email_verified && user.email_alerts_security !== false && user.email_alerts_security !== 0) {
        sendGoldenEmail({
          to: user.email,
          subject: '🔐 Sicherheitshinweis: Dein Passwort wurde geändert',
          badge: 'PASSWORT GEÄNDERT',
          heading: 'Dein ehoser+ Passwort wurde aktualisiert',
          intro: `Dein Passwort für @${user.username} wurde gerade erfolgreich in den Kontoeinstellungen geändert.`,
          ctaLabel: 'Sicherheit prüfen',
          ctaPath: '/account/'
        }).catch(() => {});
      }
      return sendJson(res, 200, { success: true, message: 'Passwort erfolgreich geändert!' });
    }

    if (pathname === '/api/auth/profile' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      if (!isFounderNils(user) && ownerCfg.moduleUploadsEnabled === false && body.avatar_url !== undefined && body.avatar_url !== (user.avatar_url || '') && body.avatar_url !== '') {
        return sendJson(res, 403, { error: 'Profilbild-/Datei-Uploads wurden vom Eigentümer deaktiviert.' });
      }
      let avatarUrl = body.avatar_url !== undefined ? String(body.avatar_url || '').trim() : (user.avatar_url || '');
      if (avatarUrl.length > 180000) return sendJson(res, 400, { error: 'Profilbild ist zu groß (max. 130 KB nach Komprimierung).' });
      if (avatarUrl && !avatarUrl.startsWith('data:image/') && !avatarUrl.startsWith('https://')) {
        avatarUrl = '';
      }
      const rawBday = body.birthday !== undefined ? String(body.birthday || '').trim() : (user.birthday || '');
      const birthday = /^\d{4}-\d{2}-\d{2}$/.test(rawBday) ? rawBday : '';
      const city = String(body.city ?? user.city ?? '').trim().slice(0, 48);
      const tagline = String(body.tagline ?? user.tagline ?? '').trim().slice(0, 80);
      const newEmail = String(body.email ?? user.email ?? '').trim().slice(0, 80);
      const oldEmail = String(user.email || '').trim();
      const emailChanged = newEmail.toLowerCase() !== oldEmail.toLowerCase();
      if (emailChanged && newEmail) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
          return sendJson(res, 400, { error: 'Bitte eine gültige E-Mail-Adresse eingeben.' });
        }
        const conflict = await db.users.findByUsernameOrEmail('__email_check__' + Date.now(), newEmail);
        if (conflict?.conflict === 'email') {
          return sendJson(res, 409, { error: 'Diese E-Mail-Adresse wird bereits verwendet.' });
        }
      }
      const emailAlertsSecurity = body.email_alerts_security !== undefined ? Boolean(body.email_alerts_security) : Boolean(user.email_alerts_security);
      const emailAlertsMessages = body.email_alerts_messages !== undefined ? Boolean(body.email_alerts_messages) : Boolean(user.email_alerts_messages);
      const genderRaw = body.gender !== undefined ? String(body.gender || '').trim().toLowerCase() : String(user.gender || '');
      const gender = (genderRaw === 'male' || genderRaw === 'female') ? genderRaw : '';
      const allowedThemes = [
        'golden', 'kindly', 'kindly-candy', 'kindly-jungle', 'kindly-sunny', 'kindly-ocean', 'kindly-space',
        'lgbtqia', 'obsidian', 'emerald', 'hacker', 'matrix', 'vice-city', 'love', 'cyberpunk',
        'vaporwave', 'synthwave', 'blood-moon', 'aurora', 'galaxy', 'tokyo-drift', 'sakura', 'arctic', 'lava',
        'ocean', 'toxic', 'royal-purple', 'rose-gold', 'dracula', 'tron', 'stealth', 'diamond', 'copper',
        'midnight-blue', 'solar-flare', 'forest', 'neon-lime', 'sunset', 'amethyst', 'cherry', 'mint',
        'cobalt', 'inferno', 'ultraviolet', 'pearl', 'thunder', 'venom', 'sahara', 'nebula', 'retro-arcade',
        'samurai', 'candy', 'coffee', 'jade', 'crimson-gold', 'ghost', 'peach', 'starlight'
      ];
      const kindlyThemeIds = ['kindly', 'kindly-candy', 'kindly-jungle', 'kindly-sunny', 'kindly-ocean', 'kindly-space'];
      let activeTheme = body.active_theme !== undefined ? String(body.active_theme || 'golden').trim().toLowerCase() : (user.active_theme || 'golden');
      if (!allowedThemes.includes(activeTheme)) activeTheme = isKindlyUser(user) ? 'kindly' : 'golden';
      if (isKindlyUser(user) && !kindlyThemeIds.includes(activeTheme)) {
        return sendJson(res, 403, { error: 'Kindly-Friendly Konten können nur Kinder- & Jugend-Themes nutzen.' });
      }
      const unlockedList = parseUnlockedThemes(user.unlocked_themes);
      const hasAllPerks = isAdminUser(user) || Boolean(user.lgbtqia_perks) || unlockedList.includes('all') || unlockedList.includes('lgbtqia');
      if (activeTheme === 'lgbtqia' && !hasAllPerks) {
        return sendJson(res, 403, { error: 'Das LGBTQIA+ Theme ist noch nicht freigeschaltet.' });
      }
      const nextDisplayName = String(body.display_name || user.display_name).trim().slice(0, 40);
      if (String(user.username || '').toLowerCase() !== 'nils' && hasReservedNilsName(nextDisplayName)) {
        return sendJson(res, 403, { error: 'Der Name „Nils“ darf nicht als Name verwendet werden.' });
      }
      const updated = await db.users.updateProfile(user.id, {
        display_name: nextDisplayName,
        email: newEmail,
        status_text: String(body.status_text || user.status_text).trim().slice(0, 24),
        bio: String(body.bio ?? user.bio ?? '').trim().slice(0, 240),
        avatar_url: avatarUrl,
        birthday,
        city,
        tagline,
        email_alerts_security: emailAlertsSecurity,
        email_alerts_messages: emailAlertsMessages,
        email_verified: emailChanged ? false : Boolean(user.email_verified),
        gender,
        active_theme: activeTheme
      });
      let verificationSent = false;
      if (emailChanged && newEmail) {
        const code = String(crypto.randomInt(100000, 999999));
        const codeHash = crypto.createHash('sha256').update(code).digest('hex');
        await db.users.setEmailVerification(user.id, codeHash, Date.now() + 15 * 60 * 1000);
        const mail = await sendGoldenEmail({
          to: newEmail,
          subject: `🔐 Dein ehoser+ Verifizierungscode: ${code}`,
          badge: 'E-MAIL VERIFIZIERUNG',
          heading: 'Neue E-Mail-Adresse bestätigen',
          intro: 'Du hast deine E-Mail-Adresse geändert. Gib diesen 6-stelligen Code innerhalb von 15 Minuten ein, um sie zu verifizieren.',
          code,
          details: [['Konto', `@${user.username}`], ['Neue E-Mail', newEmail], ['Gültig', '15 Minuten']],
          ctaLabel: 'Jetzt verifizieren',
          ctaPath: '/account/'
        }).catch(() => ({ sent: false }));
        verificationSent = Boolean(mail.sent);
      }
      return sendJson(res, 200, { user: updated, verificationSent });
    }

    // ── KINDLY PARENTAL CONTROLS & GAMEMONETIZE AI ARCADE ──────────────────
    if (pathname === '/api/kindly/parental' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const existingPinHash = await db.users.getParentalPinHash(user.id);
      if (existingPinHash && !isAdminUser(user)) {
        const curHash = crypto.createHash('sha256').update(String(body.currentPin || '')).digest('hex');
        if (curHash !== existingPinHash) {
          return sendJson(res, 403, { error: 'Aktuelle Eltern-PIN ist falsch.' });
        }
      }
      let nextPinHash = existingPinHash;
      if (body.newPin !== undefined) {
        const cleanPin = String(body.newPin || '').trim();
        if (cleanPin === '') {
          nextPinHash = '';
        } else if (!/^\d{4,8}$/.test(cleanPin)) {
          return sendJson(res, 400, { error: 'Eltern-PIN muss aus 4 bis 8 Ziffern bestehen.' });
        } else {
          nextPinHash = crypto.createHash('sha256').update(cleanPin).digest('hex');
        }
      }
      const maxUsk = [0, 6, 12, 16, 18].includes(Number(body.parent_max_usk)) ? Number(body.parent_max_usk) : Number(user.parent_max_usk ?? 12);
      const dailyLimit = Math.max(15, Math.min(480, Number(body.parent_daily_limit_min ?? user.parent_daily_limit_min ?? 120) || 120));
      const updated = await db.users.updateParentalControls(user.id, {
        parent_pin_hash: nextPinHash,
        parent_max_usk: maxUsk,
        parent_daily_limit_min: dailyLimit,
        parent_block_shooters: body.parent_block_shooters !== undefined ? Boolean(body.parent_block_shooters) : Boolean(user.parent_block_shooters ?? true),
        parent_chat_strict: body.parent_chat_strict !== undefined ? Boolean(body.parent_chat_strict) : Boolean(user.parent_chat_strict ?? true),
        parent_email: String(body.parent_email ?? user.parent_email ?? '').trim().slice(0, 80)
      });
      return sendJson(res, 200, { user: updated });
    }

    if (pathname === '/api/kindly/games' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const feedPage = Math.max(1, Number(parsedUrl.searchParams.get('feedPage') || 1));
      const uiPage = Math.max(1, Number(parsedUrl.searchParams.get('page') || 1));
      const limit = Math.min(36, Math.max(6, Number(parsedUrl.searchParams.get('limit') || 18)));
      const catFilter = String(parsedUrl.searchParams.get('category') || 'all').trim();
      const priceFilter = String(parsedUrl.searchParams.get('priceFilter') || 'all').trim();
      const searchQ = String(parsedUrl.searchParams.get('search') || '').trim().toLowerCase();
      const hideBlocked = parsedUrl.searchParams.get('hideBlocked') !== 'false';

      const rawFeed = await fetchGameMonetizeFeed(feedPage);
      const ownedList = parseUnlockedThemes(user.owned_games);
      const maxUsk = Number(user.parent_max_usk ?? (isKindlyUser(user) ? 12 : 18));
      const blockShooters = Boolean(user.parent_block_shooters ?? isKindlyUser(user));

      const categoriesSet = new Set();
      const classified = rawFeed.map((g) => {
        if (g.category) categoriesSet.add(g.category);
        const rating = getCachedOrHeuristicRating(g);
        const isOwned = rating.priceCoins === 0 || ownedList.includes(String(g.id));
        const shooterBlocked = blockShooters && rating.isShooterOrWeapon;
        const ageBlocked = rating.ageRating > maxUsk;
        const blockedByParent = Boolean(isKindlyUser(user) ? (shooterBlocked || ageBlocked) : (blockShooters && shooterBlocked));
        const blockReason = shooterBlocked
          ? 'Gesperrt: Waffen-/Shooter-Schutz'
          : (ageBlocked ? `Ab ${rating.ageRating} Jahren (Limit: USK ${maxUsk})` : '');
        return {
          id: String(g.id),
          title: g.title,
          description: g.description,
          instructions: g.instructions,
          url: g.url,
          category: g.category || 'Arcade',
          tags: g.tags || '',
          thumb: g.thumb,
          ...rating,
          owned: isOwned,
          blockedByParent,
          blockReason
        };
      });

      const filtered = classified.filter((g) => {
        if (hideBlocked && g.blockedByParent) return false;
        if (catFilter !== 'all' && g.category.toLowerCase() !== catFilter.toLowerCase()) return false;
        if (priceFilter === 'free' && g.priceCoins !== 0) return false;
        if (priceFilter === 'under5' && g.priceCoins > 5) return false;
        if (priceFilter === '10' && g.priceCoins !== 10) return false;
        if (priceFilter === 'premium' && g.priceCoins < 15) return false;
        if (priceFilter === 'owned' && !g.owned) return false;
        if (searchQ && !g.title.toLowerCase().includes(searchQ) && !g.description.toLowerCase().includes(searchQ) && !g.tags.toLowerCase().includes(searchQ)) return false;
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const sliceStart = (Math.min(uiPage, totalPages) - 1) * limit;
      const pageSlice = filtered.slice(sliceStart, sliceStart + limit);

      const enhanced = await enhanceGamesWithGroq(pageSlice);
      const finalGames = enhanced.map((g) => {
        const isOwned = g.priceCoins === 0 || ownedList.includes(g.id);
        const shooterBlocked = blockShooters && g.isShooterOrWeapon;
        const ageBlocked = g.ageRating > maxUsk;
        const blockedByParent = Boolean(isKindlyUser(user) ? (shooterBlocked || ageBlocked) : (blockShooters && shooterBlocked));
        const blockReason = shooterBlocked
          ? 'Gesperrt: Waffen-/Shooter-Schutz'
          : (ageBlocked ? `Ab ${g.ageRating} Jahren (Limit: USK ${maxUsk})` : '');
        return { ...g, owned: isOwned, blockedByParent, blockReason };
      });

      return sendJson(res, 200, {
        games: finalGames,
        total,
        page: Math.min(uiPage, totalPages),
        totalPages,
        categories: Array.from(categoriesSet).sort(),
        coins: Number(user.coins ?? 15),
        ownedGames: ownedList,
        parental: {
          hasPin: Boolean(user.has_parent_pin),
          maxUsk,
          dailyLimitMin: Number(user.parent_daily_limit_min ?? 120),
          blockShooters,
          chatStrict: Boolean(user.parent_chat_strict ?? true),
          parentEmail: user.parent_email || ''
        }
      });
    }

    const gameBuyMatch = pathname.match(/^\/api\/kindly\/games\/([^/]+)\/buy$/);
    if (gameBuyMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const gameId = decodeURIComponent(gameBuyMatch[1]);
      const feed = await fetchGameMonetizeFeed(1);
      const game = feed.find((g) => String(g.id) === gameId);
      if (!game) return sendJson(res, 404, { error: 'Spiel nicht gefunden.' });
      const rating = getCachedOrHeuristicRating(game);
      const maxUsk = Number(user.parent_max_usk ?? (isKindlyUser(user) ? 12 : 18));
      const blockShooters = Boolean(user.parent_block_shooters ?? isKindlyUser(user));
      if ((blockShooters && rating.isShooterOrWeapon) || (isKindlyUser(user) && rating.ageRating > maxUsk)) {
        return sendJson(res, 403, { error: 'Dieses Spiel ist durch deine Jugendschutz-Einstellungen gesperrt.' });
      }
      const ownedList = parseUnlockedThemes(user.owned_games);
      if (ownedList.includes(gameId) || rating.priceCoins === 0) {
        return sendJson(res, 200, { success: true, coins: Number(user.coins ?? 15), ownedGames: ownedList });
      }
      const curCoins = Number(user.coins ?? 15);
      if (curCoins < rating.priceCoins) {
        return sendJson(res, 400, { error: `Nicht genug Coins (${curCoins}/${rating.priceCoins}). Spiele zuerst kostenlose Spiele, um +1 Coin pro Minute zu sammeln!` });
      }
      const nextCoins = curCoins - rating.priceCoins;
      ownedList.push(gameId);
      await db.users.updateCoinsAndGames(user.id, nextCoins, JSON.stringify(ownedList));
      return sendJson(res, 200, { success: true, coins: nextCoins, ownedGames: ownedList });
    }

    const gameBeatMatch = pathname.match(/^\/api\/kindly\/games\/([^/]+)\/heartbeat$/);
    if (gameBeatMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const now = Date.now();
      const lastAward = kindlyCoinCooldownMap.get(user.id) || 0;
      if (now - lastAward < 55000) {
        const waitSec = Math.ceil((55000 - (now - lastAward)) / 1000);
        return sendJson(res, 200, { awarded: 0, coins: Number(user.coins ?? 15), nextInSec: waitSec });
      }
      const perMin = Math.max(0, Number(ownerCfg.gameCoinsPerMinute ?? 1));
      const dailyCap = Math.max(0, Number(ownerCfg.maxDailyCoins ?? 200));
      const todayKey = `${user.id}:${new Date().toISOString().slice(0, 10)}`;
      const earnedToday = Number(dailyCoinTrackerMap.get(todayKey) || 0);
      const grant = (perMin > 0 && dailyCap > 0) ? Math.min(perMin, Math.max(0, dailyCap - earnedToday)) : 0;
      kindlyCoinCooldownMap.set(user.id, now);
      if (grant <= 0) {
        return sendJson(res, 200, { awarded: 0, coins: Number(user.coins ?? 15), nextInSec: 60, dailyCapReached: true });
      }
      dailyCoinTrackerMap.set(todayKey, earnedToday + grant);
      const updated = await db.users.awardCoin(user.id, grant);
      return sendJson(res, 200, { awarded: grant, coins: Number(updated?.coins ?? (Number(user.coins ?? 15) + grant)), nextInSec: 60 });
    }

    if (pathname === '/api/admin/overview' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const [allUsers, activeSessions, recentMsgs, recentEvents] = await Promise.all([
        db.users.listSafe(),
        db.sessions.countAll(),
        db.chat.listRecentAll(100),
        db.dev.listRecentAll(50)
      ]);
      let kindlyUsers = 0;
      let verifiedUsers = 0;
      let adminUsers = 0;
      let waitlistCount = 0;
      let bannedUsers = 0;
      let twoFaUsers = 0;
      let totalCoins = 0;
      for (const u of allUsers) {
        const age = calculateAge(u.birthday);
        if (u.account_type === 'kindly' || (age !== null && age < 18)) kindlyUsers += 1;
        if (u.email_verified) verifiedUsers += 1;
        if (u.role === 'Admin' || isFounderNils(u)) adminUsers += 1;
        if (u.labs_bots_waitlist) waitlistCount += 1;
        if (u.banned && !isFounderNils(u)) bannedUsers += 1;
        if (u.two_fa_enabled) twoFaUsers += 1;
        totalCoins += Number(u.coins ?? 0);
      }
      return sendJson(res, 200, {
        stats: {
          totalUsers: allUsers.length,
          kindlyUsers,
          adultUsers: allUsers.length - kindlyUsers,
          verifiedUsers,
          adminUsers,
          bannedUsers,
          twoFaUsers,
          waitlistCount,
          totalCoins,
          activeSessions,
          recentMessagesCount: recentMsgs.length,
          recentEventsCount: recentEvents.length,
          feedCacheEntries: kindlyFeedCache.size,
          aiRatingCacheEntries: aiGameRatingCache.size,
          uptimeSec: Math.round(process.uptime()),
          memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024))
        },
        permissions: {
          isOwner: isFounderNils(user),
          allowAdminPromoteAdmins: Boolean(isFounderNils(user) || ownerCfg.allowAdminPromoteAdmins),
          allowAdminEditUsers: Boolean(isFounderNils(user) || ownerCfg.allowAdminEditUsers),
          allowAdminDeleteUsers: Boolean(isFounderNils(user) || ownerCfg.allowAdminDeleteUsers),
          allowAdminBanIps: Boolean(isFounderNils(user) || ownerCfg.allowAdminBanIps),
          allowAdminMassEmail: Boolean(isFounderNils(user) || ownerCfg.allowAdminMassEmail),
          allowAdminViewEvents: Boolean(isFounderNils(user) || ownerCfg.allowAdminViewEvents),
          allowAdminClearCache: Boolean(isFounderNils(user) || ownerCfg.allowAdminClearCache),
          allowAdminBotProtection: Boolean(isFounderNils(user) || ownerCfg.allowAdminBotProtection)
        },
        platform: {
          dbMode: process.env.POSTGRES_URL ? 'postgres' : (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY ? 'supabase-rest' : 'sqlite'),
          groqEnabled: Boolean(process.env.GROQ_API_KEY),
          emailEnabled: Boolean(process.env.RESEND_API_KEY),
          env: IS_PROD ? 'production' : 'development',
          lockdownActive: Boolean(ownerCfg.lockdownEnabled),
          readOnlyMode: Boolean(ownerCfg.readOnlyMode)
        }
      });
    }

    if (pathname === '/api/admin/users' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const users = (await db.users.listSafe()).map((u) => {
        let ownedGamesCount = 0;
        try {
          const parsed = JSON.parse(u.owned_games || '[]');
          ownedGamesCount = Array.isArray(parsed) ? parsed.length : 0;
        } catch { ownedGamesCount = 0; }
        const nilsProtected = isFounderNils(u);
        return {
          ...u,
          role: nilsProtected ? 'Admin' : u.role,
          isOwnerProtected: nilsProtected,
          age: calculateAge(u.birthday),
          unlockedThemesList: parseUnlockedThemes(u.unlocked_themes),
          ownedGamesCount
        };
      });
      return sendJson(res, 200, { users });
    }

    if (pathname === '/api/admin/users' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins dürfen Nutzer anlegen.' });
      const body = await readJsonBody(req);
      const rawUsername = String(body.username || '').trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_.-]/g, '');
      const displayName = String(body.display_name || rawUsername).trim().slice(0, 50);
      const email = String(body.email || '').trim().slice(0, 120);
      const password = String(body.password || '');
      if (rawUsername.length < 3) return sendJson(res, 400, { error: 'Benutzername muss mindestens 3 Zeichen haben.' });
      if (password.length < 6) return sendJson(res, 400, { error: 'Passwort muss mindestens 6 Zeichen lang sein.' });
      if (hasReservedNilsName(rawUsername) || hasReservedNilsName(displayName)) {
        return sendJson(res, 403, { error: 'Der Name „Nils“ ist für @nils reserviert.' });
      }
      const conflict = await db.users.findByUsernameOrEmail(rawUsername, email || null);
      if (conflict?.conflict === 'username') return sendJson(res, 409, { error: 'Benutzername ist bereits vergeben.' });
      if (conflict?.conflict === 'email') return sendJson(res, 409, { error: 'Diese E-Mail-Adresse ist bereits registriert.' });
      const isKindly = body.account_type === 'kindly';
      const role = body.role === 'Admin' ? 'Admin' : 'Mitglied';
      const tier = String(body.tier || (role === 'Admin' ? 'ehoser+ Admin' : (isKindly ? 'ehoser Kindly Friendly' : 'ehoser+ Standard'))).trim().slice(0, 40);
      const created = await db.users.create({
        username: rawUsername,
        display_name: displayName || rawUsername,
        email: email || `${rawUsername}@ehoser.de`,
        password_hash: hashPassword(password),
        role,
        tier,
        status_text: 'Online',
        bio: '',
        birthday: /^\d{4}-\d{2}-\d{2}$/.test(String(body.birthday || '')) ? String(body.birthday) : '',
        gender: '',
        account_type: isKindly ? 'kindly' : 'standard',
        active_theme: isKindly ? 'kindly' : 'golden',
        unlocked_themes: role === 'Admin' ? '["all"]' : '[]'
      });
      const targetCoins = Math.max(0, Math.min(999999, Math.round(Number(body.coins ?? 15))));
      if (targetCoins !== 15) {
        await db.users.updateCoinsAndGames(created.id, targetCoins, '[]').catch(() => {});
      }
      const codes = Array.from({ length: 6 }, () => `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
      await db.backupCodes.replaceForUser(created.id, codes).catch(() => {});
      await db.chat.createThread({
        id: `aura-ai-${created.id}`,
        owner_user_id: created.id,
        name: 'Aura AI Assistent',
        category: 'channels',
        badge: 'AI Core',
        subtitle: 'Dein persönlicher ehoser+ KI-Kanal',
        is_bot: true,
        encryption_key: '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase(),
        memberIds: [created.id]
      }).catch(() => {});
      await appendAdminAuditLog(user, 'user.create', `@${created.username}`, `Rolle: ${role}, Typ: ${isKindly ? 'kindly' : 'standard'}, Coins: ${targetCoins}`);
      return sendJson(res, 201, { user: created });
    }

    if (pathname === '/api/admin/users/bulk' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const body = await readJsonBody(req);
      const ids = Array.from(new Set((Array.isArray(body.userIds) ? body.userIds : []).map(Number).filter((n) => Number.isFinite(n) && n > 0)));
      const action = String(body.action || '');
      if (!ids.length) return sendJson(res, 400, { error: 'Keine Nutzer ausgewählt.' });
      let affected = 0;
      let skipped = 0;
      for (const tid of ids) {
        const target = await db.users.findById(tid);
        if (!target) continue;
        if (isFounderNils(target) && ['ban', 'revoke-sessions'].includes(action)) {
          skipped += 1;
          continue;
        }
        if (action === 'grant-coins') {
          const amount = Math.max(-10000, Math.min(100000, Math.round(Number(body.amount ?? 50))));
          const nextCoins = Math.max(0, Math.min(999999, Number(target.coins ?? 0) + amount));
          await db.users.updateCoinsAndGames(tid, nextCoins, typeof target.owned_games === 'string' ? target.owned_games : JSON.stringify(target.owned_games || []));
          affected += 1;
        } else if (action === 'unlock-themes') {
          const pinHash = await db.users.getParentalPinHash(tid);
          await db.users.adminUpdate(tid, {
            display_name: target.display_name,
            email: target.email || '',
            email_verified: Boolean(target.email_verified),
            birthday: target.birthday || '',
            role: target.role,
            tier: target.tier,
            active_theme: target.active_theme || 'golden',
            account_type: target.account_type || 'standard',
            lgbtqia_perks: true,
            unlocked_themes: JSON.stringify(['all']),
            gender: target.gender || '',
            coins: Number(target.coins ?? 0),
            labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
            parent_max_usk: Number(target.parent_max_usk ?? 12),
            parent_block_shooters: Boolean(target.parent_block_shooters),
            parent_pin_hash: pinHash
          });
          affected += 1;
        } else if (action === 'revoke-sessions') {
          if (tid === Number(user.id)) {
            await db.sessions.deleteAllExcept(tid, user.sessionId || '');
          } else {
            await db.sessions.deleteAllForUser(tid);
          }
          affected += 1;
        } else if (action === 'ban' || action === 'unban') {
          if (tid === Number(user.id)) { skipped += 1; continue; }
          const shouldBan = action === 'ban';
          const reason = String(body.reason || 'Bulk-Moderation durch Admin').trim().slice(0, 160);
          await db.users.setBan(tid, shouldBan, shouldBan ? reason : '');
          if (shouldBan) await db.sessions.deleteAllForUser(tid);
          affected += 1;
        }
      }
      await appendAdminAuditLog(user, `users.bulk.${action}`, `${affected} Nutzer`, body.amount !== undefined ? `Betrag: ${body.amount}` : (skipped ? `${skipped} übersprungen` : ''));
      return sendJson(res, 200, { success: true, affected, skipped });
    }

    const adminUserSessionsMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/sessions$/);
    if (adminUserSessionsMatch && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const targetId = Number(adminUserSessionsMatch[1]);
      const [sessions, vault] = await Promise.all([
        db.sessions.listByUser(targetId),
        getSecretsVault(targetId)
      ]);
      return sendJson(res, 200, {
        sessions,
        secretsMeta: {
          hasPasscode: Boolean(vault.passcodeHash),
          secretsCount: vault.secrets.length,
          trustedCount: vault.trustedUsers.length
        }
      });
    }

    const adminUserSingleSessMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/sessions\/([^/]+)$/);
    if (adminUserSingleSessMatch && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const targetId = Number(adminUserSingleSessMatch[1]);
      const sessId = decodeURIComponent(adminUserSingleSessMatch[2]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target) && !isFounderNils(user)) {
        return reflectBanOnAttacker(req, res, user, 'Versuchter Sitzungsabbruch gegen @nils', startMs);
      }
      await db.sessions.deleteById(sessId, targetId);
      await appendAdminAuditLog(user, 'session.revoke_one', `@${target.username}`, sessId);
      return sendJson(res, 200, { success: true });
    }

    const adminUserResetSecretsMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/reset-secrets$/);
    if (adminUserResetSecretsMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const targetId = Number(adminUserResetSecretsMatch[1]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target) && !isFounderNils(user)) {
        return reflectBanOnAttacker(req, res, user, 'Versuchter Secrets-Reset gegen @nils', startMs);
      }
      const vault = await getSecretsVault(targetId);
      for (const t of vault.trustedUsers) {
        await removeOwnerFromSharedIndex(t.userId, targetId);
      }
      await saveSecretsVault(targetId, {
        passcodeHash: '',
        passcodeVersion: Number(vault.passcodeVersion || 1) + 1,
        secrets: [],
        trustedUsers: []
      });
      await appendAdminAuditLog(user, 'secrets.reset', `@${target.username}`, `${vault.secrets.length} Geheimnisse zurückgesetzt`);
      return sendJson(res, 200, { success: true });
    }

    const adminUserMessagesMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/messages$/);
    if (adminUserMessagesMatch && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const targetId = Number(adminUserMessagesMatch[1]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target) && !isFounderNils(user)) {
        return reflectBanOnAttacker(req, res, user, 'Versuchte Nachrichtenlöschung gegen @nils', startMs);
      }
      await db.chat.deleteMessagesByUser(targetId);
      await appendAdminAuditLog(user, 'messages.delete_by_user', `@${target.username}`, `Alle Chat-Nachrichten von #${targetId} gelöscht`);
      return sendJson(res, 200, { success: true });
    }

    const adminQuickActionMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/quick-action$/);
    if (adminQuickActionMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminEditUsers === false) {
        return sendJson(res, 403, { error: 'Admin-Nutzeraktionen wurden vom Eigentümer deaktiviert.' });
      }
      const targetId = Number(adminQuickActionMatch[1]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target)) {
        if (!isFounderNils(user)) {
          return reflectBanOnAttacker(req, res, user, 'Versuchte Schnell-Aktion gegen unantastbaren Eigentümer @nils', startMs);
        }
        return sendJson(res, 403, { error: '@nils Konto ist im Admin-Bereich absolut schreibgeschützt.' });
      }
      const body = await readJsonBody(req);
      const action = String(body.action || '');
      if (action === 'add_coins') {
        const delta = Math.max(-5000, Math.min(5000, Math.round(Number(body.delta || 10))));
        const nextCoins = Math.max(0, Math.min(999999, Number(target.coins ?? 15) + delta));
        const updated = await db.users.adminUpdate(targetId, {
          ...target,
          email_verified: Boolean(target.email_verified),
          lgbtqia_perks: Boolean(target.lgbtqia_perks),
          labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
          parent_block_shooters: Boolean(target.parent_block_shooters),
          unlocked_themes: typeof target.unlocked_themes === 'string' ? target.unlocked_themes : JSON.stringify(target.unlocked_themes || []),
          coins: nextCoins,
          parent_pin_hash: await db.users.getParentalPinHash(targetId)
        });
        return sendJson(res, 200, { success: true, user: updated, message: `Coins für @${target.username}: ${nextCoins}` });
      }
      if (action === 'toggle_verify') {
        const nextVer = !Boolean(target.email_verified);
        const updated = await db.users.adminUpdate(targetId, {
          ...target,
          email_verified: nextVer,
          lgbtqia_perks: Boolean(target.lgbtqia_perks),
          labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
          parent_block_shooters: Boolean(target.parent_block_shooters),
          unlocked_themes: typeof target.unlocked_themes === 'string' ? target.unlocked_themes : JSON.stringify(target.unlocked_themes || []),
          parent_pin_hash: await db.users.getParentalPinHash(targetId)
        });
        return sendJson(res, 200, { success: true, user: updated, message: `E-Mail-Status für @${target.username}: ${nextVer ? 'Verifiziert' : 'Unverifiziert'}` });
      }
      if (action === 'reset_2fa') {
        await db.users.setTwoFa(targetId, false);
        return sendJson(res, 200, { success: true, message: `2FA für @${target.username} zurückgesetzt.` });
      }
      if (action === 'reset_parent_pin') {
        await db.users.adminUpdate(targetId, {
          ...target,
          email_verified: Boolean(target.email_verified),
          lgbtqia_perks: Boolean(target.lgbtqia_perks),
          labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
          parent_block_shooters: Boolean(target.parent_block_shooters),
          unlocked_themes: typeof target.unlocked_themes === 'string' ? target.unlocked_themes : JSON.stringify(target.unlocked_themes || []),
          parent_pin_hash: ''
        });
        return sendJson(res, 200, { success: true, message: `Eltern-PIN für @${target.username} gelöscht.` });
      }
      if (action === 'clear_profile_bio') {
        const updated = await db.users.updateProfile(targetId, {
          display_name: target.display_name,
          email: target.email || '',
          status_text: 'Online',
          bio: '',
          avatar_url: '',
          birthday: target.birthday || '',
          city: '',
          tagline: '',
          email_alerts_security: Boolean(target.email_alerts_security),
          email_alerts_messages: Boolean(target.email_alerts_messages),
          email_verified: Boolean(target.email_verified),
          gender: target.gender || '',
          active_theme: target.active_theme || 'golden'
        });
        return sendJson(res, 200, { success: true, user: updated, message: `Bio & Avatar von @${target.username} bereinigt.` });
      }
      if (action === 'unlock_all_themes') {
        const updated = await db.users.adminUpdate(targetId, {
          ...target,
          email_verified: Boolean(target.email_verified),
          lgbtqia_perks: true,
          labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
          parent_block_shooters: Boolean(target.parent_block_shooters),
          unlocked_themes: JSON.stringify(['all', 'lgbtqia']),
          parent_pin_hash: await db.users.getParentalPinHash(targetId)
        });
        return sendJson(res, 200, { success: true, user: updated, message: `Alle Themes für @${target.username} freigeschaltet.` });
      }
      if (action === 'switch_account_type') {
        const nextType = target.account_type === 'kindly' ? 'standard' : 'kindly';
        const updated = await db.users.adminUpdate(targetId, {
          ...target,
          account_type: nextType,
          active_theme: nextType === 'kindly' ? 'kindly' : 'golden',
          tier: nextType === 'kindly' ? 'ehoser Kindly Friendly' : 'ehoser+ Standard',
          email_verified: Boolean(target.email_verified),
          lgbtqia_perks: Boolean(target.lgbtqia_perks),
          labs_bots_waitlist: Boolean(target.labs_bots_waitlist),
          parent_block_shooters: nextType === 'kindly',
          unlocked_themes: typeof target.unlocked_themes === 'string' ? target.unlocked_themes : JSON.stringify(target.unlocked_themes || []),
          parent_pin_hash: await db.users.getParentalPinHash(targetId)
        });
        return sendJson(res, 200, { success: true, user: updated, message: `@${target.username} auf ${nextType.toUpperCase()} umgestellt.` });
      }
      if (action === 'get_sessions') {
        const sessions = await db.sessions.listByUser(targetId);
        return sendJson(res, 200, { success: true, sessions });
      }
      if (action === 'get_ai_memory') {
        const memory = await getUserAiMemory(targetId);
        return sendJson(res, 200, { success: true, memory });
      }
      if (action === 'clear_ai_memory') {
        await saveUserAiMemory(targetId, normalizeUserAiMemory({}));
        return sendJson(res, 200, { success: true, message: `KI-Erinnerungen von @${target.username} gelöscht.` });
      }
      return sendJson(res, 400, { error: 'Unbekannte Schnell-Aktion.' });
    }

    const adminUserActionMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/(reset-password|revoke-sessions|ban)$/);
    if (adminUserActionMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminEditUsers === false) {
        return sendJson(res, 403, { error: 'Admin-Bearbeitung wurde vom Eigentümer deaktiviert.' });
      }
      const targetId = Number(adminUserActionMatch[1]);
      const action = adminUserActionMatch[2];
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target)) {
        if (!isFounderNils(user)) {
          return reflectBanOnAttacker(req, res, user, `Versuchter Admin-Eingriff (${action}) gegen @nils`, startMs);
        }
        return sendJson(res, 403, { error: '@nils ist unantastbar – Passwort-Reset, Session-Widerruf oder Sperre sind für @nils im Admin-Panel gesperrt.' });
      }
      if (action === 'reset-password') {
        const body = await readJsonBody(req);
        const pw = String(body.password || '');
        const minPw = Number(ownerCfg.minPasswordLength || 6);
        if (pw.length < minPw) return sendJson(res, 400, { error: `Passwort muss mindestens ${minPw} Zeichen lang sein.` });
        await db.users.updatePassword(targetId, hashPassword(pw));
        await appendAdminAuditLog(user, 'user.reset_password', `@${target.username}`);
        return sendJson(res, 200, { success: true, message: `Passwort für @${target.username} neu gesetzt.` });
      }
      if (action === 'revoke-sessions') {
        await db.sessions.deleteAllForUser(targetId);
        await appendAdminAuditLog(user, 'user.revoke_sessions', `@${target.username}`);
        return sendJson(res, 200, { success: true, message: `Alle Sitzungen von @${target.username} beendet.` });
      }
      if (action === 'ban') {
        if (targetId === Number(user.id)) return sendJson(res, 400, { error: 'Du kannst dich nicht selbst bannen.' });
        const body = await readJsonBody(req);
        const shouldBan = body.banned !== false;
        const reason = String(body.reason || '').trim().slice(0, 160);
        const updatedBan = await db.users.setBan(targetId, shouldBan, shouldBan ? reason : '');
        if (shouldBan) {
          await db.sessions.deleteAllForUser(targetId);
          if (body.banIp && target.last_ip) {
            await db.bans.banIp(target.last_ip, reason || `User @${target.username}`, user.username);
          }
        }
        await appendAdminAuditLog(user, shouldBan ? 'user.ban' : 'user.unban', `@${target.username}`, reason || (body.banIp ? 'inkl. IP-Ban' : ''));
        return sendJson(res, 200, { success: true, user: updatedBan, ipBanned: Boolean(shouldBan && body.banIp && target.last_ip) });
      }
    }

    if (pathname === '/api/admin/sessions' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const sessions = await db.sessions.listAll(120);
      return sendJson(res, 200, { sessions });
    }

    const adminSessMatch = pathname.match(/^\/api\/admin\/sessions\/([^/]+)$/);
    if (adminSessMatch && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const sessId = decodeURIComponent(adminSessMatch[1]);
      const allSess = await db.sessions.listAll(200);
      const targetSess = allSess.find((s) => s.id === sessId);
      if (targetSess && String(targetSess.username || '').toLowerCase() === 'nils') {
        if (!isFounderNils(user)) {
          return reflectBanOnAttacker(req, res, user, 'Versuchtes Beenden einer @nils-Sitzung', startMs);
        }
        return sendJson(res, 403, { error: 'Sitzungen von @nils können nicht über die Admin-Tabelle getrennt werden.' });
      }
      await db.sessions.deleteByIdAdmin(sessId);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/admin/bans' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const ips = await db.bans.listIps();
      return sendJson(res, 200, { ips });
    }

    if (pathname === '/api/admin/bans' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBanIps === false) {
        return sendJson(res, 403, { error: 'IP-Bans durch Admins wurden vom Eigentümer deaktiviert.' });
      }
      const body = await readJsonBody(req);
      const ip = String(body.ip || '').trim();
      const reason = String(body.reason || '').trim().slice(0, 160);
      if (!ip) return sendJson(res, 400, { error: 'IP-Adresse erforderlich.' });
      const nilsAcc = await db.users.findAuthByIdentifier('nils').catch(() => null);
      const targetsNilsIp = Boolean(nilsAcc && nilsAcc.last_ip && ip === String(nilsAcc.last_ip).trim());
      if (targetsNilsIp || /^@?nils$/i.test(ip) || (ownerCfg.lockdownLockedByIp && ownerSuite.normalizeIpAddr(ip) === ownerSuite.normalizeIpAddr(ownerCfg.lockdownLockedByIp))) {
        return reflectBanOnAttacker(req, res, user, 'Versuchter IP-Ban gegen @nils', startMs);
      }
      const entry = await db.bans.banIp(ip, reason, user.username);
      await appendAdminAuditLog(user, 'ip.ban', ip, reason);
      return sendJson(res, 200, { success: true, entry });
    }

    if (pathname === '/api/admin/bans' && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBanIps === false) {
        return sendJson(res, 403, { error: 'IP-Ban-Verwaltung wurde vom Eigentümer deaktiviert.' });
      }
      const qIp = String(parsedUrl.searchParams.get('ip') || '').trim();
      let ip = qIp;
      if (!ip) {
        const body = await readJsonBody(req);
        ip = String(body.ip || '').trim();
      }
      if (!ip) return sendJson(res, 400, { error: 'IP-Adresse erforderlich.' });
      await db.bans.unbanIp(ip);
      await appendAdminAuditLog(user, 'ip.unban', ip);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/admin/bans/clear' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBanIps === false) {
        return sendJson(res, 403, { error: 'IP-Ban-Verwaltung wurde vom Eigentümer deaktiviert.' });
      }
      await db.bans.clearAllIps();
      return sendJson(res, 200, { success: true });
    }

    const adminUserMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch && method === 'PATCH') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins dürfen Nutzer bearbeiten.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminEditUsers === false) {
        return sendJson(res, 403, { error: 'Admin-Nutzerbearbeitung wurde vom Eigentümer deaktiviert.' });
      }
      const targetId = Number(adminUserMatch[1]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target)) {
        if (!isFounderNils(user)) {
          return reflectBanOnAttacker(req, res, user, 'Versuchte Änderung/Degradierung von @nils', startMs);
        }
        return sendJson(res, 403, { error: '@nils Konto ist absolut unantastbar – im Admin-Bereich darf an @nils nichts geändert werden.' });
      }
      const body = await readJsonBody(req);
      const requestedRole = body.role === 'Admin' ? 'Admin' : (body.role === 'Mitglied' ? 'Mitglied' : target.role);
      if (!isFounderNils(user) && !ownerCfg.allowAdminPromoteAdmins && requestedRole !== target.role && (requestedRole === 'Admin' || target.role === 'Admin')) {
        return sendJson(res, 403, { error: 'Nur Eigentümer @nils darf Admin-Rechte vergeben oder entfernen.' });
      }
      const nextBirthday = body.birthday !== undefined ? String(body.birthday || '').trim() : (target.birthday || '');
      const validBirthday = /^\d{4}-\d{2}-\d{2}$/.test(nextBirthday) ? nextBirthday : '';
      const computedAge = validBirthday ? calculateAge(validBirthday) : null;
      let nextAccountType = body.account_type !== undefined ? (body.account_type === 'kindly' ? 'kindly' : 'standard') : (target.account_type || 'standard');
      if (body.birthday !== undefined && computedAge !== null) {
        nextAccountType = computedAge < Number(ownerCfg.kindlyAgeCutoff || 18) ? 'kindly' : 'standard';
      }
      const unlockedArr = body.unlocked_themes !== undefined
        ? (Array.isArray(body.unlocked_themes) ? body.unlocked_themes : parseUnlockedThemes(body.unlocked_themes))
        : parseUnlockedThemes(target.unlocked_themes);
      const nextLgbtqia = body.lgbtqia_perks !== undefined ? Boolean(body.lgbtqia_perks) : (Boolean(target.lgbtqia_perks) || unlockedArr.includes('lgbtqia') || unlockedArr.includes('all'));
      const existingPinHash = body.resetParentPin ? '' : await db.users.getParentalPinHash(targetId);
      const nextCoins = body.coins !== undefined && Number.isFinite(Number(body.coins)) ? Math.max(0, Math.min(999999, Math.round(Number(body.coins)))) : Number(target.coins ?? 15);
      const nextUsk = body.parent_max_usk !== undefined && Number.isFinite(Number(body.parent_max_usk)) ? Number(body.parent_max_usk) : Number(target.parent_max_usk ?? 12);
      const nextAdminDispName = String(body.display_name || target.display_name).trim().slice(0, 50);
      if (hasReservedNilsName(nextAdminDispName)) {
        return sendJson(res, 400, { error: 'Kein anderer Nutzer darf „Nils“ im Namen haben.' });
      }
      const updated = await db.users.adminUpdate(targetId, {
        display_name: nextAdminDispName,
        email: body.email !== undefined ? String(body.email || '').trim().slice(0, 120) : (target.email || ''),
        email_verified: body.email_verified !== undefined ? Boolean(body.email_verified) : Boolean(target.email_verified),
        birthday: validBirthday,
        role: requestedRole,
        tier: String(body.tier || (nextAccountType === 'kindly' ? 'ehoser Kindly Friendly' : target.tier)).trim().slice(0, 40),
        active_theme: String(body.active_theme || target.active_theme || (nextAccountType === 'kindly' ? 'kindly' : 'golden')),
        account_type: nextAccountType,
        lgbtqia_perks: nextLgbtqia,
        unlocked_themes: JSON.stringify([...new Set(unlockedArr)]),
        gender: body.gender !== undefined ? String(body.gender || '') : (target.gender || ''),
        coins: nextCoins,
        labs_bots_waitlist: body.labs_bots_waitlist !== undefined ? Boolean(body.labs_bots_waitlist) : Boolean(target.labs_bots_waitlist),
        parent_max_usk: nextUsk,
        parent_block_shooters: body.parent_block_shooters !== undefined ? Boolean(body.parent_block_shooters) : Boolean(target.parent_block_shooters),
        parent_pin_hash: existingPinHash
      });
      await appendAdminAuditLog(user, 'user.update', `@${target.username}`, `Rolle: ${updated.role}, Coins: ${updated.coins}`);
      return sendJson(res, 200, { user: updated });
    }

    if (adminUserMatch && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins dürfen Nutzer löschen.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminDeleteUsers === false) {
        return sendJson(res, 403, { error: 'Nutzerlöschung durch Admins wurde vom Eigentümer deaktiviert.' });
      }
      const targetId = Number(adminUserMatch[1]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target)) {
        if (!isFounderNils(user)) {
          return reflectBanOnAttacker(req, res, user, 'Versuchte Kontolöschung gegen @nils', startMs);
        }
        return sendJson(res, 403, { error: '@nils kann niemals gelöscht werden.' });
      }
      if (targetId === Number(user.id)) return sendJson(res, 400, { error: 'Du kannst dein eigenes Admin-Konto hier nicht löschen.' });
      await db.users.deleteById(targetId);
      await appendAdminAuditLog(user, 'user.delete', `@${target.username}`, `ID #${targetId}`);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/admin/messages' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const messages = await db.chat.listRecentAll(80);
      return sendJson(res, 200, { messages });
    }

    const adminMsgMatch = pathname.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (adminMsgMatch && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      await db.chat.deleteMessageById(Number(adminMsgMatch[1]));
      await appendAdminAuditLog(user, 'message.delete', `#${adminMsgMatch[1]}`);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/admin/events' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminViewEvents === false) {
        return sendJson(res, 403, { error: 'System-Events wurden vom Eigentümer für Admins gesperrt.' });
      }
      const events = await db.dev.listRecentAll(100);
      return sendJson(res, 200, { events });
    }

    if (pathname === '/api/admin/events/clear' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminViewEvents === false) {
        return sendJson(res, 403, { error: 'Event-Verwaltung wurde vom Eigentümer gesperrt.' });
      }
      await db.dev.clearEvents();
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/admin/email' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const body = await readJsonBody(req);
      const mode = body.mode === 'broadcast' ? 'broadcast' : 'single';
      if (mode === 'broadcast' && !isFounderNils(user) && ownerCfg.allowAdminMassEmail === false) {
        return sendJson(res, 403, { error: 'Massen-E-Mails wurden vom Eigentümer für Admins deaktiviert.' });
      }
      const subject = String(body.subject || '').trim().slice(0, 120);
      const message = String(body.message || '').trim().slice(0, 2000);
      if (!subject || !message) return sendJson(res, 400, { error: 'Betreff und Nachricht sind erforderlich.' });
      let recipients = [];
      if (mode === 'broadcast') {
        const allUsers = await db.users.listSafe();
        recipients = allUsers.filter((u) => u.email && u.email.includes('@')).map((u) => u.email.trim());
      } else {
        const to = String(body.to || '').trim();
        if (!to.includes('@')) return sendJson(res, 400, { error: 'Gültige Empfänger-E-Mail erforderlich.' });
        recipients = [to];
      }
      recipients = [...new Set(recipients)];
      if (!recipients.length) return sendJson(res, 400, { error: 'Keine gültigen E-Mail-Adressen gefunden.' });
      let sentCount = 0;
      let failedCount = 0;
      let lastReason = '';
      for (const to of recipients) {
        const r = await sendGoldenEmail({
          to,
          subject: `👑 ehoser+ Admin: ${subject}`,
          badge: 'ADMIN NACHRICHT',
          heading: subject,
          intro: message,
          ctaLabel: 'Zur Plattform',
          ctaPath: '/'
        });
        if (r?.sent) sentCount += 1;
        else {
          failedCount += 1;
          lastReason = r?.reason || 'Versand fehlgeschlagen';
        }
      }
      await appendAdminAuditLog(user, mode === 'broadcast' ? 'email.broadcast' : 'email.single', mode === 'broadcast' ? `${sentCount}/${recipients.length} Empfänger` : recipients[0], subject);
      return sendJson(res, 200, { sentCount, failedCount, total: recipients.length, reason: lastReason });
    }

    if (pathname === '/api/admin/ai-instructions' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const [globalInstructions, savedBotInstructions] = await Promise.all([
        getAiSettingCached('global_ai_instructions'),
        getAiSettingCached('ehoser_bot_instructions')
      ]);
      return sendJson(res, 200, {
        globalInstructions,
        botInstructions: savedBotInstructions || DEFAULT_EHOSER_BOT_SYSTEM,
        defaultBotInstructions: DEFAULT_EHOSER_BOT_SYSTEM
      });
    }

    if (pathname === '/api/admin/ai-instructions' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBotProtection === false) {
        return sendJson(res, 403, { error: 'KI-Anweisungs-Bearbeitung wurde vom Eigentümer gesperrt.' });
      }
      const body = await readJsonBody(req);
      const [globalInstructions, botInstructions] = await Promise.all([
        saveAiSetting('global_ai_instructions', body.globalInstructions ?? ''),
        saveAiSetting('ehoser_bot_instructions', body.botInstructions ?? DEFAULT_EHOSER_BOT_SYSTEM)
      ]);
      return sendJson(res, 200, { success: true, globalInstructions, botInstructions });
    }

    if (pathname === '/api/admin/bot-protection' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      const [protectedNames, alerts] = await Promise.all([
        getProtectedNamesList(),
        getProtectedBotAlerts()
      ]);
      return sendJson(res, 200, { protectedNames, alerts });
    }

    if (pathname === '/api/admin/bot-protection' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBotProtection === false) {
        return sendJson(res, 403, { error: 'Bot-Schutz-Verwaltung wurde vom Eigentümer gesperrt.' });
      }
      const body = await readJsonBody(req);
      const protectedNames = normalizeProtectedNamesList(body.protectedNames ?? body.names ?? []);
      await saveAiSetting('ehoser_bot_protected_names', JSON.stringify(protectedNames));
      return sendJson(res, 200, { success: true, protectedNames });
    }

    if (pathname === '/api/admin/bot-protection/alerts' && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminBotProtection === false) {
        return sendJson(res, 403, { error: 'Bot-Schutz-Verwaltung wurde vom Eigentümer gesperrt.' });
      }
      const alertId = String(parsedUrl.searchParams.get('id') || '').trim();
      if (!alertId) {
        await saveAiSetting('ehoser_bot_protected_alerts', '[]');
        return sendJson(res, 200, { success: true, alerts: [] });
      }
      const alerts = (await getProtectedBotAlerts()).filter((a) => a && a.id !== alertId);
      await saveAiSetting('ehoser_bot_protected_alerts', JSON.stringify(alerts));
      return sendJson(res, 200, { success: true, alerts });
    }

    if (pathname === '/api/admin/cache/clear' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur aktive Admins haben Zugriff.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminClearCache === false) {
        return sendJson(res, 403, { error: 'Cache-Reset wurde vom Eigentümer für Admins gesperrt.' });
      }
      const feedCleared = kindlyFeedCache.size;
      const aiCleared = aiGameRatingCache.size;
      kindlyFeedCache.clear();
      aiGameRatingCache.clear();
      sitemapXmlCache = { val: '', ts: 0, loaded: false };
      aiSystemTextCache = { val: '', ts: 0, loaded: false };
      await appendAdminAuditLog(user, 'cache.clear', 'Feed, AI Ratings, Sitemap & KI-Text', `Feed: ${feedCleared}, KI: ${aiCleared}`);
      return sendJson(res, 200, { success: true, feedCleared, aiCleared });
    }

    if (pathname === '/api/admin/platform' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const cfg = await getPlatformConfig();
      return sendJson(res, 200, {
        config: cfg,
        activeGateCode: cfg.gateCodeOverride || ACCESS_GATE_CODE,
        defaultGateCode: ACCESS_GATE_CODE
      });
    }

    if (pathname === '/api/admin/platform' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const body = await readJsonBody(req);
      const cur = await getPlatformConfig();
      let nextGate = cur.gateCodeOverride;
      if (body.gateCodeOverride !== undefined) {
        const g = String(body.gateCodeOverride || '').trim();
        if (g !== '' && (g.length < 4 || g.length > 32)) {
          return sendJson(res, 400, { error: 'Gate-Code muss leer (Standard) oder 4–32 Zeichen lang sein.' });
        }
        nextGate = g;
      }
      const saved = await savePlatformConfig({
        maintenanceMode: body.maintenanceMode !== undefined ? Boolean(body.maintenanceMode) : cur.maintenanceMode,
        maintenanceMessage: body.maintenanceMessage !== undefined ? body.maintenanceMessage : cur.maintenanceMessage,
        registrationEnabled: body.registrationEnabled !== undefined ? Boolean(body.registrationEnabled) : cur.registrationEnabled,
        gateCodeOverride: nextGate,
        announcement: body.announcement !== undefined ? body.announcement : cur.announcement
      });
      await appendAdminAuditLog(
        user,
        'platform.update',
        `Wartung=${saved.maintenanceMode ? 'AN' : 'AUS'}, Reg=${saved.registrationEnabled ? 'AN' : 'AUS'}`,
        `Banner=${saved.announcement.type}${saved.gateCodeOverride ? ', CustomGate=gesetzt' : ''}`
      );
      return sendJson(res, 200, {
        success: true,
        config: saved,
        activeGateCode: saved.gateCodeOverride || ACCESS_GATE_CODE
      });
    }

    if (pathname === '/api/admin/sitemap' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const data = await getSitemapXml(true);
      return sendJson(res, 200, {
        xml: data.xml,
        defaultXml: getDefaultSitemapXml(),
        isCustom: data.isCustom,
        publicUrl: `${APP_PUBLIC_URL}/sitemap.xml`,
        maxBytes: SITEMAP_MAX_BYTES
      });
    }

    if (pathname === '/api/admin/sitemap' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const body = await readJsonBody(req);
      try {
        const saved = await saveSitemapXml(body.xml);
        const urlCount = (saved.xml.match(/<url\b/gi) || []).length;
        await appendAdminAuditLog(user, 'sitemap.update', '/sitemap.xml', `${urlCount} URLs, ${Buffer.byteLength(saved.xml, 'utf8')} Bytes`);
        return sendJson(res, 200, {
          success: true,
          xml: saved.xml,
          defaultXml: getDefaultSitemapXml(),
          isCustom: saved.isCustom,
          publicUrl: `${APP_PUBLIC_URL}/sitemap.xml`,
          maxBytes: SITEMAP_MAX_BYTES
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || 'Ungültige Sitemap.' });
      }
    }

    if (pathname === '/api/admin/sitemap/reset' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const data = await resetSitemapXml();
      await appendAdminAuditLog(user, 'sitemap.reset', '/sitemap.xml', 'Auf Standard zurückgesetzt');
      return sendJson(res, 200, {
        success: true,
        xml: data.xml,
        defaultXml: getDefaultSitemapXml(),
        isCustom: data.isCustom,
        publicUrl: `${APP_PUBLIC_URL}/sitemap.xml`,
        maxBytes: SITEMAP_MAX_BYTES
      });
    }

    if (pathname === '/api/admin/ai-text' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const data = await getAiSystemText(true);
      return sendJson(res, 200, {
        text: data.text,
        defaultText: getDefaultAiSystemText(),
        isCustom: data.isCustom,
        publicUrl: `${APP_PUBLIC_URL}/llms.txt`,
        maxBytes: AI_TEXT_MAX_BYTES
      });
    }

    if (pathname === '/api/admin/ai-text' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const body = await readJsonBody(req);
      try {
        const saved = await saveAiSystemText(body.text);
        await appendAdminAuditLog(user, 'ai_text.update', '/llms.txt', `${Buffer.byteLength(saved.text, 'utf8')} Bytes`);
        return sendJson(res, 200, {
          success: true,
          text: saved.text,
          defaultText: getDefaultAiSystemText(),
          isCustom: saved.isCustom,
          publicUrl: `${APP_PUBLIC_URL}/llms.txt`,
          maxBytes: AI_TEXT_MAX_BYTES
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || 'Ungültiger Text.' });
      }
    }

    if (pathname === '/api/admin/ai-text/reset' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const data = await resetAiSystemText();
      await appendAdminAuditLog(user, 'ai_text.reset', '/llms.txt', 'Auf Standard zurückgesetzt');
      return sendJson(res, 200, {
        success: true,
        text: data.text,
        defaultText: getDefaultAiSystemText(),
        isCustom: data.isCustom,
        publicUrl: `${APP_PUBLIC_URL}/llms.txt`,
        maxBytes: AI_TEXT_MAX_BYTES
      });
    }

    if (pathname === '/api/admin/sessions/revoke-all' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const allUsers = await db.users.listSafe();
      let affected = 0;
      for (const u of allUsers) {
        if (isFounderNils(u) && !isFounderNils(user)) continue;
        if (Number(u.id) === Number(user.id)) {
          await db.sessions.deleteAllExcept(u.id, user.sessionId || '');
        } else {
          await db.sessions.deleteAllForUser(u.id);
        }
        affected += 1;
      }
      await appendAdminAuditLog(user, 'sessions.revoke_all', `${affected} Konten`, 'Globaler Notfall-Logout');
      return sendJson(res, 200, { success: true, affected });
    }

    if (pathname === '/api/admin/audit' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const logs = await getAdminAuditLog();
      return sendJson(res, 200, { logs });
    }

    if (pathname === '/api/admin/audit' && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      await db.settings.set('admin_audit_log_v1', '[]');
      await appendAdminAuditLog(user, 'audit.cleared', 'Admin-Audit-Log');
      return sendJson(res, 200, { success: true, logs: await getAdminAuditLog() });
    }

    if (pathname === '/api/admin/rate-limits' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const now = Date.now();
      const entries = [];
      for (const [key, val] of rateLimitStore.entries()) {
        if (val.resetAt > now) {
          entries.push({
            key,
            count: val.count,
            retryAfterSec: Math.ceil((val.resetAt - now) / 1000)
          });
        } else {
          rateLimitStore.delete(key);
        }
      }
      return sendJson(res, 200, { entries });
    }

    if (pathname === '/api/admin/rate-limits' && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user)) return sendJson(res, 403, { error: 'Nur Admins haben Zugriff.' });
      const key = String(parsedUrl.searchParams.get('key') || '').trim();
      if (key) {
        rateLimitStore.delete(key);
        await appendAdminAuditLog(user, 'ratelimit.clear_one', key);
      } else {
        const cnt = rateLimitStore.size;
        rateLimitStore.clear();
        await appendAdminAuditLog(user, 'ratelimit.clear_all', `${cnt} Einträge`);
      }
      return sendJson(res, 200, { success: true });
    }

    // ── EXCLUSIVE @nils OWNER SOVEREIGN SUITE (/api/owner/*) ─────────────────
    if (pathname === '/api/owner/state' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isFounderNils(user)) {
        return sendJson(res, 403, { error: 'Nur Eigentümer @nils hat Zugriff auf den Eigentümer-Bereich.' });
      }
      const currentIp = ownerSuite.normalizeIpAddr(getClientIp(req));
      const cookies = parseCookies(req);
      const curDevTok = cookies.ehoser_owner_device ? verifyToken(cookies.ehoser_owner_device) : null;
      const [cfg, devices, auditLog, allUsers, activeSessions, ipBans] = await Promise.all([
        getOwnerConfig(true),
        getOwnerTrustedDevices(),
        getOwnerAuditLog(),
        db.users.listSafe(),
        db.sessions.listAll(100),
        db.bans.listIps()
      ]);
      const revokedSet = new Set(cfg.revokedDeviceIds || []);
      const decoratedDevices = devices.map((d) => ({
        ...d,
        revoked: revokedSet.has(d.deviceId),
        isCurrentDevice: Boolean(curDevTok && curDevTok.deviceId === d.deviceId)
      }));
      return sendJson(res, 200, {
        config: cfg,
        currentIp,
        currentDeviceId: curDevTok?.deviceId || '',
        trustedDevices: decoratedDevices,
        lockdownHits: ownerLockdownHits,
        lockdownLog: ownerLockdownLog.slice(0, 60),
        auditLog: auditLog.slice(0, 50),
        ipBans,
        activeSessions,
        admins: allUsers.filter((u) => u.role === 'Admin' || isFounderNils(u)).map((u) => ({
          id: u.id, username: u.username, display_name: u.display_name, last_ip: u.last_ip || '', isOwner: isFounderNils(u)
        })),
        telemetry: {
          uptimeSec: Math.round(process.uptime()),
          memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
          rateLimitEntries: rateLimitStore.size,
          chatSseClients: chatClients.size,
          devSseClients: devEventClients.size,
          feedCacheEntries: kindlyFeedCache.size,
          aiRatingCacheEntries: aiGameRatingCache.size,
          dbDriver: db.driver,
          nodeVersion: process.version
        }
      });
    }

    if (pathname === '/api/owner/config' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isFounderNils(user)) {
        return sendJson(res, 403, { error: 'Nur Eigentümer @nils darf Owner-Konfigurationen speichern.' });
      }
      const body = await readJsonBody(req);
      const prevCfg = await getOwnerConfig(true);
      const patch = (body && typeof body.config === 'object' ? body.config : body) || {};
      const reqIp = ownerSuite.normalizeIpAddr(getClientIp(req));
      if (patch.lockdownEnabled === true && !prevCfg.lockdownEnabled) {
        patch.lockdownLockedByIp = reqIp || prevCfg.lockdownLockedByIp;
        patch.lockdownLockedAt = new Date().toISOString();
      }
      const saved = await saveOwnerConfig(patch, false);
      if (saved.lockdownEnabled) {
        await registerOwnerDeviceCookie(req, res, user).catch(() => {});
      }
      const changedKeys = Object.keys(patch).slice(0, 10).join(', ');
      await appendOwnerAudit('@nils', 'config.update', changedKeys || 'Einstellungen gespeichert');
      return sendJson(res, 200, { success: true, config: saved, currentIp: reqIp });
    }

    if (pathname === '/api/owner/action' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isFounderNils(user)) {
        return sendJson(res, 403, { error: 'Nur Eigentümer @nils darf Owner-Kommandos ausführen.' });
      }
      const body = await readJsonBody(req);
      const action = String(body.action || '').trim();
      const reqIp = ownerSuite.normalizeIpAddr(getClientIp(req));
      let cfg = await getOwnerConfig(true);
      let message = '';
      let extra = {};

      if (action === 'enable_total_lockdown') {
        const mode = ['drop', 'empty_404', 'maintenance'].includes(body.mode) ? body.mode : cfg.lockdownMode;
        cfg = await saveOwnerConfig({
          lockdownEnabled: true,
          lockdownMode: mode,
          lockdownLockedByIp: reqIp || cfg.lockdownLockedByIp,
          lockdownLockedAt: new Date().toISOString()
        });
        await registerOwnerDeviceCookie(req, res, user).catch(() => {});
        message = `Total-Lockdown (${mode}) aktiviert! Nur IP ${reqIp}, Whitelist & @nils-Geräte haben Zugriff.`;
      } else if (action === 'disable_total_lockdown') {
        cfg = await saveOwnerConfig({ lockdownEnabled: false });
        message = 'Total-Lockdown deaktiviert – Seite ist wieder normal erreichbar.';
      } else if (action === 'panic_lockdown_and_logout') {
        cfg = await saveOwnerConfig({
          lockdownEnabled: true,
          lockdownMode: 'drop',
          lockdownStrictBlockAdmins: true,
          freezeOtherAdmins: true,
          lockdownLockedByIp: reqIp || cfg.lockdownLockedByIp,
          lockdownLockedAt: new Date().toISOString()
        });
        await registerOwnerDeviceCookie(req, res, user).catch(() => {});
        const rawKilled = await db.sessions.deleteAllExceptUser(user.id);
        const killed = Array.isArray(rawKilled) ? rawKilled.length : Number(rawKilled || 0);
        message = `🚨 NOTFALL-LOCKDOWN aktiv: Admins eingefroren, ${killed} fremde Sitzungen beendet, nur deine IP (${reqIp}) & @nils-Geräte erlaubt.`;
      } else if (action === 'panic_unlock_restore') {
        cfg = await saveOwnerConfig({ lockdownEnabled: false, freezeOtherAdmins: false, readOnlyMode: false });
        message = 'Notfall-Sperre vollständig aufgehoben.';
      } else if (action === 'whitelist_add_current_ip') {
        if (!reqIp) return sendJson(res, 400, { error: 'Aktuelle IP nicht erkennbar.' });
        cfg = await saveOwnerConfig({ whitelistIps: [...cfg.whitelistIps, reqIp] });
        message = `Aktuelle IP ${reqIp} zur Whitelist hinzugefügt.`;
      } else if (action === 'whitelist_add_ip') {
        const ip = ownerSuite.normalizeIpAddr(body.ip);
        if (!ip || ip.length < 3) return sendJson(res, 400, { error: 'Gültige IP erforderlich.' });
        cfg = await saveOwnerConfig({ whitelistIps: [...cfg.whitelistIps, ip] });
        message = `IP ${ip} zur Whitelist hinzugefügt.`;
      } else if (action === 'whitelist_remove_ip') {
        const ip = ownerSuite.normalizeIpAddr(body.ip);
        cfg = await saveOwnerConfig({ whitelistIps: cfg.whitelistIps.filter((x) => x !== ip) });
        message = `IP ${ip} aus Whitelist entfernt.`;
      } else if (action === 'whitelist_clear') {
        cfg = await saveOwnerConfig({ whitelistIps: [] });
        message = 'IP-Whitelist geleert.';
      } else if (action === 'set_locked_ip_current') {
        cfg = await saveOwnerConfig({ lockdownLockedByIp: reqIp, lockdownLockedAt: new Date().toISOString() });
        message = `Sperr-IP auf aktuelle IP (${reqIp}) gesetzt.`;
      } else if (action === 'register_current_device') {
        const devId = await registerOwnerDeviceCookie(req, res, user);
        if (body.label && devId) {
          const devs = await getOwnerTrustedDevices();
          const next = devs.map((d) => d.deviceId === devId ? { ...d, label: String(body.label).trim().slice(0, 50) } : d);
          await db.settings.set('owner_trusted_devices', JSON.stringify(next));
        }
        message = `Aktuelles Gerät (${devId}) als @nils-Schlüsselgerät registriert.`;
      } else if (action === 'rename_device') {
        const devId = String(body.deviceId || '').trim();
        const label = String(body.label || '').trim().slice(0, 50);
        if (!devId || !label) return sendJson(res, 400, { error: 'Geräte-ID und Name erforderlich.' });
        const devs = await getOwnerTrustedDevices();
        await db.settings.set('owner_trusted_devices', JSON.stringify(devs.map((d) => d.deviceId === devId ? { ...d, label } : d)));
        message = `Gerät umbenannt in "${label}".`;
      } else if (action === 'revoke_device') {
        const devId = String(body.deviceId || '').trim();
        if (!devId) return sendJson(res, 400, { error: 'Geräte-ID erforderlich.' });
        cfg = await saveOwnerConfig({ revokedDeviceIds: [...cfg.revokedDeviceIds, devId] });
        message = `Gerät ${devId} gesperrt.`;
      } else if (action === 'unrevoke_device') {
        const devId = String(body.deviceId || '').trim();
        cfg = await saveOwnerConfig({ revokedDeviceIds: cfg.revokedDeviceIds.filter((x) => x !== devId) });
        message = `Gerät ${devId} wieder freigegeben.`;
      } else if (action === 'purge_revoked_devices') {
        const devs = await getOwnerTrustedDevices();
        const rev = new Set(cfg.revokedDeviceIds || []);
        await db.settings.set('owner_trusted_devices', JSON.stringify(devs.filter((d) => !rev.has(d.deviceId))));
        cfg = await saveOwnerConfig({ revokedDeviceIds: [] });
        message = 'Widerrufene Geräte aus der Liste entfernt.';
      } else if (action === 'revoke_all_other_owner_devices') {
        const cookies = parseCookies(req);
        const curTok = cookies.ehoser_owner_device ? verifyToken(cookies.ehoser_owner_device) : null;
        const devs = await getOwnerTrustedDevices();
        const others = devs.map((d) => d.deviceId).filter((id) => id && id !== curTok?.deviceId);
        cfg = await saveOwnerConfig({ revokedDeviceIds: [...cfg.revokedDeviceIds, ...others] });
        message = `${others.length} andere @nils-Geräte gesperrt.`;
      } else if (action === 'clear_lockdown_log') {
        ownerLockdownLog.length = 0;
        ownerLockdownHits = 0;
        message = 'Lockdown-Angriffslog & Zähler geleert.';
      } else if (action === 'clear_owner_audit') {
        await db.settings.set('owner_audit_log', '[]');
        message = 'Eigentümer-Audit-Protokoll geleert.';
      } else if (action === 'freeze_all_admins') {
        cfg = await saveOwnerConfig({ freezeOtherAdmins: true });
        message = 'Alle anderen Admins wurden eingefroren (nur @nils hat Admin-Macht).';
      } else if (action === 'unfreeze_all_admins') {
        cfg = await saveOwnerConfig({ freezeOtherAdmins: false });
        message = 'Admin-Freeze aufgehoben.';
      } else if (action === 'demote_all_other_admins') {
        const allUsers = await db.users.listSafe();
        let count = 0;
        for (const u of allUsers) {
          if (u.role === 'Admin' && !isFounderNils(u)) {
            await db.users.updateTier(u.id, u.tier || 'ehoser+ Standard', 'Mitglied');
            count += 1;
          }
        }
        message = `${count} andere Admins zu Mitgliedern herabgestuft.`;
      } else if (action === 'promote_user_admin' || action === 'demote_user_admin') {
        const targetId = Number(body.userId);
        const target = await db.users.findById(targetId);
        if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
        if (isFounderNils(target)) return sendJson(res, 403, { error: '@nils bleibt immer unantastbarer Admin/Eigentümer.' });
        const nextRole = action === 'promote_user_admin' ? 'Admin' : 'Mitglied';
        await db.users.updateTier(targetId, target.tier || 'ehoser+ Standard', nextRole);
        message = `@${target.username} ist jetzt ${nextRole}.`;
      } else if (action === 'nuclear_logout_others') {
        const rawCnt = await db.sessions.deleteAllExceptUser(user.id);
        const count = Array.isArray(rawCnt) ? rawCnt.length : Number(rawCnt || 0);
        message = `Alle fremden Sitzungen (${count}) wurden zwangsabgemeldet.`;
      } else if (action === 'clear_all_ip_bans') {
        await db.bans.clearAllIps();
        message = 'Alle IP-Sperren aufgehoben.';
      } else if (action === 'clear_all_rate_limits') {
        const n = rateLimitStore.size;
        rateLimitStore.clear();
        message = `${n} Rate-Limit-Einträge zurückgesetzt.`;
      } else if (action === 'clear_all_caches') {
        kindlyFeedCache.clear();
        aiGameRatingCache.clear();
        aiSettingCache.clear();
        geoLangCache.clear();
        ownerConfigCache = { ts: 0, cfg: null };
        cfg = await getOwnerConfig(true);
        message = 'Alle Server-Caches geleert.';
      } else if (action === 'clear_dev_events') {
        await db.dev.clearEvents();
        message = 'Alle System/Dev-Events gelöscht.';
      } else if (action === 'clear_bot_alerts') {
        await saveAiSetting('ehoser_bot_protected_alerts', '[]');
        message = 'Alle Bot-Schutzmeldungen gelöscht.';
      } else if (action === 'bump_asset_version') {
        const nextVer = String((Number(cfg.clientAssetVersion) || 1) + 1);
        cfg = await saveOwnerConfig({ clientAssetVersion: nextVer });
        message = `Client-Asset-Version auf v${nextVer} erhöht.`;
      } else if (action === 'airdrop_coins_all') {
        const delta = Math.max(-5000, Math.min(10000, Math.round(Number(body.amount ?? 50))));
        const allUsers = await db.users.listSafe();
        let cnt = 0;
        for (const u of allUsers) {
          if (isFounderNils(u)) continue;
          const full = await db.users.findById(u.id);
          if (!full) continue;
          await db.users.adminUpdate(u.id, {
            ...full,
            email_verified: Boolean(full.email_verified),
            lgbtqia_perks: Boolean(full.lgbtqia_perks),
            labs_bots_waitlist: Boolean(full.labs_bots_waitlist),
            parent_block_shooters: Boolean(full.parent_block_shooters),
            unlocked_themes: typeof full.unlocked_themes === 'string' ? full.unlocked_themes : JSON.stringify(full.unlocked_themes || []),
            coins: Math.max(0, Math.min(999999, Number(full.coins ?? 15) + delta)),
            parent_pin_hash: await db.users.getParentalPinHash(u.id)
          });
          cnt += 1;
        }
        message = `Coin-Airdrop (${delta >= 0 ? '+' : ''}${delta} Coins) an ${cnt} Nutzer verteilt.`;
      } else if (action === 'reset_coins_to_default') {
        const amount = Math.max(0, Math.min(10000, Math.round(Number(body.amount ?? cfg.startingCoins ?? 15))));
        const allUsers = await db.users.listSafe();
        let cnt = 0;
        for (const u of allUsers) {
          if (isFounderNils(u)) continue;
          const full = await db.users.findById(u.id);
          if (!full) continue;
          await db.users.adminUpdate(u.id, {
            ...full,
            email_verified: Boolean(full.email_verified),
            lgbtqia_perks: Boolean(full.lgbtqia_perks),
            labs_bots_waitlist: Boolean(full.labs_bots_waitlist),
            parent_block_shooters: Boolean(full.parent_block_shooters),
            unlocked_themes: typeof full.unlocked_themes === 'string' ? full.unlocked_themes : JSON.stringify(full.unlocked_themes || []),
            coins: amount,
            parent_pin_hash: await db.users.getParentalPinHash(u.id)
          });
          cnt += 1;
        }
        message = `Coins von ${cnt} Nutzern auf ${amount} gesetzt.`;
      } else if (action === 'verify_all_unverified') {
        const rawN = await db.users.bulkVerifyUnverified();
        const n = Array.isArray(rawN) ? rawN.length : Number(rawN || 0);
        message = `${n} ausstehende E-Mail-Konten verifiziert.`;
      } else if (action === 'unban_all_users') {
        const allUsers = await db.users.listSafe();
        let n = 0;
        for (const u of allUsers) {
          if (u.banned && !isFounderNils(u)) {
            await db.users.setBan(u.id, false, '');
            n += 1;
          }
        }
        message = `${n} gesperrte Nutzerkonten entsperrt.`;
      } else if (action === 'unlock_all_themes_for_user') {
        const targetId = Number(body.userId);
        const full = await db.users.findById(targetId);
        if (!full) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
        await db.users.adminUpdate(targetId, {
          ...full,
          email_verified: Boolean(full.email_verified),
          lgbtqia_perks: true,
          labs_bots_waitlist: Boolean(full.labs_bots_waitlist),
          parent_block_shooters: Boolean(full.parent_block_shooters),
          unlocked_themes: JSON.stringify(['all', 'lgbtqia']),
          parent_pin_hash: await db.users.getParentalPinHash(targetId)
        });
        message = `Alle Themes für @${full.username} freigeschaltet.`;
      } else if (action === 'broadcast_global_chat_notice') {
        const text = String(body.message || '').trim().slice(0, 600);
        if (!text) return sendJson(res, 400, { error: 'Broadcast-Text erforderlich.' });
        const allUsers = await db.users.listSafe();
        let sent = 0;
        for (const u of allUsers) {
          const tid = `aura-ai-${u.id}`;
          const th = await db.chat.getThreadForUser(tid, u.id).catch(() => null);
          if (th) {
            const msg = await db.chat.addMessage({
              thread_id: tid,
              sender_user_id: user.id,
              sender: '👑 Eigentümer @nils',
              sender_role: 'OWNER',
              body: `📢 EIGENTÜMER-MITTEILUNG:\n${text}`
            });
            broadcastSSE(chatClients, 'message', msg);
            sent += 1;
          }
        }
        message = `Chat-Broadcast an ${sent} Threads gesendet.`;
      } else if (action === 'delete_chat_messages_keyword') {
        const kw = String(body.keyword || '').trim().toLowerCase();
        if (kw.length < 2) return sendJson(res, 400, { error: 'Mindestens 2 Zeichen als Suchwort angeben.' });
        const msgs = await db.chat.listRecentAll(500);
        let removed = 0;
        for (const m of msgs) {
          if (String(m.body || '').toLowerCase().includes(kw)) {
            await db.chat.deleteMessageById(m.id);
            removed += 1;
          }
        }
        message = `${removed} Nachrichten mit "${kw}" gelöscht.`;
      } else if (action === 'test_owner_email') {
        if (!user.email) return sendJson(res, 400, { error: 'Keine E-Mail bei @nils hinterlegt.' });
        const r = await sendGoldenEmail({
          to: user.email,
          subject: '👑 Eigentümer-Systemtest (@nils Sovereign Suite)',
          badge: 'OWNER SYSTEM-TEST',
          heading: 'Eigentümer E-Mail-Test erfolgreich',
          intro: 'Dieser Test wurde direkt aus deinem exklusiven @nils Eigentümer-Bereich ausgelöst.',
          details: [['Server-IP', reqIp], ['Lockdown', cfg.lockdownEnabled ? 'AKTIV' : 'AUS'], ['DB-Treiber', db.driver]],
          ctaLabel: 'Admin/Owner öffnen',
          ctaPath: '/admin/'
        });
        message = r?.sent ? `Test-E-Mail an ${user.email} gesendet.` : `E-Mail-Test fehlgeschlagen: ${r?.reason || 'SMTP/Resend nicht konfiguriert'}`;
      } else if (action === 'reset_gate_custom_code') {
        cfg = await saveOwnerConfig({ gateCustomCode: '' });
        message = 'Zugangscode auf Standardwert (.env / 020818) zurückgesetzt.';
      } else if (action === 'disable_all_modules' || action === 'enable_all_modules') {
        const val = action === 'enable_all_modules';
        cfg = await saveOwnerConfig({
          moduleChatEnabled: val, moduleDirectMessagesEnabled: val, moduleGroupChatsEnabled: val,
          moduleAudioCallsEnabled: val, moduleVideoCallsEnabled: val, moduleLabsEnabled: val,
          moduleEhoserBotEnabled: val, moduleControlCenterEnabled: val, moduleGamesEnabled: val,
          moduleApiPortalEnabled: val, moduleDeveloperEnabled: val, moduleUploadsEnabled: val,
          externalApiV1Enabled: val
        });
        message = val ? 'Alle 13 Plattform-Module aktiviert.' : 'Alle Plattform-Module (außer Auth/Owner) deaktiviert.';
      } else if (action === 'disable_all_ai' || action === 'enable_all_ai') {
        const val = action === 'enable_all_ai';
        cfg = await saveOwnerConfig({
          aiGlobalEnabled: val, aiAllowLoveCommand: val, aiAllowAuraMessenger: val,
          aiAllowControlCenterKi: val, aiAllowMemory: val, moduleEhoserBotEnabled: val
        });
        message = val ? 'Alle KI-Funktionen aktiviert.' : 'Alle KI-Funktionen global pausiert.';
      } else if (action === 'export_owner_snapshot') {
        const [devices, ipBans, users, globalInstructions, protectedNames] = await Promise.all([
          getOwnerTrustedDevices(), db.bans.listIps(), db.users.listSafe(),
          getAiSettingCached('global_ai_instructions'), getProtectedNamesList()
        ]);
        extra.snapshot = {
          exportedAt: new Date().toISOString(),
          config: cfg,
          trustedDevices: devices,
          ipBans,
          usersCount: users.length,
          globalInstructions,
          protectedNames
        };
        message = 'System-Snapshot erfolgreich exportiert.';
      } else if (action === 'import_owner_config') {
        const incoming = body.config && typeof body.config === 'object' ? body.config : null;
        if (!incoming) return sendJson(res, 400, { error: 'Gültiges config-Objekt erforderlich.' });
        cfg = await saveOwnerConfig(incoming, true);
        message = 'Owner-Konfiguration importiert & aktiviert.';
      } else if (action === 'reset_owner_config_defaults') {
        const preserveWhitelist = body.preserveWhitelist !== false;
        const fresh = {
          ...ownerSuite.DEFAULT_OWNER_CONFIG,
          whitelistIps: preserveWhitelist ? cfg.whitelistIps : [],
          revokedDeviceIds: cfg.revokedDeviceIds
        };
        cfg = await saveOwnerConfig(fresh, true);
        message = 'Owner-Einstellungen auf Werkseinstellungen zurückgesetzt.';
      } else {
        return sendJson(res, 400, { error: `Unbekanntes Owner-Kommando: ${action}` });
      }

      if (action !== 'clear_owner_audit') {
        await appendOwnerAudit('@nils', action, message);
      }
      return sendJson(res, 200, { success: true, message, config: cfg, currentIp: reqIp, ...extra });
    }

    if (pathname === '/api/labs/bots/waitlist' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (isKindlyUser(user)) {
        return sendJson(res, 403, { error: 'ehoser Labs ist für Kinder- & Jugendkonten komplett gesperrt.' });
      }
      return sendJson(res, 200, {
        success: true,
        fullAccess: true,
        user: { ...user, labs_bots_waitlist: false, labs_bots_full_access: true },
        attractionNote: 'Sofortzugang aktiv'
      });
    }

    // ── EPOS / LOVE EXPERIENCE (/love) ───────────────────────────────────────
    if (pathname === '/api/love/state' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      let [loveProfile, mem, chats] = await Promise.all([
        getUserLoveProfile(user.id),
        getUserAiMemory(user.id),
        getUserLoveChats(user.id)
      ]);
      const age = calculateAge(user.birthday);
      const now = Date.now();
      const readyAt = Number(loveProfile?.readyAt || 0);
      const remainingMs = loveProfile?.completedAt ? Math.max(0, readyAt - now) : 0;
      const isReady = Boolean(loveProfile?.completedAt && remainingMs === 0);

      if (isReady && !loveProfile.openingReply) {
        const userWithGender = { ...user, gender: loveProfile.gender || user.gender };
        const openingReply = await generateLoveOpeningMessage(userWithGender, loveProfile, 'EB5');
        loveProfile = { ...loveProfile, openingReply, unlockedAt: new Date().toISOString() };
        await saveUserLoveProfile(user.id, loveProfile).catch(() => {});
      }

      const insights = isReady ? buildLoveInsights({ ...user, gender: loveProfile.gender || user.gender }, loveProfile) : null;
      return sendJson(res, 200, {
        account: {
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          gender: user.gender || '',
          genderLabel: formatGenderLabelDe(user.gender),
          birthday: user.birthday || '',
          age,
          city: user.city || '',
          bio: user.bio || '',
          tagline: user.tagline || ''
        },
        loveProfile: sanitizeLoveProfileForClient(loveProfile),
        readyAt,
        remainingMs,
        waitMs: LOVE_WAIT_MS,
        isReady,
        openingReply: isReady ? (loveProfile.openingReply || '') : '',
        insights,
        chats,
        memoryCount: mem?.facts?.length || 0
      });
    }

    if (pathname === '/api/love/unlock' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      let loveProfile = await getUserLoveProfile(user.id);
      if (!loveProfile || !loveProfile.completedAt) {
        return sendJson(res, 404, { error: 'Kein Love-Profil gefunden.' });
      }
      const remainingMs = Math.max(0, Number(loveProfile.readyAt || 0) - Date.now());
      if (remainingMs > 0) {
        return sendJson(res, 200, { isReady: false, remainingMs, readyAt: Number(loveProfile.readyAt || 0) });
      }
      const body = await readJsonBody(req).catch(() => ({}));
      const modelId = String(body.modelId || 'EB5').toUpperCase().match(/^EB[1-7]$/)?.[0] || 'EB5';
      const userWithGender = { ...user, gender: loveProfile.gender || user.gender };
      if (!loveProfile.openingReply) {
        const openingReply = await generateLoveOpeningMessage(userWithGender, loveProfile, modelId);
        loveProfile = { ...loveProfile, openingReply, unlockedAt: new Date().toISOString() };
        await saveUserLoveProfile(user.id, loveProfile).catch(() => {});
      }
      const insights = buildLoveInsights(userWithGender, loveProfile);
      return sendJson(res, 200, {
        isReady: true,
        remainingMs: 0,
        loveProfile: sanitizeLoveProfileForClient(loveProfile),
        insights,
        openingReply: loveProfile.openingReply
      });
    }

    if (pathname === '/api/love/reset' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      await db.settings.set(`love_profile_u_${user.id}`, '');
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/love/parse-crush' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const crushText = String(body.crushText || '').trim().slice(0, 800);
      const crushName = extractCrushName(crushText);
      return sendJson(res, 200, { crushName });
    }

    if (pathname === '/api/love/chats' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      return sendJson(res, 200, { chats: await getUserLoveChats(user.id) });
    }

    if (pathname === '/api/love/chats' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const chats = await saveUserLoveChats(user.id, body.chats);
      return sendJson(res, 200, { success: true, chats });
    }

    if (pathname === '/api/love/questions' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const questions = await generateAdaptiveLoveQuestions(user, body);
      return sendJson(res, 200, { success: true, questions });
    }

    if (pathname === '/api/love/complete' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const gender = String(body.gender || user.gender || '').trim();
      if (gender && !user.gender && ['male', 'female', 'diverse'].includes(gender)) {
        await db.users.updateProfile(user.id, {
          display_name: user.display_name,
          email: user.email || '',
          status_text: user.status_text || 'Online',
          bio: user.bio || '',
          avatar_url: user.avatar_url || '',
          birthday: user.birthday || '',
          city: user.city || '',
          tagline: user.tagline || '',
          email_alerts_security: user.email_alerts_security !== false,
          email_alerts_messages: user.email_alerts_messages !== false,
          email_verified: Boolean(user.email_verified),
          gender,
          active_theme: user.active_theme || 'golden'
        }).catch(() => {});
      }
      const crushText = String(body.crushText || '').trim().slice(0, 800);
      const crushName = String(body.crushName || extractCrushName(crushText) || '').slice(0, 40);
      const mem = await getUserAiMemory(user.id);
      const now = Date.now();
      const readyAt = now + LOVE_WAIT_MS;

      const baseProfile = {
        gender: gender || user.gender || '',
        orientation: String(body.orientation || '').slice(0, 60),
        orientationLabel: String(body.orientationLabel || body.orientation || '').slice(0, 80),
        crushText,
        crushName,
        round1: Array.isArray(body.round1) ? body.round1.slice(0, 3).map((x) => ({
          question: String(x?.question || '').slice(0, 300),
          answer: String(x?.answer || '').slice(0, 1200)
        })) : [],
        round2: Array.isArray(body.round2) ? body.round2.slice(0, 5).map((x) => ({
          question: String(x?.question || '').slice(0, 300),
          answer: String(x?.answer || '').slice(0, 1200)
        })) : [],
        completedAt: new Date(now).toISOString(),
        readyAt,
        readyAtIso: new Date(readyAt).toISOString(),
        openingReply: '',
        behavior: initLoveBehaviorProfile()
      };

      const loves = extractLovesList(user, mem, baseProfile);
      baseProfile.botProfile = {
        loves,
        createdAt: new Date(now).toISOString()
      };

      await saveUserLoveProfile(user.id, baseProfile);

      // Save key memories so future chats remember this too
      const addMem = (txt) => {
        const clean = String(txt || '').trim().slice(0, 140);
        if (clean.length < 4) return;
        if (!mem.facts.some((f) => String(f.text || '').toLowerCase() === clean.toLowerCase())) {
          mem.facts.unshift({ id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text: clean, source: 'love', createdAt: new Date().toISOString() });
        }
      };
      if (baseProfile.orientationLabel) addMem(`Orientierung: ${baseProfile.orientationLabel}`);
      if (baseProfile.crushText) addMem(`Verliebt / Gefühle: ${baseProfile.crushText.slice(0, 110)}`);
      mem.facts = mem.facts.slice(0, 40);
      await saveUserAiMemory(user.id, mem).catch(() => {});

      return sendJson(res, 200, {
        success: true,
        isReady: false,
        readyAt,
        remainingMs: LOVE_WAIT_MS,
        waitMs: LOVE_WAIT_MS,
        loveProfile: sanitizeLoveProfileForClient(baseProfile),
        memoryCount: mem.facts.length
      });
    }

    if (pathname === '/api/labs/bots/run' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const isLoveMode = Boolean(body.loveMode);
      if (!isFounderNils(user) && ownerCfg.moduleEhoserBotEnabled === false && !isLoveMode) {
        return sendJson(res, 503, { error: 'ehoser bot ist vorübergehend vom Eigentümer deaktiviert.' });
      }
      if (!isLoveMode && !hasBotsFullAccess(user)) {
        return sendJson(res, 403, { error: 'ehoser bot ist im Kindly-Kindermodus deaktiviert.' });
      }
      const prompt = String(body.prompt || '').trim().slice(0, 4000);
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      if (!prompt) return sendJson(res, 400, { error: 'Bitte eine Nachricht oder einen Befehl eingeben.' });

      const loveMatch = prompt.match(/^\/love\s+model\s+(EB[1-7])\s+([^\s]+)\s+(.+)$/i);
      if (loveMatch && !isFounderNils(user) && ownerCfg.aiAllowLoveCommand === false) {
        return sendJson(res, 403, { error: 'Der /love Befehl wurde vom Eigentümer deaktiviert.' });
      }
      const modelMatch = String(body.modelId || '').toUpperCase().match(/^EB[1-7]$/);
      const modelId = loveMatch ? loveMatch[1].toUpperCase() : (modelMatch ? modelMatch[0] : 'EB5');
      if (!isFounderNils(user) && Array.isArray(ownerCfg.aiAllowedBotModels) && !ownerCfg.aiAllowedBotModels.includes(modelId)) {
        return sendJson(res, 403, { error: `Modell ${modelId} ist vom Eigentümer aktuell gesperrt.` });
      }

      const rawBotTemplate = (await getAiSettingCached('ehoser_bot_instructions')) || DEFAULT_EHOSER_BOT_SYSTEM;
      const ehoserBotSystem = rawBotTemplate.replace(/\{\{MODEL\}\}/g, modelId);

      const protectedNames = await getProtectedNamesList();
      const matchedProtected = findMatchedProtectedNames(prompt, protectedNames);
      if (matchedProtected.length) {
        const requesterLabel = user.display_name && user.display_name.toLowerCase() !== user.username.toLowerCase()
          ? `${user.display_name} (@${user.username})`
          : `@${user.username}`;
        const protectedLabel = matchedProtected.join(', ');
        const isSingle = matchedProtected.length === 1;
        const botReply = `⛔ Geschützte Person – Kein Zugriff\n\n` +
          `${protectedLabel} ${isSingle ? 'ist mein Meister' : 'sind meine Meister'}. Ich gebe kein einziges Wort über ${protectedLabel} preis.\n\n` +
          `📢 Meldung: Dieser Chat wurde gespeichert und wird sofort an den Admin sowie an ${protectedLabel} gemeldet – inklusive deines Namens (${requesterLabel}).`;

        const savedChatHistory = [];
        for (const m of history) {
          if (m && (m.role === 'user' || m.role === 'assistant') && m.content) {
            savedChatHistory.push({ role: m.role, content: String(m.content).slice(0, 400) });
          }
        }
        savedChatHistory.push({ role: 'user', content: prompt.slice(0, 400) });
        savedChatHistory.push({ role: 'assistant', content: botReply.slice(0, 400) });

        await appendProtectedBotAlert({
          id: `prot_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          requesterId: user.id,
          requesterUsername: user.username,
          requesterDisplayName: user.display_name || user.username,
          matchedNames: matchedProtected,
          modelId,
          prompt: prompt.slice(0, 400),
          chatHistory: savedChatHistory.slice(-10)
        }).catch(() => {});

        // Notify matching protected user(s) by email if registered
        if (ownerCfg.aiProtectedEmailAlerts !== false) {
          try {
            const allUsers = await db.users.listSafe();
            const loweredMatches = matchedProtected.map((n) => n.toLowerCase());
            const targets = allUsers.filter((u) => {
              if (!u || u.id === user.id || !u.email || !u.email.includes('@')) return false;
              const uname = String(u.username || '').toLowerCase();
              const dname = String(u.display_name || '').toLowerCase();
              return loweredMatches.some((m) => uname === m || dname === m || dname.includes(m));
            });
            for (const t of targets.slice(0, 3)) {
              await sendGoldenEmail({
                to: t.email,
                subject: `🛡️ ehoser bot Schutzmeldung: ${requesterLabel} hat nach dir gefragt`,
                badge: 'EHOSER BOT · SCHUTZMELDUNG',
                heading: `Anfrage über dich blockiert`,
                intro: `${requesterLabel} hat im ehoser bot (${modelId}) nach einer geschützten Person (${protectedLabel}) gefragt. ehoser bot hat nichts preisgegeben und den kompletten Chat gespeichert.`,
                details: [
                  ['Fragende Person', requesterLabel],
                  ['Geschützter Name', protectedLabel],
                  ['Modell', `ehoser bot ${modelId}`],
                  ['Anfrage', prompt.slice(0, 160)]
                ],
                ctaLabel: 'Admin-Meldungen ansehen',
                ctaPath: '/admin/'
              }).catch(() => {});
            }
          } catch {}
        }

        return sendJson(res, 200, {
          success: true,
          isLoveProject: false,
          protectedBlocked: true,
          matchedNames: matchedProtected,
          modelId,
          reply: botReply,
          provider: `ehoser bot · ${modelId} · Schutzschild`
        });
      }

      let [userMem, loveProfile] = await Promise.all([
        getUserAiMemory(user.id),
        getUserLoveProfile(user.id)
      ]);
      if (isLoveMode && loveProfile) {
        loveProfile = await analyzeAndAdaptBehavior(user, prompt, loveProfile);
      }
      const userContextPrompt = buildPersonalizedContextBlock(user, userMem) + buildLoveContextBlock(user, loveProfile, isLoveMode);
      const userCtx = { user, memory: userMem, loveProfile, loveMode: isLoveMode };

      if (loveMatch) {
        const name1 = loveMatch[2].trim().slice(0, 40);
        const name2 = loveMatch[3].trim().slice(0, 40);
        const aiPrompt = `Der Nutzer @nils hat "/love model ${modelId} ${name1} ${name2}" eingegeben.
Erstelle 10 elegante, deutschsprachige IDE-Arbeitsschritte und scharfsinnige, psychologisch-wissenschaftliche Analyse-Notizen für das Projekt "${name1} x ${name2}". Kurze klare Sätze, eine Zeile pro Punkt.`;
        const ai = await callUpstreamAI([{ role: 'user', content: aiPrompt }], 'ehoser_bot', 'pro', isKindlyUser(user), ehoserBotSystem, modelId, userContextPrompt, userCtx);
        const aiLines = String(ai.reply || '')
          .split(/\r?\n/)
          .map((l) => l.replace(/^[\s\-*\d.)]+/, '').trim())
          .filter(Boolean)
          .slice(0, 14);
        return sendJson(res, 200, {
          success: true,
          isLoveProject: true,
          modelId,
          name1,
          name2,
          reply: ai.reply,
          aiLines,
          provider: `ehoser bot · ${modelId}`
        });
      }

      const conv = [];
      for (const m of history) {
        if (m && (m.role === 'user' || m.role === 'assistant') && m.content) {
          conv.push({ role: m.role, content: String(m.content).slice(0, 2000) });
        }
      }
      if (!conv.length || conv[conv.length - 1].content !== prompt) {
        conv.push({ role: 'user', content: prompt });
      }

      const ai = await callUpstreamAI(conv, 'ehoser_bot', 'pro', isKindlyUser(user), ehoserBotSystem, modelId, userContextPrompt, userCtx);
      const updatedMem = await extractAndStoreMemories(user, prompt, ai.reply, userMem);
      return sendJson(res, 200, {
        success: true,
        isLoveProject: false,
        modelId,
        reply: ai.reply,
        provider: `ehoser bot · ${modelId}`,
        memoryCount: updatedMem?.facts?.length || 0
      });
    }

    if (pathname === '/api/users/directory' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const users = await db.users.listDirectory(user.id);
      return sendJson(res, 200, { users });
    }

    const pubProfileMatch = pathname.match(/^\/api\/users\/(\d+)\/profile$/);
    if (pubProfileMatch && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const targetId = Number(pubProfileMatch[1]);
      const profile = await db.users.findPublicProfile(targetId);
      if (!profile) return sendJson(res, 404, { error: 'Profil nicht gefunden.' });
      return sendJson(res, 200, { profile, isSelf: Number(targetId) === Number(user.id) });
    }

    if (pathname === '/api/users/search' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const q = String(parsedUrl.searchParams.get('q') || '').trim();
      const users = q ? await db.users.search(q, user.id) : await db.users.listDirectory(user.id);
      return sendJson(res, 200, { users });
    }

    // ── CONTROL CENTER SECURITY & GOVERNANCE ─────────────────────────────────
    if (pathname === '/api/control/security' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const [sessions, backupCodes] = await Promise.all([
        db.sessions.listByUser(user.id),
        db.backupCodes.listByUser(user.id)
      ]);
      const mappedSessions = sessions.map((s) => ({ ...s, is_current: s.id === user.sessionId }));
      return sendJson(res, 200, { two_fa_enabled: Boolean(user.two_fa_enabled), sessions: mappedSessions, backupCodes });
    }

    if (pathname === '/api/control/2fa' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      await db.users.update2FA(user.id, Boolean(body.enabled));
      await logDevEvent(user.id, '200 OK', 'PUT', '/api/control/2fa', `security.2fa_${body.enabled ? 'enabled' : 'disabled'}`, Date.now() - startMs);
      return sendJson(res, 200, { two_fa_enabled: Boolean(body.enabled) });
    }

    if (pathname === '/api/control/backup-codes/regenerate' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const codes = Array.from({ length: 6 }, () => `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
      await db.backupCodes.replaceForUser(user.id, codes);
      const backupCodes = await db.backupCodes.listByUser(user.id);
      return sendJson(res, 200, { backupCodes });
    }

    if (pathname.startsWith('/api/control/sessions/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const sessId = decodeURIComponent(pathname.split('/').pop());
      if (sessId === 'all-other') {
        await db.sessions.deleteAllExcept(user.id, user.sessionId);
      } else {
        await db.sessions.deleteById(sessId, user.id);
      }
      const sessions = (await db.sessions.listByUser(user.id)).map((s) => ({ ...s, is_current: s.id === user.sessionId }));
      return sendJson(res, 200, { sessions });
    }

    if (pathname === '/api/control/users' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const all = await db.users.listSafe();
      const canSeeEmail = isAdminUser(user, ownerCfg);
      const users = all.map(({ email, ...rest }) => (canSeeEmail ? { ...rest, email } : rest));
      return sendJson(res, 200, { users });
    }

    if (pathname.startsWith('/api/control/users/') && pathname.endsWith('/tier') && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isAdminUser(user, ownerCfg)) return sendJson(res, 403, { error: 'Nur Admins können Rollen ändern.' });
      if (!isFounderNils(user) && ownerCfg.allowAdminEditUsers === false) {
        return sendJson(res, 403, { error: 'Admin-Bearbeitung wurde vom Eigentümer deaktiviert.' });
      }
      const targetId = Number(pathname.split('/')[4]);
      const target = await db.users.findById(targetId);
      if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      if (isFounderNils(target) && !isFounderNils(user)) {
        return reflectBanOnAttacker(req, res, user, 'Versuchte Änderung von @nils über Control-API', startMs);
      }
      const body = await readJsonBody(req);
      const requestedRole = String(body.role || target.role || 'Mitglied').slice(0, 32);
      if (!isFounderNils(user) && !ownerCfg.allowAdminPromoteAdmins && requestedRole !== target.role && (requestedRole === 'Admin' || target.role === 'Admin')) {
        return sendJson(res, 403, { error: 'Nur @nils darf Admin-Rechte vergeben oder entziehen.' });
      }
      const finalRole = isFounderNils(target) ? 'Admin' : requestedRole;
      await db.users.updateTier(targetId, String(body.tier || target.tier || 'ehoser+ Standard').slice(0, 32), finalRole);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/system/status' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const mem = process.memoryUsage();
      const counts = await db.stats.getSystemCounts(user?.id || null);
      return sendJson(res, 200, {
        status: 'operational',
        dbDriver: db.driver,
        uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000),
        nodeVersion: process.version,
        memoryMb: Math.round(mem.rss / 1024 / 1024),
        ...counts
      });
    }

    // ── CHAT ─────────────────────────────────────────────────────────────────
    if (pathname === '/api/chat/stream' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      res.write('event: connected\ndata: {"ok":true}\n\n');
      chatClients.add(res);
      const ping = setInterval(() => {
        try { res.write(': ping\n\n'); } catch { clearInterval(ping); }
      }, 20000);
      req.on('close', () => {
        clearInterval(ping);
        chatClients.delete(res);
      });
      return;
    }

    if (pathname === '/api/chat/threads' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const threads = await db.chat.listThreadsForUser(user.id);
      return sendJson(res, 200, { threads });
    }

    if (pathname === '/api/chat/threads' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const targetUserId = body.targetUserId ? Number(body.targetUserId) : null;
      if (!name && !targetUserId) return sendJson(res, 400, { error: 'Name oder Empfänger erforderlich.' });

      let threadName = name;
      const extraMembers = Array.isArray(body.memberIds) ? body.memberIds.map((x) => Number(x)).filter((n) => n > 0 && n !== Number(user.id)) : [];
      const memberIds = Array.from(new Set([user.id, ...extraMembers]));
      const category = ['direct', 'channels', 'vip'].includes(body.category) ? body.category : (targetUserId ? 'direct' : 'channels');
      if (!isFounderNils(user)) {
        if (category === 'direct' && ownerCfg.moduleDirectMessagesEnabled === false) {
          return sendJson(res, 503, { error: 'Direktnachrichten wurden vom Eigentümer deaktiviert.' });
        }
        if (category !== 'direct' && ownerCfg.moduleGroupChatsEnabled === false) {
          return sendJson(res, 503, { error: 'Gruppen- & VIP-Kanäle wurden vom Eigentümer deaktiviert.' });
        }
      }

      if (targetUserId) {
        if (Number(targetUserId) === Number(user.id)) return sendJson(res, 400, { error: 'Du kannst keinen Direktchat mit dir selbst starten.' });
        const target = await db.users.findById(targetUserId);
        if (!target) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
        if (category === 'direct' && extraMembers.length === 0) {
          const existing = await db.chat.findDirectThreadBetween(user.id, target.id);
          if (existing) {
            existing.peer_id = target.id;
            existing.peer_username = target.username;
            existing.peer_display_name = target.display_name;
            existing.peer_avatar_url = target.avatar_url || '';
            existing.peer_status_text = target.status_text || 'Online';
            return sendJson(res, 200, { thread: existing, existing: true });
          }
        }
        if (!memberIds.includes(target.id)) memberIds.push(target.id);
        if (!threadName) threadName = target.display_name;
      }

      const id = 'chat-' + crypto.randomBytes(4).toString('hex');
      const key = '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase();
      const thread = await db.chat.createThread({
        id,
        owner_user_id: user.id,
        name: threadName,
        category,
        badge: category === 'vip' ? 'VIP' : (category === 'channels' ? 'Channel' : 'Direct E2EE'),
        subtitle: 'Ende-zu-Ende verschlüsselt',
        is_bot: false,
        encryption_key: key,
        memberIds
      });
      await db.chat.addMessage({
        thread_id: id,
        sender_user_id: null,
        sender: 'System',
        sender_role: 'INFO',
        body: `Verschlüsselter Chat "${threadName}" eröffnet (${key}).`
      });
      if (thread && !thread.memberIds) thread.memberIds = memberIds;
      return sendJson(res, 201, { thread, existing: false });
    }

    const threadMsgMatch = pathname.match(/^\/api\/chat\/threads\/([^/]+)\/messages$/);
    if (threadMsgMatch && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const threadId = decodeURIComponent(threadMsgMatch[1]);
      const thread = await db.chat.getThreadForUser(threadId, user.id);
      if (!thread) return sendJson(res, 404, { error: 'Chat nicht gefunden' });
      const afterId = Number(parsedUrl.searchParams.get('after') || 0);
      const [rows, memberIds] = await Promise.all([
        db.chat.listMessages(threadId, afterId),
        db.chat.getThreadMemberIds(threadId)
      ]);
      const messages = rows.map((m) => ({ ...m, is_own: Number(m.sender_user_id) === Number(user.id) }));
      return sendJson(res, 200, { thread: { ...thread, memberIds }, messages, deltaAfter: afterId });
    }

    if (threadMsgMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const threadId = decodeURIComponent(threadMsgMatch[1]);
      const thread = await db.chat.getThreadForUser(threadId, user.id);
      if (!thread) return sendJson(res, 404, { error: 'Chat nicht gefunden' });
      const body = await readJsonBody(req);
      const rawText = String(body.body || '').trim();
      const codeSnippet = (!isFounderNils(user) && ownerCfg.moduleUploadsEnabled === false) ? '' : String(body.code_snippet || '').trim();
      const codeFilename = (!isFounderNils(user) && ownerCfg.moduleUploadsEnabled === false) ? '' : String(body.code_filename || '').trim();
      if (!rawText && !codeSnippet) return sendJson(res, 400, { error: 'Nachricht darf nicht leer sein.' });
      if (!isFounderNils(user) && thread.category === 'direct' && ownerCfg.moduleDirectMessagesEnabled === false) {
        return sendJson(res, 503, { error: 'Direktnachrichten wurden vom Eigentümer deaktiviert.' });
      }

      let needsFilter = isKindlyUser(user);
      if (!needsFilter && !thread.is_bot) {
        try {
          const memberIds = await db.chat.getThreadMemberIds(threadId);
          for (const uid of memberIds) {
            if (uid === Number(user.id)) continue;
            const mUser = await db.users.findById(uid);
            if (isKindlyUser(mUser)) {
              needsFilter = true;
              break;
            }
          }
        } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
      }
      const filteredRes = needsFilter ? filterKindlyMessage(rawText) : { text: rawText, filtered: false };
      const globalWordRes = applyOwnerGlobalWordFilter(filteredRes.text, ownerCfg);
      const text = globalWordRes.text;

      const msg = await db.chat.addMessage({
        thread_id: threadId,
        sender_user_id: user.id,
        sender: user.display_name,
        sender_role: user.role.toUpperCase(),
        body: text,
        code_snippet: needsFilter ? '' : codeSnippet,
        code_filename: needsFilter ? '' : codeFilename
      });
      msg.is_own = true;
      msg.filtered = Boolean(filteredRes.filtered || globalWordRes.filtered);
      broadcastSSE(chatClients, 'message', msg);
      await logDevEvent(user.id, '201 CREATED', 'POST', `/api/chat/threads/${threadId}/messages`, 'chat.message_sent', Date.now() - startMs);

      // Automated Resend E-Mail notification for recipients (non-bot threads)
      if (!thread.is_bot) {
        try {
          const memberIds = await db.chat.getThreadMemberIds(threadId);
          for (const uid of memberIds) {
            if (uid === Number(user.id)) continue;
            if (!canSendCooldownEmail(`msg:${user.id}->${uid}`, 2 * 60 * 1000)) continue;
            const rec = await db.users.findById(uid);
            if (rec && rec.email && rec.email_verified && rec.email_alerts_messages !== false && rec.email_alerts_messages !== 0) {
              sendGoldenEmail({
                to: rec.email,
                subject: `💬 Neue Nachricht von ${user.display_name} auf ehoser+`,
                badge: 'NEUE NACHRICHT',
                heading: `${user.display_name} hat dir geschrieben`,
                intro: text ? `"${text.slice(0, 180)}"` : 'Du hast eine neue verschlüsselte Nachricht erhalten.',
                details: [['Kanal / Chat', thread.name], ['Absender', `@${user.username}`]],
                ctaLabel: 'Nachricht im Chat öffnen',
                ctaPath: `/chat/?thread=${encodeURIComponent(threadId)}`
              }).catch(() => {});
            }
          }
        } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
      }

      let botReply = null;
      if ((thread.is_bot || text.toLowerCase().includes('@aura')) && (isFounderNils(user) || ownerCfg.aiAllowAuraMessenger !== false)) {
        const recent = (await db.chat.listMessages(threadId)).slice(-8);
        const ai = await callUpstreamAI(recent.map((m) => ({ role: Number(m.sender_user_id) === Number(user.id) ? 'user' : 'assistant', content: m.body })), 'ki', 'standard', isKindlyUser(user));
        botReply = await db.chat.addMessage({
          thread_id: threadId,
          sender_user_id: null,
          sender: 'Aura AI',
          sender_role: 'ASSISTANT',
          body: ai.reply
        });
        botReply.is_own = false;
        broadcastSSE(chatClients, 'message', botReply);
      }
      return sendJson(res, 201, { message: msg, botReply });
    }

    const rotateKeyMatch = pathname.match(/^\/api\/chat\/threads\/([^/]+)\/rotate-key$/);
    if (rotateKeyMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const threadId = decodeURIComponent(rotateKeyMatch[1]);
      const thread = await db.chat.getThreadForUser(threadId, user.id);
      if (!thread) return sendJson(res, 404, { error: 'Chat nicht gefunden' });
      const newKey = '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase();
      await db.chat.updateThreadKey(threadId, newKey);
      return sendJson(res, 200, { encryption_key: newKey });
    }

    // ── CALLS ────────────────────────────────────────────────────────────────
    if (pathname === '/api/calls/overview' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const [logs, favorites] = await Promise.all([db.calls.listLogs(user.id), db.calls.listFavorites(user.id)]);
      return sendJson(res, 200, { logs, favorites });
    }

    if (pathname === '/api/calls/start' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const contact = String(body.contact || '').trim();
      if (!contact) return sendJson(res, 400, { error: 'Kontakt oder Nummer erforderlich.' });
      const call = await db.calls.startCall({
        user_id: user.id,
        contact,
        direction: String(body.direction || 'Ausgehend'),
        duration: 'Aktiv',
        quality: 'Opus HD 96kHz',
        missed: false,
        badge: 'call'
      });
      await logDevEvent(user.id, '201 CREATED', 'POST', '/api/calls/start', `voice.call_started:${contact}`, Date.now() - startMs);
      return sendJson(res, 201, { call });
    }

    const endCallMatch = pathname.match(/^\/api\/calls\/(\d+)\/end$/);
    if (endCallMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const callId = Number(endCallMatch[1]);
      const body = await readJsonBody(req);
      await db.calls.endCall(callId, user.id, String(body.duration || '00:05 Min'));
      await logDevEvent(user.id, '200 OK', 'POST', `/api/calls/${callId}/end`, 'call.completed', Date.now() - startMs);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/calls/favorites' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const handle = String(body.handle || '').trim();
      if (!name || !handle) return sendJson(res, 400, { error: 'Name und Nummer erforderlich.' });
      const favorite = await db.calls.addFavorite({ user_id: user.id, name, handle, icon: 'person', status: 'online' });
      return sendJson(res, 201, { favorite });
    }

    // ── WEBRTC SIGNALING (REAL AUDIO & VIDEO CALLS) ──────────────────────────
    if (pathname === '/api/rtc/inbox' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const invites = await db.rtc.listIncomingInvites(user.id, Date.now() - 60000);
      return sendJson(res, 200, { invites });
    }

    if (pathname === '/api/rtc/invite' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      let recipientIds = [];
      if (body.threadId) {
        const thread = await db.chat.getThreadForUser(String(body.threadId), user.id);
        if (!thread) return sendJson(res, 404, { error: 'Chat nicht gefunden.' });
        const members = await db.chat.getThreadMemberIds(thread.id);
        recipientIds = members.filter((id) => Number(id) !== Number(user.id));
      } else if (Array.isArray(body.toUserIds)) {
        recipientIds = body.toUserIds.map((x) => Number(x)).filter((id) => id > 0 && id !== Number(user.id));
      } else if (body.toUserId) {
        const single = Number(body.toUserId);
        if (single > 0 && single !== Number(user.id)) recipientIds = [single];
      }
      recipientIds = Array.from(new Set(recipientIds));
      if (!recipientIds.length) return sendJson(res, 400, { error: 'Keine weiteren Gesprächspartner in diesem Chat.' });

      const mode = body.mode === 'video' ? 'video' : 'audio';
      const callId = 'rtc_' + crypto.randomBytes(6).toString('hex');
      const roomId = String(body.roomId || (body.threadId ? `group_${body.threadId}` : callId));
      const targets = [];
      let lastSig = null;

      for (const tid of recipientIds) {
        const target = await db.users.findPublicProfile(tid);
        if (!target) continue;
        targets.push(target);
        lastSig = await db.rtc.sendSignal({
          call_id: callId,
          room_id: roomId,
          from_user_id: user.id,
          to_user_id: tid,
          mode,
          signal_type: 'invite',
          payload_json: JSON.stringify({ roomId, mode, threadId: body.threadId || '', isGroup: recipientIds.length > 1 }),
          created_at: Date.now()
        });
      }
      if (!targets.length) return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      const contactLabel = targets.length > 1 ? `Gruppe (${targets.length + 1})` : targets[0].display_name;
      await db.calls.startCall({
        user_id: user.id,
        contact: contactLabel,
        direction: mode === 'video' ? 'Video Ausgehend' : 'Ausgehend',
        duration: 'Klingelt...',
        quality: mode === 'video' ? 'WebRTC 4K Studio' : 'WebRTC Opus HD',
        missed: false,
        badge: mode === 'video' ? 'videocam' : 'call'
      });
      return sendJson(res, 201, { callId, roomId, mode, target: targets[0], targets, isGroup: recipientIds.length > 1, signalId: lastSig?.id });
    }

    if (pathname === '/api/rtc/signal' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const callId = String(body.callId || '').trim();
      const toUserId = Number(body.toUserId);
      const type = String(body.type || '').trim();
      if (!callId || !toUserId || !['accept', 'reject', 'offer', 'answer', 'ice', 'hangup'].includes(type)) {
        return sendJson(res, 400, { error: 'Ungültiges WebRTC Signal.' });
      }
      if (type === 'accept' || type === 'reject') {
        await db.rtc.markInviteHandled(callId, user.id);
      } else if (type === 'hangup') {
        await db.rtc.markInviteHandled(callId, null);
      }
      const sig = await db.rtc.sendSignal({
        call_id: callId,
        room_id: String(body.roomId || callId),
        from_user_id: user.id,
        to_user_id: toUserId,
        mode: body.mode === 'video' ? 'video' : 'audio',
        signal_type: type,
        payload_json: JSON.stringify(body.payload || {}),
        created_at: Date.now()
      });
      return sendJson(res, 201, { signal: sig });
    }

    if (pathname === '/api/rtc/signals' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const callId = String(parsedUrl.searchParams.get('callId') || '').trim();
      const afterId = Number(parsedUrl.searchParams.get('after') || 0);
      if (!callId) return sendJson(res, 400, { error: 'callId fehlt' });
      const signals = await db.rtc.listSignalsForCall(callId, user.id, afterId);
      return sendJson(res, 200, { signals });
    }

    // ── VIDEO ────────────────────────────────────────────────────────────────
    if (pathname === '/api/video/room' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const roomId = parsedUrl.searchParams.get('room') || `room-${user.id}`;
      const [rows, notes] = await Promise.all([db.video.listMessages(roomId, user.id), db.video.getNotes(roomId, user.id)]);
      const messages = rows.map((m) => ({ ...m, is_own: Number(m.user_id) === Number(user.id) && !m.is_system }));
      return sendJson(res, 200, {
        roomId,
        messages,
        notes: notes ? { summary: notes.summary, checklist: JSON.parse(notes.checklist_json || '[]') } : { summary: '', checklist: [] }
      });
    }

    if (pathname === '/api/video/chat' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const roomId = String(body.roomId || `room-${user.id}`);
      const text = String(body.body || '').trim();
      if (!text) return sendJson(res, 400, { error: 'Nachricht leer' });
      const message = await db.video.addMessage({ room_id: roomId, user_id: user.id, sender: user.display_name, body: text, is_system: false });
      return sendJson(res, 201, { message });
    }

    if (pathname === '/api/video/notes' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const roomId = String(body.roomId || `room-${user.id}`);
      await db.video.upsertNotes(roomId, user.id, String(body.summary || ''), JSON.stringify(Array.isArray(body.checklist) ? body.checklist : []));
      return sendJson(res, 200, { success: true });
    }

    // ── DEVELOPER & API PORTAL ───────────────────────────────────────────────
    if (pathname === '/api/dev/stream' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      res.write('event: connected\ndata: {"ok":true}\n\n');
      devEventClients.add(res);
      const ping = setInterval(() => {
        try { res.write(': ping\n\n'); } catch { clearInterval(ping); }
      }, 20000);
      req.on('close', () => {
        clearInterval(ping);
        devEventClients.delete(res);
      });
      return;
    }

    if (pathname === '/api/dev/overview' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const [projects, keys, webhook, events] = await Promise.all([
        db.dev.listProjects(user.id),
        db.dev.listKeys(user.id),
        db.dev.getLatestWebhook(user.id),
        db.dev.listEvents(user.id, 20)
      ]);
      const quotaUsed = keys.filter((k) => !k.revoked).reduce((acc, k) => acc + Number(k.requests_used || 0), 0);
      return sendJson(res, 200, {
        projects,
        keys,
        webhook: webhook ? { ...webhook, events: JSON.parse(webhook.events_json || '[]') } : null,
        events,
        quota: { used: quotaUsed, limit: 100000 }
      });
    }

    if (pathname === '/api/dev/projects' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (isKindlyUser(user)) return sendJson(res, 403, { error: 'Developer Studio ist im ehoser Kindly Modus gesperrt.' });
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Projektname erforderlich' });
      const env = body.env === 'Staging' ? 'Staging' : 'Production';
      const id = 'app_' + crypto.randomBytes(3).toString('hex');
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const project = await db.dev.createProject({
        id,
        user_id: user.id,
        name,
        env,
        version: 'v1.0.0',
        description: String(body.description || '').trim() || 'Eigenes ehoser+ Projekt',
        endpoint_label: 'Webhook URL',
        endpoint_url: `/api/v1/hooks/${slug}`,
        metric_label: 'Requests',
        metric_value: '0 req/min',
        uptime: env === 'Production' ? 'Uptime: 100%' : 'Sandbox Mode',
        icon: 'deployed_code'
      });
      await logDevEvent(user.id, '201 CREATED', 'POST', '/api/dev/projects', `project.created:${name}`, Date.now() - startMs);
      return sendJson(res, 201, { project });
    }

    if (pathname === '/api/dev/keys' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (isKindlyUser(user)) return sendJson(res, 403, { error: 'API Keys sind im ehoser Kindly Modus gesperrt.' });
      if (!isFounderNils(user) && ownerCfg.requireVerifiedForApiKeys && !user.email_verified) {
        return sendJson(res, 403, { error: 'API Keys erfordern eine verifizierte E-Mail-Adresse.' });
      }
      const body = await readJsonBody(req);
      const name = String(body.name || 'API Key').trim();
      const secret = 'eh_live_' + crypto.randomBytes(12).toString('hex');
      const prefix = secret.slice(0, 12) + '••••••••••••' + secret.slice(-4);
      const key = await db.dev.createKey({
        id: 'key_' + crypto.randomBytes(4).toString('hex'),
        user_id: user.id,
        project_id: body.projectId || null,
        name,
        key_value: secret,
        key_prefix: prefix,
        scope: String(body.scope || 'all')
      });
      await logDevEvent(user.id, '201 CREATED', 'POST', '/api/dev/keys', `apikey.created:${name}`, Date.now() - startMs);
      return sendJson(res, 201, { key });
    }

    const rotateApiKeyMatch = pathname.match(/^\/api\/dev\/keys\/([^/]+)\/rotate$/);
    if (rotateApiKeyMatch && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const keyId = decodeURIComponent(rotateApiKeyMatch[1]);
      const secret = 'eh_live_' + crypto.randomBytes(12).toString('hex');
      const prefix = secret.slice(0, 12) + '••••••••••••' + secret.slice(-4);
      const key = await db.dev.rotateKey(keyId, user.id, secret, prefix);
      await logDevEvent(user.id, '200 OK', 'POST', `/api/dev/keys/${keyId}/rotate`, 'apikey.rotated', Date.now() - startMs);
      return sendJson(res, 200, { key });
    }

    if (pathname.startsWith('/api/dev/keys/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const keyId = decodeURIComponent(pathname.split('/').pop());
      await db.dev.revokeKey(keyId, user.id);
      await logDevEvent(user.id, '200 OK', 'DELETE', `/api/dev/keys/${keyId}`, 'apikey.revoked', Date.now() - startMs);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/dev/webhooks' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const urlVal = String(body.url || '').trim();
      const events = Array.isArray(body.events) ? body.events : [];
      if (!urlVal) return sendJson(res, 400, { error: 'URL erforderlich' });
      try {
        const parsedWh = new URL(urlVal);
        if (!['http:', 'https:'].includes(parsedWh.protocol)) throw new Error('bad protocol');
        if (IS_PROD && /^(localhost|127\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(parsedWh.hostname)) {
          return sendJson(res, 400, { error: 'Interne Webhook-Ziele sind nicht erlaubt.' });
        }
      } catch {
        return sendJson(res, 400, { error: 'Ungültige Webhook-URL (nur http/https).' });
      }
      await db.dev.saveWebhook(user.id, urlVal, JSON.stringify(events));
      await logDevEvent(user.id, '200 OK', 'PUT', '/api/dev/webhooks', 'webhook.configured', Date.now() - startMs);
      return sendJson(res, 200, { success: true, url: urlVal, events });
    }

    if (pathname === '/api/dev/webhooks/test' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const event = await logDevEvent(user.id, '202 ACCEPTED', 'POST', '/v1/webhook_dispatch', 'app.event_trigger (test)', 12);
      return sendJson(res, 200, { success: true, event });
    }

    // ── PUBLIC AUREATE API v1 ────────────────────────────────────────────────
    if (pathname.startsWith('/api/v1/')) {
      const authHeader = req.headers.authorization || '';
      const rawKey = req.headers['x-api-key'] || '';
      let ownerUserId = null;
      if (rawKey) {
        const keyRow = await db.dev.findActiveKey(String(rawKey));
        if (!keyRow) return sendJson(res, 401, { error: 'Ungültiger oder widerrufener API-Schlüssel.' });
        ownerUserId = keyRow.user_id;
        await db.dev.incrementKeyUsage(keyRow.id);
      } else if (authHeader.startsWith('Bearer ')) {
        const u = await getCurrentUser(req);
        if (u) ownerUserId = u.id;
      }
      if (!ownerUserId) return sendJson(res, 401, { error: 'x-api-key oder Bearer Token erforderlich.' });

      if (pathname === '/api/v1/messages' && method === 'POST') {
        const body = await readJsonBody(req);
        const recipient = String(body.recipient_id || `aura-ai-${ownerUserId}`);
        const payload = String(body.payload || '').trim();
        if (!payload) return sendJson(res, 400, { error: 'payload erforderlich' });
        const thread = await db.chat.getThreadForUser(recipient, ownerUserId);
        if (!thread) return sendJson(res, 404, { error: 'Ziel-Thread nicht gefunden.' });
        const msg = await db.chat.addMessage({
          thread_id: thread.id,
          sender_user_id: ownerUserId,
          sender: 'Aureate API v1',
          sender_role: 'API',
          body: payload
        });
        broadcastSSE(chatClients, 'message', msg);
        await logDevEvent(ownerUserId, '201 CREATED', 'POST', '/api/v1/messages', `api.message_dispatched:${thread.id}`, Date.now() - startMs);
        return sendJson(res, 201, { status: 'success', message_id: msg.id, recipient: thread.id, delivered: true, timestamp: new Date().toISOString() });
      }

      if (pathname === '/api/v1/messages' && method === 'GET') {
        const threads = await db.chat.listThreadsForUser(ownerUserId);
        const firstId = threads[0]?.id;
        const msgs = firstId ? (await db.chat.listMessages(firstId)).slice(-10) : [];
        return sendJson(res, 200, { status: 'success', count: msgs.length, messages: msgs });
      }

      if (pathname === '/api/v1/calls/initiate' && method === 'POST') {
        const body = await readJsonBody(req);
        const target = String(body.target || '').trim() || 'Direct Call';
        const sessionId = 'rtc_' + crypto.randomBytes(6).toString('hex');
        await db.calls.startCall({ user_id: ownerUserId, contact: target, direction: 'API Initiate', duration: '00:00 Min', quality: 'Opus HD 96kHz', missed: false, badge: 'call' });
        await logDevEvent(ownerUserId, '201 CREATED', 'POST', '/api/v1/calls/initiate', `api.call_initiated:${sessionId}`, Date.now() - startMs);
        return sendJson(res, 201, { status: 'ready', session_id: sessionId, codec: 'OPUS-96KHZ' });
      }

      if (pathname === '/api/v1/calls/active' && method === 'GET') {
        const logs = await db.calls.listLogs(ownerUserId);
        return sendJson(res, 200, { status: 'success', recent_calls: logs.slice(0, 5) });
      }

      if (pathname === '/api/v1/auth/tokens' && method === 'POST') {
        const token = signToken({ id: ownerUserId, scope: 'api_v1' });
        await logDevEvent(ownerUserId, '201 CREATED', 'POST', '/api/v1/auth/tokens', 'api.token_issued', Date.now() - startMs);
        return sendJson(res, 201, { token_type: 'Bearer', expires_in: 2592000, access_token: token });
      }

      if (pathname === '/api/v1/webhooks/logs' && method === 'GET') {
        const events = await db.dev.listEvents(ownerUserId, 12);
        return sendJson(res, 200, { status: 'success', events });
      }
    }

    // ── PERSONAL AI MEMORY & CHAT SYNC ───────────────────────────────────────
    if (pathname === '/api/ai/memory' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      let mem = await getUserAiMemory(user.id);
      if (parsedUrl.searchParams.get('visit') === '1') {
        mem = await saveUserAiMemory(user.id, {
          ...mem,
          visitCount: Number(mem.visitCount || 0) + 1,
          lastSeenAt: new Date().toISOString()
        });
      }
      const hour = new Date().getHours();
      const firstName = mem.nickname || (user.display_name || user.username || '').split(' ')[0];
      const timeGreeting = hour < 11 ? 'Guten Morgen' : (hour < 17 ? 'Schön, dass du da bist' : (hour < 22 ? 'Guten Abend' : 'Späte Runde'));
      const lastTopic = mem.recentTopics?.[0]?.title || '';
      const lastFact = mem.facts?.[0]?.text || '';
      const impulse = lastTopic
        ? `Letztes Gesprächsthema: „${lastTopic}“ — sollen wir dort anknüpfen?`
        : (lastFact
          ? `Ich erinnere mich: ${lastFact}.`
          : 'Erzähl der KI etwas über dich oder wähle deine Stimmung — die Plattform passt sich dir an.');
      return sendJson(res, 200, {
        memory: mem,
        greeting: `${timeGreeting}, ${firstName}`,
        impulse,
        vibes: Object.keys(AI_VIBES),
        moods: Object.keys(AI_MOODS)
      });
    }

    if (pathname === '/api/ai/memory' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isFounderNils(user) && ownerCfg.aiAllowMemory === false) {
        return sendJson(res, 403, { error: 'KI-Langzeitgedächtnis ist vom Eigentümer deaktiviert.' });
      }
      const body = await readJsonBody(req);
      const mem = await getUserAiMemory(user.id);
      if (body.nickname !== undefined) mem.nickname = String(body.nickname || '').trim().slice(0, 40);
      if (body.vibe && AI_VIBES[body.vibe]) mem.vibe = body.vibe;
      if (body.mood && AI_MOODS[body.mood]) mem.mood = body.mood;
      if (Array.isArray(body.interests)) {
        mem.interests = body.interests.map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 15);
      }
      const factText = String(body.text || body.fact || '').trim().slice(0, 140);
      if (factText.length >= 3) {
        const norm = factText.toLowerCase();
        if (!mem.facts.some((f) => String(f.text || '').toLowerCase() === norm)) {
          mem.facts.unshift({
            id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            text: factText,
            source: 'manual',
            createdAt: new Date().toISOString()
          });
          mem.facts = mem.facts.slice(0, 40);
        }
      }
      const saved = await saveUserAiMemory(user.id, mem);
      return sendJson(res, 200, { success: true, memory: saved });
    }

    if (pathname === '/api/ai/memory' && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const mem = await getUserAiMemory(user.id);
      const id = String(parsedUrl.searchParams.get('id') || '').trim();
      if (parsedUrl.searchParams.get('all') === '1') {
        mem.facts = [];
        mem.recentTopics = [];
      } else if (id) {
        mem.facts = mem.facts.filter((f) => f && f.id !== id);
        mem.recentTopics = mem.recentTopics.filter((t) => String(t.at || '') !== id);
      }
      const saved = await saveUserAiMemory(user.id, mem);
      return sendJson(res, 200, { success: true, memory: saved });
    }

    if (pathname === '/api/ai/chats' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const chats = await getUserSavedAiChats(user.id);
      return sendJson(res, 200, { chats });
    }

    if (pathname === '/api/ai/chats' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const chats = await saveUserSavedAiChats(user.id, body.chats);
      return sendJson(res, 200, { success: true, chats });
    }

    // ── CONTROL CENTER APPS ──────────────────────────────────────────────────
    if (pathname === '/api/ki' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      if (!isFounderNils(user) && ownerCfg.aiAllowControlCenterKi === false) {
        return sendJson(res, 503, { error: 'Control-Center KI ist vorübergehend vom Eigentümer deaktiviert.' });
      }
      const body = await readJsonBody(req);
      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (!messages.length) return sendJson(res, 400, { error: 'Nachricht erforderlich' });
      const modelTier = ['standard', 'thinking', 'pro'].includes(body.modelTier) ? body.modelTier : 'standard';
      const userMem = await getUserAiMemory(user.id);
      const userContextPrompt = buildPersonalizedContextBlock(user, userMem);
      const result = await callUpstreamAI(messages, body.mode || 'ki', modelTier, isKindlyUser(user), '', 'EB5', userContextPrompt, { user, memory: userMem });
      const lastUserMsg = [...messages].reverse().find((m) => m && m.role === 'user');
      if (lastUserMsg?.content) {
        await extractAndStoreMemories(user, lastUserMsg.content, result.reply, userMem).catch(() => {});
      }
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/apps/notes' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      return sendJson(res, 200, { notes: await db.apps.listNotes(user.id) });
    }
    if (pathname === '/api/apps/notes' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const note = await db.apps.createNote({
        user_id: user.id,
        title: String(body.title || 'Neue Notiz').trim(),
        content: String(body.content || '').trim(),
        pinned: Boolean(body.pinned)
      });
      return sendJson(res, 201, { note });
    }
    if (pathname.startsWith('/api/apps/notes/') && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const id = Number(pathname.split('/').pop());
      const body = await readJsonBody(req);
      const note = await db.apps.updateNote(id, user.id, { title: String(body.title || 'Notiz'), content: String(body.content || ''), pinned: Boolean(body.pinned) });
      return sendJson(res, 200, { note });
    }
    if (pathname.startsWith('/api/apps/notes/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      await db.apps.deleteNote(Number(pathname.split('/').pop()), user.id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/apps/todos' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      return sendJson(res, 200, { todos: await db.apps.listTodos(user.id) });
    }
    if (pathname === '/api/apps/todos' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      if (!title) return sendJson(res, 400, { error: 'Aufgabe leer' });
      const todo = await db.apps.createTodo({
        user_id: user.id,
        title,
        status: ['todo', 'in_progress', 'done'].includes(body.status) ? body.status : 'todo',
        priority: ['low', 'normal', 'high'].includes(body.priority) ? body.priority : 'normal'
      });
      return sendJson(res, 201, { todo });
    }
    if (pathname.startsWith('/api/apps/todos/') && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const id = Number(pathname.split('/').pop());
      const body = await readJsonBody(req);
      const todo = await db.apps.updateTodo(id, user.id, body);
      if (!todo) return sendJson(res, 404, { error: 'Nicht gefunden' });
      return sendJson(res, 200, { todo });
    }
    if (pathname.startsWith('/api/apps/todos/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      await db.apps.deleteTodo(Number(pathname.split('/').pop()), user.id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/apps/sites' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      return sendJson(res, 200, { sites: await db.apps.listSites(user.id) });
    }
    if (pathname === '/api/apps/sites' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const title = String(body.title || 'Meine ehoser+ Seite').trim().slice(0, 80);
      const subtitle = String(body.subtitle || '').trim().slice(0, 300);
      const rawAccent = String(body.accent || '#f59e0b').trim();
      const accent = /^#[0-9a-fA-F]{6}$/.test(rawAccent) ? rawAccent : '#f59e0b';
      const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';
      const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
      const id = 'site_' + crypto.randomBytes(4).toString('hex');
      const safeTitle = escapeHtmlServer(title);
      const safeSub = escapeHtmlServer(subtitle);
      const html_content = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${safeTitle}</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0804;color:#fff3cf;font-family:system-ui,sans-serif;text-align:center"><main style="padding:48px;border:1px solid ${accent};border-radius:24px;background:#17130a;max-width:600px"><h1 style="color:${accent}">${safeTitle}</h1><p>${safeSub}</p></main></body></html>`;
      const site = await db.apps.createSite({ id, user_id: user.id, slug, title, subtitle, accent, html_content });
      return sendJson(res, 201, { site });
    }
    if (pathname.startsWith('/api/apps/sites/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      await db.apps.deleteSite(decodeURIComponent(pathname.split('/').pop()), user.id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname.startsWith('/site/')) {
      const user = await getCurrentUser(req);
      if (!user) {
        res.writeHead(302, { Location: '/login/', 'Cache-Control': 'no-store' });
        return res.end();
      }
      const slug = decodeURIComponent(pathname.slice('/site/'.length)).replace(/\/+$/, '');
      const site = await db.apps.findSiteBySlug(slug);
      if (site) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:"
        });
        return res.end(site.html_content);
      }
    }

    if (pathname === '/api/news' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const cat = parsedUrl.searchParams.get('category') || 'de';
      try {
        if (cat === 'de') {
          const resp = await fetch('https://www.tagesschau.de/api2u/news/', { signal: AbortSignal.timeout(4500) });
          if (resp.ok) {
            const json = await resp.json();
            const items = (json.news || []).slice(0, 8).map((n) => ({
              title: n.title, source: 'Tagesschau', url: n.detailsweb || 'https://www.tagesschau.de', date: n.date || new Date().toISOString(), summary: n.firstSentence || ''
            }));
            return sendJson(res, 200, { items, live: true });
          }
        } else {
          const resp = await fetch('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8', { signal: AbortSignal.timeout(4500) });
          if (resp.ok) {
            const json = await resp.json();
            const items = (json.hits || []).map((h) => ({
              title: h.title, source: 'Tech Pulse', url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, date: h.created_at, summary: `${h.points || 0} Punkte · ${h.num_comments || 0} Kommentare`
            }));
            return sendJson(res, 200, { items, live: true });
          }
        }
      } catch (err) {
      console.error('[waitlist-migration]', err?.message || err);
    }
      return sendJson(res, 200, { live: false, items: [] });
    }

    if (pathname === '/api/weather' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const city = String(parsedUrl.searchParams.get('city') || 'München').trim();
      try {
        const geoResp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de&format=json`, { signal: AbortSignal.timeout(4500) });
        const geo = await geoResp.json();
        const loc = geo?.results?.[0];
        if (!loc) return sendJson(res, 404, { error: `Ort "${city}" nicht gefunden.` });
        const wResp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`, { signal: AbortSignal.timeout(4500) });
        const weather = await wResp.json();
        return sendJson(res, 200, { location: `${loc.name}${loc.country ? ', ' + loc.country : ''}`, current: weather.current });
      } catch {
        return sendJson(res, 502, { error: 'Wetterdienst vorübergehend nicht erreichbar.' });
      }
    }

    // ── EHOSER SECRETS API ────────────────────────────────────────────────────
    if (pathname === '/api/secrets/status' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      const token = String(req.headers['x-secrets-token'] || '').trim();
      const unlocked = Boolean(vault.passcodeHash && verifySecretsUnlockToken(token, user.id, vault.passcodeVersion));
      const sharedCount = await countSharedSecretsForUser(user.id);
      return sendJson(res, 200, {
        hasPasscode: Boolean(vault.passcodeHash),
        unlocked,
        secretsCount: vault.secrets.length,
        trustedCount: vault.trustedUsers.length,
        sharedCount
      });
    }

    if (pathname === '/api/secrets/passcode/setup' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (vault.passcodeHash) {
        return sendJson(res, 409, { error: 'Passcode ist bereits eingerichtet. Bitte entsperren oder ändern.' });
      }
      const body = await readJsonBody(req);
      const passcode = String(body.passcode ?? '');
      if (passcode.length < 4 || passcode.length > 64) {
        return sendJson(res, 400, { error: 'Passcode muss zwischen 4 und 64 Zeichen lang sein.' });
      }
      vault.passcodeHash = hashPassword(passcode);
      vault.passcodeVersion = 1;
      await saveSecretsVault(user.id, vault);
      const { token, expiresAt } = signSecretsUnlockToken(user.id, vault.passcodeVersion);
      return sendJson(res, 201, { success: true, unlockToken: token, expiresAt });
    }

    if (pathname === '/api/secrets/unlock' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const ip = getClientIp(req);
      const rl = checkRateLimit('secrets_unlock', `${user.id}:${ip}`, 8, 10 * 60 * 1000);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Zu viele Fehlversuche. Bitte warte ${rl.retryAfterSec}s.` });
      }
      const vault = await getSecretsVault(user.id);
      if (!vault.passcodeHash) {
        return sendJson(res, 400, { error: 'Noch kein Passcode erstellt.', code: 'PASSCODE_SETUP_REQUIRED' });
      }
      const body = await readJsonBody(req);
      const passcode = String(body.passcode ?? '');
      if (!passcode || !verifyPassword(passcode, vault.passcodeHash)) {
        return sendJson(res, 403, { error: 'Falscher Passcode.' });
      }
      rateLimitStore.delete(`secrets_unlock:${user.id}:${ip}`);
      const { token, expiresAt } = signSecretsUnlockToken(user.id, vault.passcodeVersion);
      return sendJson(res, 200, { success: true, unlockToken: token, expiresAt });
    }

    if (pathname === '/api/secrets/passcode' && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!vault.passcodeHash) {
        return sendJson(res, 400, { error: 'Noch kein Passcode eingerichtet.' });
      }
      const body = await readJsonBody(req);
      const currentPasscode = String(body.currentPasscode ?? '');
      const newPasscode = String(body.newPasscode ?? '');
      if (!verifyPassword(currentPasscode, vault.passcodeHash)) {
        return sendJson(res, 403, { error: 'Aktueller Passcode ist falsch.' });
      }
      if (newPasscode.length < 4 || newPasscode.length > 64) {
        return sendJson(res, 400, { error: 'Neuer Passcode muss 4 bis 64 Zeichen lang sein.' });
      }
      vault.passcodeHash = hashPassword(newPasscode);
      vault.passcodeVersion = Number(vault.passcodeVersion || 1) + 1;
      await saveSecretsVault(user.id, vault);
      const { token, expiresAt } = signSecretsUnlockToken(user.id, vault.passcodeVersion);
      return sendJson(res, 200, { success: true, unlockToken: token, expiresAt });
    }

    if (pathname === '/api/secrets/reset' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const body = await readJsonBody(req);
      const authUser = await db.users.findAuthByIdentifier(user.username);
      if (!authUser || !verifyPassword(String(body.accountPassword ?? ''), authUser.password_hash)) {
        return sendJson(res, 403, { error: 'Account-Passwort ist falsch.' });
      }
      const vault = await getSecretsVault(user.id);
      for (const t of vault.trustedUsers) {
        await removeOwnerFromSharedIndex(t.userId, user.id);
      }
      await saveSecretsVault(user.id, { passcodeHash: '', passcodeVersion: Number(vault.passcodeVersion || 1) + 1, secrets: [], trustedUsers: [] });
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/secrets' && method === 'GET') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 200, payload);
    }

    if (pathname === '/api/secrets' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const body = await readJsonBody(req);
      const title = String(body.title || 'Geheimnis').trim().slice(0, 120) || 'Geheimnis';
      const content = String(body.content || '').trim().slice(0, 10000);
      if (!content) {
        return sendJson(res, 400, { error: 'Bitte gib ein Geheimnis ein.' });
      }
      const allowedCats = ['Privat', 'Passwort', 'Notiz', 'Wichtig', 'Code'];
      const category = allowedCats.includes(body.category) ? body.category : 'Privat';
      const nowIso = new Date().toISOString();
      const entry = {
        id: 'sec_' + crypto.randomBytes(6).toString('hex'),
        titleEnc: encryptSecretValue(title),
        contentEnc: encryptSecretValue(content),
        category,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      vault.secrets.unshift(entry);
      if (vault.secrets.length > 200) vault.secrets = vault.secrets.slice(0, 200);
      await saveSecretsVault(user.id, vault);
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 201, { secretId: entry.id, ...payload });
    }

    if (pathname.startsWith('/api/secrets/trust/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const targetUserId = Number(pathname.slice('/api/secrets/trust/'.length).replace(/\/+$/, ''));
      if (!targetUserId) return sendJson(res, 400, { error: 'Ungültige Nutzer-ID.' });
      vault.trustedUsers = vault.trustedUsers.filter((t) => Number(t.userId) !== targetUserId);
      await saveSecretsVault(user.id, vault);
      await removeOwnerFromSharedIndex(targetUserId, user.id);
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 200, payload);
    }

    if (pathname === '/api/secrets/trust' && method === 'POST') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const body = await readJsonBody(req);
      const targetUserId = Number(body.targetUserId);
      if (!targetUserId || targetUserId === Number(user.id)) {
        return sendJson(res, 400, { error: 'Bitte wähle einen anderen vertrauten Nutzer aus.' });
      }
      const targetProfile = await db.users.findPublicProfile(targetUserId);
      if (!targetProfile) {
        return sendJson(res, 404, { error: 'Nutzer nicht gefunden.' });
      }
      const scope = body.scope === 'selected' ? 'selected' : 'all';
      const ownIds = new Set(vault.secrets.map((s) => String(s.id)));
      const secretIds = scope === 'selected'
        ? Array.from(new Set((Array.isArray(body.secretIds) ? body.secretIds : []).map(String).filter((id) => ownIds.has(id))))
        : [];
      if (scope === 'selected' && !secretIds.length) {
        return sendJson(res, 400, { error: 'Bitte wähle mindestens ein Geheimnis aus.' });
      }
      const idx = vault.trustedUsers.findIndex((t) => Number(t.userId) === targetUserId);
      const nextEntry = {
        userId: targetUserId,
        scope,
        secretIds,
        grantedAt: new Date().toISOString()
      };
      if (idx >= 0) vault.trustedUsers[idx] = nextEntry;
      else vault.trustedUsers.unshift(nextEntry);
      await saveSecretsVault(user.id, vault);
      await addOwnerToSharedIndex(targetUserId, user.id);
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 200, { unlockedUser: targetProfile, ...payload });
    }

    if (pathname.startsWith('/api/secrets/') && method === 'PUT') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const secretId = decodeURIComponent(pathname.slice('/api/secrets/'.length).replace(/\/+$/, ''));
      const existing = vault.secrets.find((s) => String(s.id) === secretId);
      if (!existing) return sendJson(res, 404, { error: 'Geheimnis nicht gefunden.' });
      const body = await readJsonBody(req);
      const title = String(body.title || 'Geheimnis').trim().slice(0, 120) || 'Geheimnis';
      const content = String(body.content || '').trim().slice(0, 10000);
      if (!content) return sendJson(res, 400, { error: 'Geheimnis darf nicht leer sein.' });
      const allowedCats = ['Privat', 'Passwort', 'Notiz', 'Wichtig', 'Code'];
      const category = allowedCats.includes(body.category) ? body.category : (existing.category || 'Privat');
      existing.titleEnc = encryptSecretValue(title);
      existing.contentEnc = encryptSecretValue(content);
      existing.category = category;
      existing.updatedAt = new Date().toISOString();
      await saveSecretsVault(user.id, vault);
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 200, payload);
    }

    if (pathname.startsWith('/api/secrets/') && method === 'DELETE') {
      const user = await getCurrentUser(req);
      if (!requireAuth(user, res)) return;
      const vault = await getSecretsVault(user.id);
      if (!requireSecretsVaultUnlock(req, user, vault, res)) return;
      const secretId = decodeURIComponent(pathname.slice('/api/secrets/'.length).replace(/\/+$/, ''));
      const before = vault.secrets.length;
      vault.secrets = vault.secrets.filter((s) => String(s.id) !== secretId);
      if (vault.secrets.length === before) return sendJson(res, 404, { error: 'Geheimnis nicht gefunden.' });
      for (const t of vault.trustedUsers) {
        if (Array.isArray(t.secretIds)) {
          t.secretIds = t.secretIds.filter((id) => String(id) !== secretId);
        }
      }
      await saveSecretsVault(user.id, vault);
      const payload = await buildSecretsVaultPayload(user.id, vault);
      return sendJson(res, 200, payload);
    }

    // ── STATIC & PROTECTED VIEW SERVING ──────────────────────────────────────
    let relPath = decodeURIComponent(pathname);
    if (pathname === '/sw.js' && method === 'GET') {
      const swPath = path.join(PUBLIC_DIR, 'sw.js');
      if (!fs.existsSync(swPath)) {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Service-Worker-Allowed': '/',
        'Cache-Control': 'no-cache'
      });
      return fs.createReadStream(swPath).pipe(res);
    }

    if (relPath === '/robots.txt') {
      const robotsPath = path.join(PUBLIC_DIR, 'robots.txt');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      if (fs.existsSync(robotsPath)) return fs.createReadStream(robotsPath).pipe(res);
      return res.end('User-agent: *\nAllow: /labs/\nAllow: /llms.txt\n');
    }
    if (relPath === '/llms.txt' || relPath === '/.well-known/llms.txt') {
      const { text } = await getAiSystemText();
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60' });
      return res.end(text);
    }
    if (relPath === '/sitemap.xml') {
      const { xml } = await getSitemapXml();
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=60' });
      return res.end(xml);
    }

    if (relPath === '/mobile' || relPath === '/mobile/') {
      const user = await getCurrentUser(req);
      res.writeHead(302, { Location: user ? '/chat/?app=1' : '/login/?app=1', 'Cache-Control': 'no-store' });
      return res.end();
    }
    if (relPath === '/anrufe' || relPath === '/anrufe/' || relPath === '/video' || relPath === '/video/') {
      const qs = parsedUrl.search || '';
      res.writeHead(302, { Location: '/chat/' + qs, 'Cache-Control': 'no-store' });
      return res.end();
    }
    if (relPath === '/api' || relPath === '/api/') {
      res.writeHead(302, { Location: '/api-portal/' });
      return res.end();
    }
    const cleanRoutes = ['/admin', '/account', '/labs', '/gate', '/login', '/register', '/forgot-password', '/chat', '/api-portal', '/developer', '/control-center', '/love', '/secrets'];
    if (cleanRoutes.includes(relPath)) {
      res.writeHead(302, { Location: relPath + '/' + (parsedUrl.search || '') });
      return res.end();
    }

    const isSharedAsset = relPath.startsWith('/shared/');
    const isAuthPage = relPath.startsWith('/gate/') || relPath.startsWith('/login/') || relPath.startsWith('/register/') || relPath.startsWith('/forgot-password/');
    const isAiLabsPreview = isAiCrawlerReq && (relPath === '/' || relPath === '/labs/');

    if (!isSharedAsset && !isAuthPage && !isAiLabsPreview) {
      const user = await getCurrentUser(req);
      if (!user) {
        res.writeHead(302, { Location: isMobileAppReq ? '/login/?app=1' : '/login/', 'Cache-Control': 'no-store' });
        return res.end();
      }
    }

    if (relPath.endsWith('/')) relPath += 'index.html';
    const baseDir = isSharedAsset ? PUBLIC_DIR : VIEWS_DIR;
    let filePath = path.join(baseDir, relPath);
    if (!filePath.startsWith(baseDir)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const isAiDossierPage = !isSharedAsset && (relPath === '/index.html' || relPath === '/gate/index.html' || relPath === '/labs/index.html');
    if (isAiDossierPage && ext === '.html') {
      const aiTextData = await getAiSystemText();
      if (aiTextData.isCustom) {
        const html = applyAiTextToHtml(fs.readFileSync(filePath, 'utf8'), aiTextData.text);
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'text/html; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        return res.end(html);
      }
    }
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': (isSharedAsset && !DEV_QUICK_TEST_LOGIN) ? 'public, max-age=300' : 'no-store'
    });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) sendJson(res, 500, { error: err.message || 'Interner Serverfehler' });
  }
}

const server = http.createServer(requestHandler);

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`ehoser+ (${db.driver}) läuft auf http://${HOST}:${PORT}`);
  });
}

module.exports = requestHandler;
module.exports.server = server;
module.exports.db = db;
module.exports.requestHandler = requestHandler;
