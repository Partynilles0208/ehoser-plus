'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

// Load .env if present (in root or ehoser-store-co/.env as fallback for API keys)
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
loadEnvFile(path.join(__dirname, 'ehoser-store-co', '.env'));

const PORT = Number(process.env.PORT || 3070);
const HOST = process.env.HOST || '127.0.0.1';
const isVercel = Boolean(process.env.VERCEL);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_PATH = isVercel ? '/tmp/ehoser-plus.db' : path.join(__dirname, 'ehoser-plus.db');
const START_TIME = Date.now();
const TOKEN_SECRET = process.env.JWT_SECRET || crypto.createHash('sha256').update(__dirname + '-ehoser-golden-secret').digest('hex');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');

// ── Schema Initialization ────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    email TEXT,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'VIP Member',
    tier TEXT DEFAULT 'Golden Member',
    status_text TEXT DEFAULT 'Online',
    two_fa_enabled INTEGER DEFAULT 1,
    bio TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    device TEXT NOT NULL,
    location TEXT NOT NULL,
    ip TEXT NOT NULL,
    is_current INTEGER DEFAULT 0,
    last_active TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS backup_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    used INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    method TEXT DEFAULT 'email',
    verified INTEGER DEFAULT 0,
    used INTEGER DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_threads (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'direct',
    badge TEXT DEFAULT 'VIP',
    subtitle TEXT DEFAULT '',
    unread_count INTEGER DEFAULT 0,
    is_bot INTEGER DEFAULT 0,
    encryption_key TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    sender_role TEXT DEFAULT '',
    is_own INTEGER DEFAULT 0,
    body TEXT NOT NULL,
    code_snippet TEXT DEFAULT '',
    code_filename TEXT DEFAULT '',
    voice_duration TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS call_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact TEXT NOT NULL,
    direction TEXT NOT NULL,
    duration TEXT NOT NULL,
    quality TEXT DEFAULT 'Opus HD 96kHz',
    missed INTEGER DEFAULT 0,
    badge TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS call_favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    handle TEXT NOT NULL,
    icon TEXT DEFAULT 'person',
    status TEXT DEFAULT 'online'
  );

  CREATE TABLE IF NOT EXISTS video_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id TEXT NOT NULL DEFAULT '888-AUREUS',
    sender TEXT NOT NULL,
    body TEXT NOT NULL,
    is_own INTEGER DEFAULT 0,
    is_system INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS video_notes (
    room_id TEXT PRIMARY KEY,
    summary TEXT NOT NULL,
    checklist_json TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dev_projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    env TEXT NOT NULL DEFAULT 'Production',
    version TEXT NOT NULL DEFAULT 'v1.0.0',
    description TEXT NOT NULL,
    endpoint_label TEXT NOT NULL DEFAULT 'Webhook URL',
    endpoint_url TEXT NOT NULL,
    metric_label TEXT NOT NULL DEFAULT 'Traffic',
    metric_value TEXT NOT NULL DEFAULT '0 req/min',
    uptime TEXT NOT NULL DEFAULT '99.98%',
    icon TEXT NOT NULL DEFAULT 'terminal',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    name TEXT NOT NULL,
    key_value TEXT UNIQUE NOT NULL,
    key_prefix TEXT NOT NULL,
    scope TEXT NOT NULL DEFAULT 'all',
    revoked INTEGER DEFAULT 0,
    requests_used INTEGER DEFAULT 0,
    requests_limit INTEGER DEFAULT 100000,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dev_webhooks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    events_json TEXT NOT NULL,
    active INTEGER DEFAULT 1,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dev_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status_code TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    event_name TEXT NOT NULL,
    latency_ms INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    pinned INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'todo',
    priority TEXT NOT NULL DEFAULT 'normal',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_sites (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    accent TEXT NOT NULL DEFAULT '#f59e0b',
    html_content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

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

function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 7 * 86400 * 1000 })).toString('base64url');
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

// ── Seed Initial Data (only if empty) ────────────────────────────────────────
function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (username, display_name, email, password_hash, role, tier, status_text, two_fa_enabled, bio)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertUser.run('meisterlool_707', 'meisterlool_707', 'meisterlool@ehoser.plus', hashPassword('ehoser2026!'), 'Master Admin', 'Golden Founder', 'Online', 1, 'Gründer & Architekt der ehoser+ Golden Platform.');
    insertUser.run('viktor_vance', 'Viktor Vance', 'viktor@ehoser.plus', hashPassword('demo123456'), 'VP Architect', 'Council VIP', 'Online', 1, 'Lead Infrastructure & Quantum Mesh.');
    insertUser.run('eleni_vance', 'Eleni Vance', 'eleni@ehoser.plus', hashPassword('demo123456'), 'Lead Dev', 'Golden Pro', 'Online', 1, 'API Gateway & Webhook Core.');
    insertUser.run('elena_rostova', 'Elena Rostova', 'elena@ehoser.plus', hashPassword('demo123456'), 'Partner', 'Zurich Branch', 'Beschäftigt', 1, 'Capital Strategy & Governance.');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM sessions').get().c === 0) {
    const ins = db.prepare('INSERT INTO sessions (id, user_id, device, location, ip, is_current, last_active) VALUES (?, ?, ?, ?, ?, ?, ?)');
    ins.run('sess_current_01', 1, 'Windows / Desktop — ehoser+ Web', 'München, Deutschland', '84.115.22.91', 1, 'Gerade aktiv');
    ins.run('sess_mobile_02', 1, 'iPhone 16 Pro — ehoser+ Native App', 'Frankfurt am Main, Deutschland', '178.62.204.14', 0, 'vor 14 Minuten');
    ins.run('sess_cli_03', 1, 'Dev Daemon CLI — Ubuntu Server', 'Zürich, Schweiz', '194.230.77.10', 0, 'vor 2 Stunden');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM backup_codes').get().c === 0) {
    const ins = db.prepare('INSERT INTO backup_codes (user_id, code, used) VALUES (?, ?, ?)');
    for (let i = 0; i < 8; i++) {
      const code = `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      ins.run(1, code, 0);
    }
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM chat_threads').get().c === 0) {
    const insThread = db.prepare('INSERT INTO chat_threads (id, name, category, badge, subtitle, unread_count, is_bot, encryption_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insThread.run('aureus-council', 'Aureus Council / Alpha', 'vip', 'Council VIP', 'End-to-End Golden Encrypted • 7 Nodes', 3, 0, '0x88F4...A94E');
    insThread.run('eleni-vance', 'Eleni Vance (Lead Dev)', 'direct', 'Dev Cluster', 'Webhook & API Core Sync', 0, 0, '0x41B9...77C2');
    insThread.run('aura-ai', 'Aura AI Autonomous Core', 'channels', 'Auto Agent', 'Integrierte ehoser+ KI-Engine', 0, 1, '0x99A0...E10F');
    insThread.run('max-von-h', 'Maximilian von H.', 'direct', 'Series B', 'Private Capital Desk', 0, 0, '0x2D31...88B0');
    insThread.run('sentinel-guardian', 'ehoser+ Sentinel Guardian', 'channels', 'Security', 'Cipher Status: Grün', 0, 0, '0x7E01...44AA');

    const insMsg = db.prepare('INSERT INTO chat_messages (thread_id, sender, sender_role, is_own, body, code_snippet, code_filename, voice_duration) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insMsg.run('aureus-council', 'Viktor Vance', 'VP ARCHITECT', 0, 'Die Synchronisation der Layer-0 Nodes über das ehoser+ Mainnet ist abgeschlossen. Hier ist die initiale Signatur für den Smart Token Staking Pool:', 'function executeGoldenRelay(address recipient, uint256 quorum) external returns (bytes32 txHash) {\n  require(msg.sender == AUREUS_COUNCIL_ALPHA, "Unauthorized node access");\n  return keccak256(abi.encodePacked(recipient, quorum, block.timestamp));\n}', 'AUREUS_SMART_CONTRACT.SOL', '');
    insMsg.run('aureus-council', 'meisterlool_707', 'OWNER', 1, 'Ausgezeichnet. Ich habe den Gas-Limit Overhead gegengeprüft. Die Latenz bleibt stabil unter 18ms über Frankfurt und Singapur.', '', '', '');
    insMsg.run('aureus-council', 'Eleni Vance', 'LEAD DEV', 0, 'Kurzes Audio-Briefing zum Webhook-Rollout:', '', '', '0:42 / 1:28');
    insMsg.run('aureus-council', 'Viktor Vance', 'VP ARCHITECT', 0, 'Nodes wurden autorisiert. Quantum Bridge steht. Wir können das Mainnet-Rollout um 16:00 CET beginnen.', '', '', '');
    insMsg.run('eleni-vance', 'Eleni Vance', 'LEAD DEV', 0, 'Hast du den neuen Webhook-Endpoint schon reviewed? Die Latenz liegt bei 11ms.', '', '', '');
    insMsg.run('aura-ai', 'Aura AI', 'BOT', 0, 'Hallo meisterlool_707! Ich bin Aura AI, direkt verbunden mit deinem ehoser+ Workspace. Frag mich nach Code, Zusammenfassungen, Ideen oder System-Status!', '', '', '');
    insMsg.run('max-von-h', 'Maximilian von H.', 'PARTNER', 0, 'Die Zuteilung für Series B ist damit final geschlossen.', '', '', '');
    insMsg.run('sentinel-guardian', 'Sentinel Guardian', 'SYSTEM', 0, 'Keine Sicherheitsanomalien festgestellt. Cipher Status: Grün. Alle 2FA-Schlüssel validiert.', '', '', '');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM call_logs').get().c === 0) {
    const insCall = db.prepare('INSERT INTO call_logs (contact, direction, duration, quality, missed, badge) VALUES (?, ?, ?, ?, ?, ?)');
    insCall.run('auric_alpha', 'Eingehend', '14:32 Min', 'Opus HD 96kHz', 0, 'verified');
    insCall.run('Sovereign_Node', 'Ausgehend', '03:48 Min', 'Opus HD 96kHz', 0, 'diamond');
    insCall.run('elysium_guild', 'Verpasst (2)', '00:00 Min', 'Verpasst', 1, 'missed');
    insCall.run('Vault_Overseer', 'Verschlüsselt', '28:10 Min', 'Crypto Shield v4', 0, 'shield');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM call_favorites').get().c === 0) {
    const insFav = db.prepare('INSERT INTO call_favorites (name, handle, icon, status) VALUES (?, ?, ?, ?)');
    insFav.run('AI Assistant', '+49 800 707 AI', 'smart_toy', 'online');
    insFav.run('Core Guild', '+49 800 707 CORE', 'groups', 'online');
    insFav.run('Support VIP', '+49 800 707 VIP', 'support_agent', 'busy');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM video_messages').get().c === 0) {
    const insVid = db.prepare('INSERT INTO video_messages (room_id, sender, body, is_own, is_system) VALUES (?, ?, ?, ?, ?)');
    insVid.run('888-AUREUS', 'Elena Rostova', 'Die Quartalskennzahlen übertreffen das Forecast-Modell um 14.8%.', 0, 0);
    insVid.run('888-AUREUS', 'meisterlool_707', 'Perfekt. Wir schalten den Transfer um 14:30 Uhr über das API-Gateway frei.', 1, 0);
    insVid.run('888-AUREUS', 'System', '[SECURE] 256-Bit Ledger Verification Signature Hash: 0x9b7a...33f', 0, 1);
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM video_notes').get().c === 0) {
    db.prepare('INSERT INTO video_notes (room_id, summary, checklist_json) VALUES (?, ?, ?)').run(
      '888-AUREUS',
      'Der Liquiditätsplan für Q3 wurde einstimmig freigegeben. Der Ausbau der API-Endpunkte für private Institutionen startet kommenden Montag.',
      JSON.stringify([
        { text: 'Züricher Notariat Freigabe bestätigt', done: true },
        { text: 'Audit-Log Export an Kontrollzentrum senden', done: false }
      ])
    );
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM dev_projects').get().c === 0) {
    const insProj = db.prepare('INSERT INTO dev_projects (id, name, env, version, description, endpoint_label, endpoint_url, metric_label, metric_value, uptime, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insProj.run('app_gold_99182', 'ehoser-bot-v2', 'Production', 'v2.4.1', 'Autonome Moderations- & VIP-Zugangs-Engine mit Live-Messaging und Golden-Matrix-Bridge.', 'Webhook URL', 'https://api.ehoser.plus/v2/wh_bot_prod_live', 'Traffic & Ingestion', '1,240 req/min', 'Uptime: 99.98%', 'smart_toy');
    insProj.run('app_webrtc_44021', 'WebRTC Bridge', 'Production', 'v3.1.0', 'Low-Latency Peer-Routing Gateway für 4K-Audio- und Videoanrufe mit E2EE-Hardwarebeschleunigung.', 'Signaling Socket URL', 'wss://rtc.ehoser.plus/v1/peer_stream_live', 'Aktive Sessions', '842 Streams', 'Jitter: < 1.2ms', 'video_camera_front');
    insProj.run('app_pay_81093', 'Payment Gateway', 'Staging', 'v1.9.0-rc2', 'Multi-Currency Settlement Hub inklusive Instant SEPA, Krypto-Invoicing & automated Escrow.', 'Sandbox Webhook URL', 'https://sandbox.ehoser.plus/v1/ipn_notify', 'Test Transaktionen', '99.4% Erfolg', 'Sandbox Mode', 'credit_card');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM api_keys').get().c === 0) {
    const insKey = db.prepare('INSERT INTO api_keys (id, project_id, name, key_value, key_prefix, scope, requests_used, requests_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insKey.run('key_live_master', 'app_gold_99182', 'Produktions-Master-Key', 'eh_live_99f8ec712a4b8890cf2134a1', 'eh_live_99f8••••••••••••34a1', 'all', 78420, 100000);
    insKey.run('key_rtc_bridge', 'app_webrtc_44021', 'WebRTC Signaling Key', 'eh_live_44c2ab9011de5521ab0981f2', 'eh_live_44c2••••••••••••81f2', 'calls', 12490, 100000);
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM dev_webhooks').get().c === 0) {
    db.prepare('INSERT INTO dev_webhooks (url, events_json, active) VALUES (?, ?, 1)').run(
      'https://api.ehoser.plus/webhooks/golden-events',
      JSON.stringify(['app.event_trigger', 'user.verified', 'call.completed'])
    );
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM dev_events').get().c === 0) {
    const insEv = db.prepare('INSERT INTO dev_events (status_code, method, path, event_name, latency_ms) VALUES (?, ?, ?, ?, ?)');
    insEv.run('200 OK', 'POST', '/v2/wh_bot_prod_live', 'member.joined_golden_room', 12);
    insEv.run('200 OK', 'POST', '/v1/peer_stream_live', 'webrtc.sdp_exchange_verified', 8);
    insEv.run('202 ACCEPTED', 'POST', '/v1/ipn_notify', 'invoice.test_payment_received', 19);
    insEv.run('200 OK', 'GET', '/v2/auth/verify_cluster_token', 'ehoser-auth-node-3', 6);
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM app_notes').get().c === 0) {
    const insNote = db.prepare('INSERT INTO app_notes (user_id, title, content, pinned) VALUES (?, ?, ?, ?)');
    insNote.run(1, 'ehoser+ Roadmap', '1. Aureus Messenger mit Echtzeit-SSE\n2. Control Center mit den wichtigsten Apps aus ehoser-store-co\n3. Live API Sandbox & Developer Console', 1);
    insNote.run(1, 'VIP Cluster Zugänge', 'Frankfurt EU-Central aktiv · Latenz 12ms · Quantum Cipher aktiv.', 0);
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM app_todos').get().c === 0) {
    const insTodo = db.prepare('INSERT INTO app_todos (user_id, title, status, priority) VALUES (?, ?, ?, ?)');
    insTodo.run(1, 'Aureate API v1 Endpunkte testen', 'done', 'high');
    insTodo.run(1, 'Control Center Apps kuratieren', 'in_progress', 'high');
    insTodo.run(1, 'WebRTC Video-Konferenz verifizieren', 'todo', 'normal');
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM app_sites').get().c === 0) {
    db.prepare('INSERT INTO app_sites (id, slug, title, subtitle, accent, html_content) VALUES (?, ?, ?, ?, ?, ?)').run(
      'site_golden_01',
      'golden-launch',
      'ehoser+ Golden Launch',
      'Exklusive Plattform für Kommunikation, KI und Developer-Tools.',
      '#f59e0b',
      '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>ehoser+ Golden Launch</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0804;color:#fff3cf;font-family:system-ui,sans-serif;text-align:center}main{padding:48px;border:1px solid rgba(245,158,11,.35);border-radius:24px;background:rgba(28,21,12,.85);max-width:600px}h1{color:#ffc174;font-size:2.6rem;margin:0 0 12px}p{color:#d8c3ad;line-height:1.6}</style></head><body><main><h1>ehoser+ Golden Launch</h1><p>Erstellt mit dem ehoser+ Sites Studio im Control Center.</p></main></body></html>'
    );
  }
}

seedDatabase();

// ── SSE Streams ──────────────────────────────────────────────────────────────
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

function logDevEvent(statusCode, method, reqPath, eventName, latencyMs = 11) {
  const info = db.prepare('INSERT INTO dev_events (status_code, method, path, event_name, latency_ms) VALUES (?, ?, ?, ?, ?)').run(
    statusCode, method, reqPath, eventName, latencyMs
  );
  const row = db.prepare('SELECT * FROM dev_events WHERE id = ?').get(info.lastInsertRowid);
  broadcastSSE(devEventClients, 'dev-event', row);
  return row;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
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
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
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

function getCurrentUser(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const decoded = verifyToken(auth.slice(7).trim());
    if (decoded && decoded.id) {
      const user = db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, created_at FROM users WHERE id = ?').get(decoded.id);
      if (user) return user;
    }
  }
  // Default active workspace owner for seamless experience
  return db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, created_at FROM users WHERE id = 1').get();
}

function generateLocalAIReply(messages, mode = 'ki') {
  const last = [...(messages || [])].reverse().find((m) => m && m.content);
  const prompt = String(last?.content || '').trim();
  const lower = prompt.toLowerCase();

  if (mode === 'learning') {
    return `Ehoser Learning Assistent:\n\nDeine Anfrage: "${prompt}"\n\nTipp: Nutze klare Beispielsätze und achte auf Zeitform & Artikel. Wenn du möchtest, übersetze ich den Satz direkt ins Englische, Spanische oder Französische!`;
  }

  if (!prompt) return 'Wie kann ich dir heute im ehoser+ Workspace helfen?';
  if (lower.includes('hallo') || lower.includes('hi') || lower.includes('servus') || lower.includes('moin')) {
    return 'Willkommen im ehoser+ Golden Workspace! Ich bin Aura AI. Frag mich gerne zu Code, Texten, Berechnungen, Ideen oder deinem System-Status.';
  }
  if (lower.includes('status') || lower.includes('server') || lower.includes('uptime')) {
    const upSec = Math.floor((Date.now() - START_TIME) / 1000);
    return `System-Telemetrie (Live):\n• Server-Status: 100% Operativ\n• Laufzeit: ${upSec}s\n• Datenbank: SQLite WAL verbunden\n• Module: Chat, Anrufe, Video, API, Developer & Control Center aktiv.`;
  }
  if (lower.includes('code') || lower.includes('javascript') || lower.includes('api') || lower.includes('fetch')) {
    return `Hier ist ein direkt nutzbares Snippet für die ehoser+ API:\n\n\`\`\`js\nconst res = await fetch('/api/v1/messages', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json', 'x-api-key': 'DEIN_KEY' },\n  body: JSON.stringify({ recipient_id: 'aureus-council', payload: 'Hallo Mesh!' })\n});\nconsole.log(await res.json());\n\`\`\``;
  }
  if (lower.includes('zusammenfass') || lower.includes('plan') || lower.includes('todo')) {
    return `Strukturierter Aktionsplan:\n1. Ziel definieren & Kernmodule priorisieren\n2. Control Center App-Hub für tägliche Workflows nutzen\n3. API-Schlüssel im Developer Hub absichern\n4. Live-Tests über die Sandbox verifizieren.`;
  }
  return `Aura AI (ehoser+ Lokal-Engine):\n\nIch habe deine Eingabe analysiert: "${prompt.slice(0, 180)}".\n\n• Status: Direkt im ehoser+ Workspace verarbeitet.\n• Tipp: Hinterlege optional einen GROQ_API_KEY oder OPENAI_API_KEY in der .env, um zusätzlich Cloud-LLMs (GPT-OSS / Llama) direkt über /api/ki anzubinden.`;
}

async function callUpstreamAI(messages, mode = 'ki') {
  const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { reply: generateLocalAIReply(messages, mode), provider: 'ehoser+ Local Core' };
  }
  const isGroq = Boolean(process.env.GROQ_API_KEY);
  const url = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
  const model = isGroq ? 'llama-3.3-70b-versatile' : (process.env.PREMIUM_OPENAI_MODEL || 'gpt-4o-mini');
  const systemMsg = {
    role: 'system',
    content: mode === 'learning'
      ? 'Du bist ehoser Learning, ein präziser Sprach- und Lernassistent auf Deutsch.'
      : 'Du bist Aura AI, der intelligente Assistent von ehoser+ (Golden Edition). Antworte präzise, hilfreich und meist auf Deutsch.'
  };
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [systemMsg, ...messages.slice(-12).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') }))],
        max_tokens: 700
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (content) return { reply: content, provider: isGroq ? 'Groq Cloud' : 'OpenAI' };
  } catch {
    // Fallback cleanly to local engine
  }
  return { reply: generateLocalAIReply(messages, mode), provider: 'ehoser+ Local Core' };
}

// ── HTTP Server & Router ─────────────────────────────────────────────────────
async function requestHandler(req, res) {
  const startMs = Date.now();
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const rewrittenPath = parsedUrl.searchParams.get('__path');
  const pathname = rewrittenPath
    ? (rewrittenPath.startsWith('/') ? rewrittenPath : '/' + rewrittenPath)
    : parsedUrl.pathname;
  const method = req.method || 'GET';

  // CORS for API
  if (pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,x-api-key');
    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
  }

  try {
    // ── AUTH & PROFILE ───────────────────────────────────────────────────────
    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getCurrentUser(req);
      const users = db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, created_at FROM users ORDER BY id ASC').all();
      return sendJson(res, 200, { user, users });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const identifier = String(body.username || body.identifier || '').trim();
      const password = String(body.password || '');
      const userRow = db.prepare('SELECT * FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(identifier, identifier);
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        return sendJson(res, 401, { error: 'Benutzername/E-Mail oder Passwort ungültig.' });
      }
      const token = signToken({ id: userRow.id, username: userRow.username });
      const sessId = 'sess_' + crypto.randomBytes(6).toString('hex');
      db.prepare('INSERT INTO sessions (id, user_id, device, location, ip, is_current, last_active) VALUES (?, ?, ?, ?, ?, 0, ?)').run(
        sessId, userRow.id, req.headers['user-agent']?.slice(0, 42) || 'Web Browser', 'Deutschland', req.socket.remoteAddress || '127.0.0.1', 'Gerade aktiv'
      );
      logDevEvent('200 OK', 'POST', '/api/auth/login', `user.authenticated:${userRow.username}`, Date.now() - startMs);
      const { password_hash, ...safeUser } = userRow;
      return sendJson(res, 200, { token, user: safeUser });
    }

    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const rawUsername = String(body.username || '').trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_.-]/g, '');
      const displayName = String(body.displayName || body.display_name || rawUsername).trim().slice(0, 50);
      const password = String(body.password || '');
      const email = String(body.email || '').trim();
      if (rawUsername.length < 3) return sendJson(res, 400, { error: 'Benutzername muss mindestens 3 Zeichen haben.' });
      if (password.length < 6) return sendJson(res, 400, { error: 'Passwort muss mindestens 6 Zeichen haben.' });
      if (db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(rawUsername)) {
        return sendJson(res, 409, { error: 'Benutzername ist bereits vergeben.' });
      }
      if (email && db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email)) {
        return sendJson(res, 409, { error: 'Diese E-Mail-Adresse ist bereits registriert.' });
      }
      const info = db.prepare('INSERT INTO users (username, display_name, email, password_hash, role, tier, status_text, two_fa_enabled, bio) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)').run(
        rawUsername, displayName || rawUsername, email || `${rawUsername}@ehoser.plus`, hashPassword(password), 'VIP Member', 'Golden Member', 'Online', 'Neues Mitglied der ehoser+ Golden Platform.'
      );
      const newUserId = Number(info.lastInsertRowid);
      db.prepare('INSERT INTO sessions (id, user_id, device, location, ip, is_current, last_active) VALUES (?, ?, ?, ?, ?, 1, ?)').run(
        'sess_' + crypto.randomBytes(6).toString('hex'), newUserId, req.headers['user-agent']?.slice(0, 42) || 'Web Browser', 'Deutschland', req.socket.remoteAddress || '127.0.0.1', 'Gerade aktiv'
      );
      const insCode = db.prepare('INSERT INTO backup_codes (user_id, code, used) VALUES (?, ?, 0)');
      for (let i = 0; i < 4; i++) {
        insCode.run(newUserId, `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
      }
      const user = db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, created_at FROM users WHERE id = ?').get(newUserId);
      const token = signToken({ id: user.id, username: user.username });
      logDevEvent('201 CREATED', 'POST', '/api/auth/register', `user.created:${rawUsername}`, Date.now() - startMs);
      return sendJson(res, 201, { token, user });
    }

    if (pathname === '/api/auth/forgot-password' && method === 'POST') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const methodType = body.method === 'sms' ? 'sms' : 'email';
      if (!identifier) return sendJson(res, 400, { error: 'Bitte E-Mail oder Benutzernamen angeben.' });
      const userRow = db.prepare('SELECT id, username, email FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(identifier, identifier);
      if (!userRow) {
        return sendJson(res, 404, { error: 'Kein passendes ehoser+ Konto gefunden.' });
      }
      const code = String(crypto.randomInt(100000, 999999));
      const expiresAt = Date.now() + 15 * 60 * 1000;
      db.prepare('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0').run(userRow.id);
      db.prepare('INSERT INTO password_resets (user_id, code, method, expires_at) VALUES (?, ?, ?, ?)').run(
        userRow.id, code, methodType, expiresAt
      );
      logDevEvent('200 OK', 'POST', '/api/auth/forgot-password', `auth.reset_requested:${userRow.username}`, Date.now() - startMs);
      return sendJson(res, 200, {
        success: true,
        method: methodType,
        maskedTarget: methodType === 'sms' ? '+49 ••• ••• 707' : (userRow.email || `${userRow.username}@ehoser.plus`),
        demoCode: code
      });
    }

    if (pathname === '/api/auth/verify-reset-code' && method === 'POST') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const code = String(body.code || '').trim();
      const userRow = db.prepare('SELECT id FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(identifier, identifier);
      if (!userRow) return sendJson(res, 404, { error: 'Konto nicht gefunden.' });
      const reset = db.prepare('SELECT * FROM password_resets WHERE user_id = ? AND code = ? AND used = 0 ORDER BY id DESC LIMIT 1').get(userRow.id, code);
      if (!reset || reset.expires_at < Date.now()) {
        return sendJson(res, 400, { error: 'Ungültiger oder abgelaufener Verifizierungscode.' });
      }
      db.prepare('UPDATE password_resets SET verified = 1 WHERE id = ?').run(reset.id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/auth/reset-password' && method === 'POST') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().replace(/^@+/, '');
      const code = String(body.code || '').trim();
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6) return sendJson(res, 400, { error: 'Neues Passwort muss mindestens 6 Zeichen lang sein.' });
      const userRow = db.prepare('SELECT id, username FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(identifier, identifier);
      if (!userRow) return sendJson(res, 404, { error: 'Konto nicht gefunden.' });
      const reset = db.prepare('SELECT * FROM password_resets WHERE user_id = ? AND code = ? AND verified = 1 AND used = 0 ORDER BY id DESC LIMIT 1').get(userRow.id, code);
      if (!reset || reset.expires_at < Date.now()) {
        return sendJson(res, 400, { error: 'Reset-Sitzung ungültig oder abgelaufen.' });
      }
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), userRow.id);
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(reset.id);
      logDevEvent('200 OK', 'POST', '/api/auth/reset-password', `auth.password_reset:${userRow.username}`, Date.now() - startMs);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/auth/profile' && method === 'PUT') {
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const displayName = String(body.display_name || user.display_name).trim().slice(0, 40);
      const email = String(body.email || user.email || '').trim().slice(0, 80);
      const statusText = String(body.status_text || user.status_text).trim().slice(0, 24);
      const bio = String(body.bio ?? user.bio ?? '').trim().slice(0, 240);
      db.prepare('UPDATE users SET display_name = ?, email = ?, status_text = ?, bio = ? WHERE id = ?').run(
        displayName, email, statusText, bio, user.id
      );
      const updated = db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, created_at FROM users WHERE id = ?').get(user.id);
      return sendJson(res, 200, { user: updated });
    }

    // ── CONTROL CENTER SECURITY & GOVERNANCE ─────────────────────────────────
    if (pathname === '/api/control/security' && method === 'GET') {
      const user = getCurrentUser(req);
      const sessions = db.prepare('SELECT * FROM sessions WHERE user_id = ? ORDER BY is_current DESC, created_at DESC').all(user.id);
      const backupCodes = db.prepare('SELECT * FROM backup_codes WHERE user_id = ? ORDER BY id ASC').all(user.id);
      return sendJson(res, 200, { two_fa_enabled: Boolean(user.two_fa_enabled), sessions, backupCodes });
    }

    if (pathname === '/api/control/2fa' && method === 'PUT') {
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const enabled = body.enabled ? 1 : 0;
      db.prepare('UPDATE users SET two_fa_enabled = ? WHERE id = ?').run(enabled, user.id);
      logDevEvent('200 OK', 'PUT', '/api/control/2fa', `security.2fa_${enabled ? 'enabled' : 'disabled'}`, Date.now() - startMs);
      return sendJson(res, 200, { two_fa_enabled: Boolean(enabled) });
    }

    if (pathname === '/api/control/backup-codes/regenerate' && method === 'POST') {
      const user = getCurrentUser(req);
      db.prepare('DELETE FROM backup_codes WHERE user_id = ?').run(user.id);
      const ins = db.prepare('INSERT INTO backup_codes (user_id, code, used) VALUES (?, ?, 0)');
      for (let i = 0; i < 8; i++) {
        ins.run(user.id, `EHO-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
      }
      const backupCodes = db.prepare('SELECT * FROM backup_codes WHERE user_id = ? ORDER BY id ASC').all(user.id);
      return sendJson(res, 200, { backupCodes });
    }

    if (pathname.startsWith('/api/control/sessions/') && method === 'DELETE') {
      const sessId = decodeURIComponent(pathname.split('/').pop());
      if (sessId === 'all-other') {
        const user = getCurrentUser(req);
        db.prepare('DELETE FROM sessions WHERE user_id = ? AND is_current = 0').run(user.id);
      } else {
        db.prepare('DELETE FROM sessions WHERE id = ? AND is_current = 0').run(sessId);
      }
      const user = getCurrentUser(req);
      const sessions = db.prepare('SELECT * FROM sessions WHERE user_id = ? ORDER BY is_current DESC, created_at DESC').all(user.id);
      return sendJson(res, 200, { sessions });
    }

    if (pathname === '/api/control/users' && method === 'GET') {
      const users = db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, created_at FROM users ORDER BY id ASC').all();
      return sendJson(res, 200, { users });
    }

    if (pathname.startsWith('/api/control/users/') && pathname.endsWith('/tier') && method === 'PUT') {
      const parts = pathname.split('/');
      const targetId = Number(parts[4]);
      const body = await readJsonBody(req);
      const tier = String(body.tier || 'Golden Member').slice(0, 32);
      const role = String(body.role || 'VIP Member').slice(0, 32);
      db.prepare('UPDATE users SET tier = ?, role = ? WHERE id = ?').run(tier, role, targetId);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/system/status' && method === 'GET') {
      const mem = process.memoryUsage();
      const totalReq = db.prepare('SELECT COALESCE(SUM(requests_used), 0) AS s FROM api_keys').get().s;
      return sendJson(res, 200, {
        status: 'operational',
        uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000),
        nodeVersion: process.version,
        memoryMb: Math.round(mem.rss / 1024 / 1024),
        usersCount: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
        messagesCount: db.prepare('SELECT COUNT(*) AS c FROM chat_messages').get().c,
        projectsCount: db.prepare('SELECT COUNT(*) AS c FROM dev_projects').get().c,
        apiRequestsTotal: totalReq,
        sseClients: chatClients.size + devEventClients.size
      });
    }

    // ── CHAT (AUREUS MESSENGER) ──────────────────────────────────────────────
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
      const threads = db.prepare(`
        SELECT t.*,
          (SELECT body FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_message,
          (SELECT sender FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_sender,
          (SELECT created_at FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_at
        FROM chat_threads t
        ORDER BY t.updated_at DESC
      `).all();
      return sendJson(res, 200, { threads });
    }

    if (pathname === '/api/chat/threads' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Name erforderlich' });
      const category = ['direct', 'channels', 'vip'].includes(body.category) ? body.category : 'direct';
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + crypto.randomBytes(2).toString('hex');
      const key = '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase();
      db.prepare('INSERT INTO chat_threads (id, name, category, badge, subtitle, unread_count, is_bot, encryption_key) VALUES (?, ?, ?, ?, ?, 0, 0, ?)').run(
        id, name, category, category === 'vip' ? 'Council VIP' : (category === 'channels' ? 'Channel' : 'Direct E2EE'), 'End-to-End Golden Encrypted', key
      );
      db.prepare('INSERT INTO chat_messages (thread_id, sender, sender_role, is_own, body) VALUES (?, ?, ?, 0, ?)').run(
        id, 'System', 'VAULT', `Verschlüsselter Kanal "${name}" mit Schlüssel ${key} initialisiert.`
      );
      const thread = db.prepare('SELECT * FROM chat_threads WHERE id = ?').get(id);
      return sendJson(res, 201, { thread });
    }

    const threadMsgMatch = pathname.match(/^\/api\/chat\/threads\/([^/]+)\/messages$/);
    if (threadMsgMatch && method === 'GET') {
      const threadId = decodeURIComponent(threadMsgMatch[1]);
      db.prepare('UPDATE chat_threads SET unread_count = 0 WHERE id = ?').run(threadId);
      const thread = db.prepare('SELECT * FROM chat_threads WHERE id = ?').get(threadId);
      if (!thread) return sendJson(res, 404, { error: 'Thread nicht gefunden' });
      const messages = db.prepare('SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY id ASC').all(threadId);
      return sendJson(res, 200, { thread, messages });
    }

    if (threadMsgMatch && method === 'POST') {
      const threadId = decodeURIComponent(threadMsgMatch[1]);
      const thread = db.prepare('SELECT * FROM chat_threads WHERE id = ?').get(threadId);
      if (!thread) return sendJson(res, 404, { error: 'Thread nicht gefunden' });
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const text = String(body.body || '').trim();
      const codeSnippet = String(body.code_snippet || '').trim();
      const codeFilename = String(body.code_filename || '').trim();
      if (!text && !codeSnippet) return sendJson(res, 400, { error: 'Nachricht darf nicht leer sein.' });

      const ins = db.prepare('INSERT INTO chat_messages (thread_id, sender, sender_role, is_own, body, code_snippet, code_filename) VALUES (?, ?, ?, 1, ?, ?, ?)').run(
        threadId, user.display_name, user.role.toUpperCase(), text, codeSnippet, codeFilename
      );
      db.prepare("UPDATE chat_threads SET updated_at = datetime('now') WHERE id = ?").run(threadId);
      const msg = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(ins.lastInsertRowid);
      broadcastSSE(chatClients, 'message', msg);
      logDevEvent('201 CREATED', 'POST', `/api/chat/threads/${threadId}/messages`, 'chat.message_sent', Date.now() - startMs);

      let botReply = null;
      if (thread.is_bot || text.toLowerCase().includes('@aura')) {
        const history = db.prepare('SELECT sender, is_own, body FROM chat_messages WHERE thread_id = ? ORDER BY id DESC LIMIT 8').all(threadId).reverse();
        const ai = await callUpstreamAI(history.map((m) => ({ role: m.is_own ? 'user' : 'assistant', content: m.body })), 'ki');
        const botIns = db.prepare('INSERT INTO chat_messages (thread_id, sender, sender_role, is_own, body) VALUES (?, ?, ?, 0, ?)').run(
          threadId, 'Aura AI', 'AUTO AGENT', ai.reply
        );
        botReply = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(botIns.lastInsertRowid);
        broadcastSSE(chatClients, 'message', botReply);
      }

      return sendJson(res, 201, { message: msg, botReply });
    }

    const rotateKeyMatch = pathname.match(/^\/api\/chat\/threads\/([^/]+)\/rotate-key$/);
    if (rotateKeyMatch && method === 'POST') {
      const threadId = decodeURIComponent(rotateKeyMatch[1]);
      const newKey = '0x' + crypto.randomBytes(2).toString('hex').toUpperCase() + '...' + crypto.randomBytes(2).toString('hex').toUpperCase();
      db.prepare('UPDATE chat_threads SET encryption_key = ? WHERE id = ?').run(newKey, threadId);
      return sendJson(res, 200, { encryption_key: newKey });
    }

    // ── CALLS (ANRUFE / VOICE-HQ) ────────────────────────────────────────────
    if (pathname === '/api/calls/overview' && method === 'GET') {
      const logs = db.prepare('SELECT * FROM call_logs ORDER BY id DESC LIMIT 30').all();
      const favorites = db.prepare('SELECT * FROM call_favorites ORDER BY id ASC').all();
      return sendJson(res, 200, { logs, favorites });
    }

    if (pathname === '/api/calls/start' && method === 'POST') {
      const body = await readJsonBody(req);
      const contact = String(body.contact || '+49 800 707 EHOSER').trim();
      const direction = String(body.direction || 'Ausgehend');
      const ins = db.prepare('INSERT INTO call_logs (contact, direction, duration, quality, missed, badge) VALUES (?, ?, ?, ?, 0, ?)').run(
        contact, direction, 'Aktiv', 'Opus HD 96kHz', 'diamond'
      );
      const call = db.prepare('SELECT * FROM call_logs WHERE id = ?').get(ins.lastInsertRowid);
      logDevEvent('201 CREATED', 'POST', '/api/calls/start', `voice.call_started:${contact}`, Date.now() - startMs);
      return sendJson(res, 201, { call });
    }

    const endCallMatch = pathname.match(/^\/api\/calls\/(\d+)\/end$/);
    if (endCallMatch && method === 'POST') {
      const callId = Number(endCallMatch[1]);
      const body = await readJsonBody(req);
      const duration = String(body.duration || '00:15 Min');
      db.prepare('UPDATE call_logs SET duration = ? WHERE id = ?').run(duration, callId);
      logDevEvent('200 OK', 'POST', `/api/calls/${callId}/end`, 'call.completed', Date.now() - startMs);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/calls/favorites' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const handle = String(body.handle || '').trim();
      if (!name || !handle) return sendJson(res, 400, { error: 'Name und Nummer erforderlich' });
      const ins = db.prepare('INSERT INTO call_favorites (name, handle, icon, status) VALUES (?, ?, ?, ?)').run(name, handle, 'person', 'online');
      return sendJson(res, 201, { favorite: db.prepare('SELECT * FROM call_favorites WHERE id = ?').get(ins.lastInsertRowid) });
    }

    // ── VIDEO CONFERENCE ─────────────────────────────────────────────────────
    if (pathname === '/api/video/room' && method === 'GET') {
      const roomId = parsedUrl.searchParams.get('room') || '888-AUREUS';
      const messages = db.prepare('SELECT * FROM video_messages WHERE room_id = ? ORDER BY id ASC').all(roomId);
      const notes = db.prepare('SELECT * FROM video_notes WHERE room_id = ?').get(roomId);
      return sendJson(res, 200, {
        roomId,
        messages,
        notes: notes ? { summary: notes.summary, checklist: JSON.parse(notes.checklist_json) } : { summary: '', checklist: [] }
      });
    }

    if (pathname === '/api/video/chat' && method === 'POST') {
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const roomId = String(body.roomId || '888-AUREUS');
      const text = String(body.body || '').trim();
      if (!text) return sendJson(res, 400, { error: 'Nachricht leer' });
      const ins = db.prepare('INSERT INTO video_messages (room_id, sender, body, is_own, is_system) VALUES (?, ?, ?, 1, 0)').run(
        roomId, user.display_name, text
      );
      return sendJson(res, 201, { message: db.prepare('SELECT * FROM video_messages WHERE id = ?').get(ins.lastInsertRowid) });
    }

    if (pathname === '/api/video/notes' && method === 'PUT') {
      const body = await readJsonBody(req);
      const roomId = String(body.roomId || '888-AUREUS');
      const summary = String(body.summary || '');
      const checklist = Array.isArray(body.checklist) ? body.checklist : [];
      db.prepare(`
        INSERT INTO video_notes (room_id, summary, checklist_json, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(room_id) DO UPDATE SET summary = excluded.summary, checklist_json = excluded.checklist_json, updated_at = datetime('now')
      `).run(roomId, summary, JSON.stringify(checklist));
      return sendJson(res, 200, { success: true });
    }

    // ── DEVELOPER & AUREATE API PORTAL ───────────────────────────────────────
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
      const projects = db.prepare('SELECT * FROM dev_projects ORDER BY created_at DESC').all();
      const keys = db.prepare('SELECT * FROM api_keys ORDER BY created_at DESC').all();
      const webhook = db.prepare('SELECT * FROM dev_webhooks ORDER BY id DESC LIMIT 1').get();
      const events = db.prepare('SELECT * FROM dev_events ORDER BY id DESC LIMIT 20').all();
      const quotaUsed = db.prepare('SELECT COALESCE(SUM(requests_used), 0) AS s FROM api_keys WHERE revoked = 0').get().s;
      return sendJson(res, 200, {
        projects,
        keys,
        webhook: webhook ? { ...webhook, events: JSON.parse(webhook.events_json) } : null,
        events,
        quota: { used: quotaUsed, limit: 100000 }
      });
    }

    if (pathname === '/api/dev/projects' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Projektname erforderlich' });
      const env = body.env === 'Staging' ? 'Staging' : 'Production';
      const description = String(body.description || 'Neuer ehoser+ Microservice im Golden Cluster.').trim();
      const id = 'app_' + crypto.randomBytes(3).toString('hex');
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const url = `https://api.ehoser.plus/v1/${slug}_hook`;
      db.prepare('INSERT INTO dev_projects (id, name, env, version, description, endpoint_label, endpoint_url, metric_label, metric_value, uptime, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, name, env, 'v1.0.0', description, 'Webhook URL', url, 'Requests', '0 req/min', env === 'Production' ? 'Uptime: 100%' : 'Sandbox Mode', 'deployed_code'
      );
      const project = db.prepare('SELECT * FROM dev_projects WHERE id = ?').get(id);
      logDevEvent('201 CREATED', 'POST', '/api/dev/projects', `project.created:${name}`, Date.now() - startMs);
      return sendJson(res, 201, { project });
    }

    if (pathname === '/api/dev/keys' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || 'Aureate Key').trim();
      const scope = String(body.scope || 'all');
      const projectId = body.projectId || null;
      const secret = 'eh_live_' + crypto.randomBytes(12).toString('hex');
      const prefix = secret.slice(0, 12) + '••••••••••••' + secret.slice(-4);
      const id = 'key_' + crypto.randomBytes(4).toString('hex');
      db.prepare('INSERT INTO api_keys (id, project_id, name, key_value, key_prefix, scope, requests_used, requests_limit) VALUES (?, ?, ?, ?, ?, ?, 0, 100000)').run(
        id, projectId, name, secret, prefix, scope
      );
      logDevEvent('201 CREATED', 'POST', '/api/dev/keys', `apikey.created:${name}`, Date.now() - startMs);
      return sendJson(res, 201, { key: db.prepare('SELECT * FROM api_keys WHERE id = ?').get(id) });
    }

    const rotateApiKeyMatch = pathname.match(/^\/api\/dev\/keys\/([^/]+)\/rotate$/);
    if (rotateApiKeyMatch && method === 'POST') {
      const keyId = decodeURIComponent(rotateApiKeyMatch[1]);
      const secret = 'eh_live_' + crypto.randomBytes(12).toString('hex');
      const prefix = secret.slice(0, 12) + '••••••••••••' + secret.slice(-4);
      db.prepare('UPDATE api_keys SET key_value = ?, key_prefix = ? WHERE id = ?').run(secret, prefix, keyId);
      logDevEvent('200 OK', 'POST', `/api/dev/keys/${keyId}/rotate`, 'apikey.rotated', Date.now() - startMs);
      return sendJson(res, 200, { key: db.prepare('SELECT * FROM api_keys WHERE id = ?').get(keyId) });
    }

    if (pathname.startsWith('/api/dev/keys/') && method === 'DELETE') {
      const keyId = decodeURIComponent(pathname.split('/').pop());
      db.prepare('UPDATE api_keys SET revoked = 1 WHERE id = ?').run(keyId);
      logDevEvent('200 OK', 'DELETE', `/api/dev/keys/${keyId}`, 'apikey.revoked', Date.now() - startMs);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/dev/webhooks' && method === 'PUT') {
      const body = await readJsonBody(req);
      const url = String(body.url || '').trim();
      const events = Array.isArray(body.events) ? body.events : [];
      if (!url) return sendJson(res, 400, { error: 'URL erforderlich' });
      db.prepare('INSERT INTO dev_webhooks (url, events_json, active) VALUES (?, ?, 1)').run(url, JSON.stringify(events));
      logDevEvent('200 OK', 'PUT', '/api/dev/webhooks', 'webhook.configured', Date.now() - startMs);
      return sendJson(res, 200, { success: true, url, events });
    }

    if (pathname === '/api/dev/webhooks/test' && method === 'POST') {
      const ev = logDevEvent('202 ACCEPTED', 'POST', '/v1/webhook_dispatch', 'app.event_trigger (test)', 14);
      return sendJson(res, 200, { success: true, event: ev });
    }

    // ── PUBLIC AUREATE API v1 (for Test Console & External Calls) ────────────
    if (pathname.startsWith('/api/v1/')) {
      const authHeader = req.headers.authorization || '';
      const rawKey = req.headers['x-api-key'] || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
      if (rawKey) {
        db.prepare('UPDATE api_keys SET requests_used = requests_used + 1 WHERE key_value = ? AND revoked = 0').run(rawKey);
      } else {
        db.prepare("UPDATE api_keys SET requests_used = requests_used + 1 WHERE id = 'key_live_master'").run();
      }

      if (pathname === '/api/v1/messages' && method === 'POST') {
        const body = await readJsonBody(req);
        const recipient = String(body.recipient_id || 'aureus-council');
        const payload = String(body.payload || 'Test-Nachricht via Aureate API');
        const targetThread = db.prepare('SELECT id FROM chat_threads WHERE id = ?').get(recipient) ? recipient : 'aureus-council';
        const ins = db.prepare('INSERT INTO chat_messages (thread_id, sender, sender_role, is_own, body) VALUES (?, ?, ?, 1, ?)').run(
          targetThread, 'Aureate API v1', 'API GATEWAY', payload
        );
        const msg = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(ins.lastInsertRowid);
        broadcastSSE(chatClients, 'message', msg);
        const latency = Math.max(4, Date.now() - startMs + 9);
        logDevEvent('201 CREATED', 'POST', '/api/v1/messages', `api.message_dispatched:${targetThread}`, latency);
        return sendJson(res, 201, {
          status: 'success',
          message_id: `msg_${msg.id}_${crypto.randomBytes(3).toString('hex')}`,
          recipient: targetThread,
          delivered: true,
          timestamp: new Date().toISOString(),
          encryption_cipher: 'AES-256-GCM-GOLD'
        });
      }

      if (pathname === '/api/v1/messages' && method === 'GET') {
        const msgs = db.prepare('SELECT id, thread_id, sender, body, created_at FROM chat_messages ORDER BY id DESC LIMIT 10').all();
        logDevEvent('200 OK', 'GET', '/api/v1/messages', 'api.messages_fetched', 7);
        return sendJson(res, 200, { status: 'success', count: msgs.length, messages: msgs });
      }

      if (pathname === '/api/v1/calls/initiate' && method === 'POST') {
        const body = await readJsonBody(req);
        const target = String(body.target || 'Sovereign_Node');
        const sessionId = 'rtc_' + crypto.randomBytes(6).toString('hex');
        db.prepare('INSERT INTO call_logs (contact, direction, duration, quality, missed, badge) VALUES (?, ?, ?, ?, 0, ?)').run(
          target, 'API Initiate', '00:00 Min', 'Opus HD 96kHz', 'diamond'
        );
        logDevEvent('201 CREATED', 'POST', '/api/v1/calls/initiate', `api.call_initiated:${sessionId}`, 13);
        return sendJson(res, 201, { status: 'ready', session_id: sessionId, ice_servers: ['stun:stun.l.google.com:19302'], codec: 'OPUS-96KHZ' });
      }

      if (pathname === '/api/v1/calls/active' && method === 'GET') {
        logDevEvent('200 OK', 'GET', '/api/v1/calls/active', 'api.calls_listed', 6);
        return sendJson(res, 200, { active_rooms: [{ id: '888-AUREUS', participants: 4, quality: '4K 60FPS' }], latency_ms: 12 });
      }

      if (pathname === '/api/v1/auth/tokens' && method === 'POST') {
        const token = signToken({ scope: 'api_v1', issuedBy: 'aureate-sandbox' });
        logDevEvent('201 CREATED', 'POST', '/api/v1/auth/tokens', 'api.token_issued', 8);
        return sendJson(res, 201, { token_type: 'Bearer', expires_in: 604800, access_token: token });
      }

      if (pathname === '/api/v1/webhooks/logs' && method === 'GET') {
        const events = db.prepare('SELECT * FROM dev_events ORDER BY id DESC LIMIT 12').all();
        return sendJson(res, 200, { status: 'success', events });
      }
    }

    // ── CONTROL CENTER IMPORTANT APPS APIS ───────────────────────────────────
    if (pathname === '/api/ki' && method === 'POST') {
      const body = await readJsonBody(req);
      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (!messages.length) return sendJson(res, 400, { error: 'Nachricht erforderlich' });
      const result = await callUpstreamAI(messages, body.mode || 'ki');
      logDevEvent('200 OK', 'POST', '/api/ki', 'ai.completion', Date.now() - startMs);
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/apps/notes' && method === 'GET') {
      const user = getCurrentUser(req);
      const notes = db.prepare('SELECT * FROM app_notes WHERE user_id = ? ORDER BY pinned DESC, updated_at DESC').all(user.id);
      return sendJson(res, 200, { notes });
    }
    if (pathname === '/api/apps/notes' && method === 'POST') {
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const title = String(body.title || 'Neue Notiz').trim();
      const content = String(body.content || '').trim();
      const ins = db.prepare('INSERT INTO app_notes (user_id, title, content, pinned) VALUES (?, ?, ?, ?)').run(user.id, title, content, body.pinned ? 1 : 0);
      return sendJson(res, 201, { note: db.prepare('SELECT * FROM app_notes WHERE id = ?').get(ins.lastInsertRowid) });
    }
    if (pathname.startsWith('/api/apps/notes/') && method === 'PUT') {
      const id = Number(pathname.split('/').pop());
      const body = await readJsonBody(req);
      db.prepare("UPDATE app_notes SET title = ?, content = ?, pinned = ?, updated_at = datetime('now') WHERE id = ?").run(
        String(body.title || 'Notiz'), String(body.content || ''), body.pinned ? 1 : 0, id
      );
      return sendJson(res, 200, { note: db.prepare('SELECT * FROM app_notes WHERE id = ?').get(id) });
    }
    if (pathname.startsWith('/api/apps/notes/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.prepare('DELETE FROM app_notes WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/apps/todos' && method === 'GET') {
      const user = getCurrentUser(req);
      const todos = db.prepare('SELECT * FROM app_todos WHERE user_id = ? ORDER BY id DESC').all(user.id);
      return sendJson(res, 200, { todos });
    }
    if (pathname === '/api/apps/todos' && method === 'POST') {
      const user = getCurrentUser(req);
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      if (!title) return sendJson(res, 400, { error: 'Aufgabe leer' });
      const status = ['todo', 'in_progress', 'done'].includes(body.status) ? body.status : 'todo';
      const priority = ['low', 'normal', 'high'].includes(body.priority) ? body.priority : 'normal';
      const ins = db.prepare('INSERT INTO app_todos (user_id, title, status, priority) VALUES (?, ?, ?, ?)').run(user.id, title, status, priority);
      return sendJson(res, 201, { todo: db.prepare('SELECT * FROM app_todos WHERE id = ?').get(ins.lastInsertRowid) });
    }
    if (pathname.startsWith('/api/apps/todos/') && method === 'PUT') {
      const id = Number(pathname.split('/').pop());
      const body = await readJsonBody(req);
      const existing = db.prepare('SELECT * FROM app_todos WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Nicht gefunden' });
      db.prepare('UPDATE app_todos SET title = ?, status = ?, priority = ? WHERE id = ?').run(
        body.title ?? existing.title, body.status ?? existing.status, body.priority ?? existing.priority, id
      );
      return sendJson(res, 200, { todo: db.prepare('SELECT * FROM app_todos WHERE id = ?').get(id) });
    }
    if (pathname.startsWith('/api/apps/todos/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      db.prepare('DELETE FROM app_todos WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname === '/api/apps/sites' && method === 'GET') {
      const sites = db.prepare('SELECT * FROM app_sites ORDER BY created_at DESC').all();
      return sendJson(res, 200, { sites });
    }
    if (pathname === '/api/apps/sites' && method === 'POST') {
      const body = await readJsonBody(req);
      const title = String(body.title || 'Meine ehoser+ Seite').trim();
      const subtitle = String(body.subtitle || 'Erstellt im ehoser+ Control Center.').trim();
      const accent = String(body.accent || '#f59e0b');
      const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';
      const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
      const id = 'site_' + crypto.randomBytes(4).toString('hex');
      const html = String(body.html_content || `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${title}</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0804;color:#fff3cf;font-family:system-ui,sans-serif;text-align:center"><main style="padding:48px;border:1px solid ${accent};border-radius:24px;background:#17130a;max-width:600px"><h1 style="color:${accent}">${title}</h1><p>${subtitle}</p></main></body></html>`);
      db.prepare('INSERT INTO app_sites (id, slug, title, subtitle, accent, html_content) VALUES (?, ?, ?, ?, ?, ?)').run(
        id, slug, title, subtitle, accent, html
      );
      return sendJson(res, 201, { site: db.prepare('SELECT * FROM app_sites WHERE id = ?').get(id) });
    }
    if (pathname.startsWith('/api/apps/sites/') && method === 'DELETE') {
      const id = decodeURIComponent(pathname.split('/').pop());
      db.prepare('DELETE FROM app_sites WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true });
    }

    if (pathname.startsWith('/site/')) {
      const slug = decodeURIComponent(pathname.slice('/site/'.length)).replace(/\/+$/, '');
      const site = db.prepare('SELECT html_content FROM app_sites WHERE slug = ?').get(slug);
      if (site) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(site.html_content);
      }
    }

    // Live News Feed (real HackerNews / Tagesschau JSON proxy with clean fallback)
    if (pathname === '/api/news' && method === 'GET') {
      const cat = parsedUrl.searchParams.get('category') || 'tech';
      try {
        if (cat === 'de') {
          const resp = await fetch('https://www.tagesschau.de/api2u/news/', { signal: AbortSignal.timeout(4500) });
          if (resp.ok) {
            const json = await resp.json();
            const items = (json.news || []).slice(0, 8).map((n) => ({
              title: n.title,
              source: 'Tagesschau',
              url: n.detailsweb || 'https://www.tagesschau.de',
              date: n.date || new Date().toISOString(),
              summary: n.firstSentence || 'Aktuelle Meldung'
            }));
            return sendJson(res, 200, { items, live: true });
          }
        } else {
          const resp = await fetch('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8', { signal: AbortSignal.timeout(4500) });
          if (resp.ok) {
            const json = await resp.json();
            const items = (json.hits || []).map((h) => ({
              title: h.title,
              source: 'Tech Pulse',
              url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
              date: h.created_at,
              summary: `${h.points || 0} Punkte · ${h.num_comments || 0} Kommentare`
            }));
            return sendJson(res, 200, { items, live: true });
          }
        }
      } catch {
        // Offline / timeout fallback below
      }
      return sendJson(res, 200, {
        live: false,
        items: [
          { title: 'ehoser+ Golden Platform v2.0 gestartet', source: 'ehoser+ Wire', url: '/control-center/', date: new Date().toISOString(), summary: 'Control Center, Aureus Messenger, Voice-HQ & Aureate API vollständig aktiv.' },
          { title: 'Open-Source WebRTC & Edge Routing unter 15ms', source: 'Cluster Briefing', url: '/developer/', date: new Date().toISOString(), summary: 'Frankfurt & Zürich Nodes erreichen 99.99% Verfügbarkeit.' },
          { title: 'KI-Assistenten direkt im Browser-Workspace', source: 'Tech Digest', url: '/control-center/', date: new Date().toISOString(), summary: 'Lokale und Cloud-Modelle nahtlos über /api/ki angebunden.' }
        ]
      });
    }

    // Live Weather via Open-Meteo (free, no key needed)
    if (pathname === '/api/weather' && method === 'GET') {
      const city = String(parsedUrl.searchParams.get('city') || 'München').trim();
      try {
        const geoResp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de&format=json`, { signal: AbortSignal.timeout(4500) });
        const geo = await geoResp.json();
        const loc = geo?.results?.[0];
        if (!loc) return sendJson(res, 404, { error: `Ort "${city}" nicht gefunden.` });
        const wResp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`, { signal: AbortSignal.timeout(4500) });
        const weather = await wResp.json();
        return sendJson(res, 200, {
          location: `${loc.name}${loc.country ? ', ' + loc.country : ''}`,
          current: weather.current,
          daily: weather.daily
        });
      } catch {
        return sendJson(res, 200, {
          location: city,
          offlineFallback: true,
          current: { temperature_2m: 14.5, relative_humidity_2m: 62, apparent_temperature: 13.8, wind_speed_10m: 11.2, weather_code: 2 }
        });
      }
    }

    // ── STATIC FILE SERVING ──────────────────────────────────────────────────
    let relPath = decodeURIComponent(pathname);
    if (relPath === '/api' || relPath === '/api/') {
      res.writeHead(302, { Location: '/api-portal/' });
      return res.end();
    }
    const cleanRoutes = ['/login', '/register', '/forgot-password', '/chat', '/anrufe', '/video', '/api-portal', '/developer', '/control-center'];
    if (cleanRoutes.includes(relPath)) {
      res.writeHead(302, { Location: relPath + '/' });
      return res.end();
    }
    if (relPath.endsWith('/')) relPath += 'index.html';
    let filePath = path.join(PUBLIC_DIR, relPath);
    if (!filePath.startsWith(PUBLIC_DIR)) {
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
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) sendJson(res, 500, { error: err.message || 'Interner Serverfehler' });
  }
}

const server = http.createServer(requestHandler);

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`ehoser+ Golden Platform läuft auf http://${HOST}:${PORT}`);
  });
}

module.exports = requestHandler;
module.exports.server = server;
module.exports.db = db;
module.exports.requestHandler = requestHandler;
