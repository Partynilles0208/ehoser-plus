'use strict';

const DEFAULT_OWNER_CONFIG = {
  // 1. Lockdown, Whitelist & Device Vault
  lockdownEnabled: false,
  lockdownMode: 'drop', // 'drop' | 'empty_404' | 'maintenance'
  lockdownLockedByIp: '',
  lockdownLockedAt: '',
  lockdownAllowLockedIp: true,
  lockdownAllowOwnerDevices: true,
  lockdownAllowSessionToken: true,
  lockdownStrictBlockAdmins: true,
  whitelistIps: [],
  revokedDeviceIds: [],
  maintenanceTitle: 'Nicht erreichbar',
  maintenanceMessage: 'Diese Seite ist momentan nicht verfügbar.',

  // 2. Admin Governance & @nils Shield
  freezeOtherAdmins: false,
  nilsReverseIpBan: true,
  allowAdminPromoteAdmins: false,
  allowAdminEditUsers: true,
  allowAdminDeleteUsers: true,
  allowAdminBanIps: true,
  allowAdminMassEmail: true,
  allowAdminViewEvents: true,
  allowAdminClearCache: true,
  allowAdminBotProtection: true,

  // 3. Access, Gate & Registration Control
  gateEnabled: true,
  gateCustomCode: '',
  gateMaxAttempts: 5,
  registrationEnabled: true,
  loginEnabled: true,
  passwordResetEnabled: true,
  requireVerifiedEmailLogin: false,
  minRegistrationAge: 13,
  kindlyAgeCutoff: 18,
  reservedUsernames: ['nils'],
  sessionMaxDays: 30,
  allowMobileAppBypass: true,

  // 4. Platform Module Kill Switches
  moduleChatEnabled: true,
  moduleDirectMessagesEnabled: true,
  moduleGroupChatsEnabled: true,
  moduleAudioCallsEnabled: true,
  moduleVideoCallsEnabled: true,
  moduleLabsEnabled: true,
  moduleEhoserBotEnabled: true,
  moduleControlCenterEnabled: true,
  moduleGamesEnabled: true,
  moduleApiPortalEnabled: true,
  moduleDeveloperEnabled: true,
  moduleUploadsEnabled: true,

  // 5. AI Command Center
  aiGlobalEnabled: true,
  aiAllowedBotModels: ['EB1', 'EB2', 'EB3', 'EB4', 'EB5', 'EB6', 'EB7'],
  aiMaxTokens: 900,
  aiTemperature: 0.7,
  aiAllowLoveCommand: true,
  aiAllowAuraMessenger: true,
  aiAllowControlCenterKi: true,
  aiAllowMemory: true,
  aiProtectedEmailAlerts: true,
  aiWaitlistMode: 'instant',

  // 6. Security, Moderation & Economy
  readOnlyMode: false,
  globalWordFilterEnabled: false,
  globalBlockedWords: [],
  minPasswordLength: 6,
  externalApiV1Enabled: true,
  requireVerifiedForApiKeys: false,
  startingCoins: 15,
  gameCoinsPerMinute: 1,
  maxDailyCoins: 200,
  defaultTheme: 'golden',
  unlockAllThemesGlobal: false,
  unlockPrideGlobal: false,
  defaultKindlyUsk: 12,

  // 7. Communication & System
  globalBannerEnabled: false,
  globalBannerText: '',
  globalBannerStyle: 'gold',
  homeMotd: '',
  clientAssetVersion: '1'
};

function normalizeIpAddr(ip) {
  let clean = String(ip || '').trim();
  if (!clean) return '';
  if (clean.startsWith('::ffff:')) clean = clean.slice(7);
  if (clean === '::1') return '127.0.0.1';
  return clean;
}

function sanitizeIpList(val) {
  const arr = Array.isArray(val) ? val : String(val || '').split(/[\r\n,;]+/);
  const out = [];
  const seen = new Set();
  for (const item of arr) {
    const ip = normalizeIpAddr(item).slice(0, 64);
    if (!ip || ip.length < 3 || seen.has(ip)) continue;
    seen.add(ip);
    out.push(ip);
    if (out.length >= 250) break;
  }
  return out;
}

function sanitizeStringList(val, maxItems = 200) {
  const arr = Array.isArray(val) ? val : String(val || '').split(/[\r\n,;]+/);
  const out = [];
  const seen = new Set();
  for (const item of arr) {
    const s = String(item || '').trim().slice(0, 80);
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeOwnerConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const merged = { ...DEFAULT_OWNER_CONFIG };

  const boolKeys = [
    'lockdownEnabled', 'lockdownAllowLockedIp', 'lockdownAllowOwnerDevices', 'lockdownAllowSessionToken',
    'lockdownStrictBlockAdmins', 'freezeOtherAdmins', 'nilsReverseIpBan', 'allowAdminPromoteAdmins',
    'allowAdminEditUsers', 'allowAdminDeleteUsers', 'allowAdminBanIps', 'allowAdminMassEmail',
    'allowAdminViewEvents', 'allowAdminClearCache', 'allowAdminBotProtection', 'gateEnabled',
    'registrationEnabled', 'loginEnabled', 'passwordResetEnabled', 'requireVerifiedEmailLogin',
    'allowMobileAppBypass', 'moduleChatEnabled', 'moduleDirectMessagesEnabled', 'moduleGroupChatsEnabled',
    'moduleAudioCallsEnabled', 'moduleVideoCallsEnabled', 'moduleLabsEnabled', 'moduleEhoserBotEnabled',
    'moduleControlCenterEnabled', 'moduleGamesEnabled', 'moduleApiPortalEnabled', 'moduleDeveloperEnabled',
    'moduleUploadsEnabled', 'aiGlobalEnabled', 'aiAllowLoveCommand', 'aiAllowAuraMessenger',
    'aiAllowControlCenterKi', 'aiAllowMemory', 'aiProtectedEmailAlerts', 'readOnlyMode',
    'globalWordFilterEnabled', 'externalApiV1Enabled', 'requireVerifiedForApiKeys',
    'unlockAllThemesGlobal', 'unlockPrideGlobal', 'globalBannerEnabled'
  ];
  for (const k of boolKeys) {
    if (src[k] !== undefined) merged[k] = Boolean(src[k]);
  }

  merged.lockdownMode = ['drop', 'empty_404', 'maintenance'].includes(src.lockdownMode) ? src.lockdownMode : DEFAULT_OWNER_CONFIG.lockdownMode;
  merged.lockdownLockedByIp = normalizeIpAddr(src.lockdownLockedByIp ?? merged.lockdownLockedByIp);
  merged.lockdownLockedAt = String(src.lockdownLockedAt || '').slice(0, 60);
  merged.whitelistIps = sanitizeIpList(src.whitelistIps !== undefined ? src.whitelistIps : DEFAULT_OWNER_CONFIG.whitelistIps);
  merged.revokedDeviceIds = sanitizeStringList(src.revokedDeviceIds !== undefined ? src.revokedDeviceIds : [], 200);
  merged.maintenanceTitle = String(src.maintenanceTitle ?? DEFAULT_OWNER_CONFIG.maintenanceTitle).trim().slice(0, 80) || DEFAULT_OWNER_CONFIG.maintenanceTitle;
  merged.maintenanceMessage = String(src.maintenanceMessage ?? DEFAULT_OWNER_CONFIG.maintenanceMessage).trim().slice(0, 300) || DEFAULT_OWNER_CONFIG.maintenanceMessage;

  merged.gateCustomCode = String(src.gateCustomCode ?? '').trim().slice(0, 24);
  merged.gateMaxAttempts = Math.round(clampNum(src.gateMaxAttempts, 1, 50, 5));
  merged.minRegistrationAge = Math.round(clampNum(src.minRegistrationAge, 13, 21, 13));
  merged.kindlyAgeCutoff = Math.round(clampNum(src.kindlyAgeCutoff, 13, 21, 18));
  merged.reservedUsernames = sanitizeStringList(src.reservedUsernames !== undefined ? src.reservedUsernames : DEFAULT_OWNER_CONFIG.reservedUsernames, 200)
    .map((x) => x.replace(/^@+/, '').toLowerCase());
  if (!merged.reservedUsernames.includes('nils')) merged.reservedUsernames.unshift('nils');
  merged.sessionMaxDays = Math.round(clampNum(src.sessionMaxDays, 1, 90, 30));

  const validModels = ['EB1', 'EB2', 'EB3', 'EB4', 'EB5', 'EB6', 'EB7'];
  const rawModels = Array.isArray(src.aiAllowedBotModels) ? src.aiAllowedBotModels : validModels;
  const filteredModels = rawModels.map((m) => String(m || '').toUpperCase()).filter((m) => validModels.includes(m));
  merged.aiAllowedBotModels = filteredModels.length ? [...new Set(filteredModels)] : ['EB5'];
  merged.aiMaxTokens = Math.round(clampNum(src.aiMaxTokens, 120, 4000, 900));
  merged.aiTemperature = Number(clampNum(src.aiTemperature, 0, 1.5, 0.7).toFixed(2));
  merged.aiWaitlistMode = src.aiWaitlistMode === 'manual' ? 'manual' : 'instant';

  merged.globalBlockedWords = sanitizeStringList(src.globalBlockedWords !== undefined ? src.globalBlockedWords : [], 300)
    .map((w) => w.toLowerCase());
  merged.minPasswordLength = Math.round(clampNum(src.minPasswordLength, 6, 24, 6));
  merged.startingCoins = Math.round(clampNum(src.startingCoins, 0, 10000, 15));
  merged.gameCoinsPerMinute = Math.round(clampNum(src.gameCoinsPerMinute, 0, 50, 1));
  merged.maxDailyCoins = Math.round(clampNum(src.maxDailyCoins, 0, 100000, 200));
  merged.defaultTheme = String(src.defaultTheme || 'golden').trim().slice(0, 40) || 'golden';
  merged.defaultKindlyUsk = [0, 6, 12, 16, 18].includes(Number(src.defaultKindlyUsk)) ? Number(src.defaultKindlyUsk) : 12;

  merged.globalBannerText = String(src.globalBannerText ?? '').trim().slice(0, 240);
  merged.globalBannerStyle = ['gold', 'info', 'warn', 'danger'].includes(src.globalBannerStyle) ? src.globalBannerStyle : 'gold';
  merged.homeMotd = String(src.homeMotd ?? '').trim().slice(0, 240);
  merged.clientAssetVersion = String(src.clientAssetVersion || '1').trim().slice(0, 20) || '1';

  return merged;
}

module.exports = {
  DEFAULT_OWNER_CONFIG,
  normalizeIpAddr,
  sanitizeIpList,
  sanitizeStringList,
  normalizeOwnerConfig
};
