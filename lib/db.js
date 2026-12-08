'use strict';

const path = require('node:path');

const POSTGRES_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || '';
const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY || '';

function createPostgresAdapter(connStr) {
  const { Pool } = require('pg');
  const isLocal = connStr.includes('127.0.0.1') || connStr.includes('localhost');
  const pool = new Pool({
    connectionString: connStr,
    max: 5,
    ssl: isLocal ? false : { rejectUnauthorized: false }
  });

  const q = async (sql, params = []) => (await pool.query(sql, params)).rows;
  const one = async (sql, params = []) => (await pool.query(sql, params)).rows[0] || null;

  return {
    driver: 'postgres',
    users: {
      count: async () => Number((await one('SELECT COUNT(*) AS c FROM public.users')).c),
      findById: (id) => one('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, (parent_pin_hash <> \'\') AS has_parent_pin, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, last_ip, last_country, banned, ban_reason, created_at FROM public.users WHERE id = $1', [id]),
      findPublicProfile: (id) => one('SELECT id, username, display_name, role, tier, status_text, bio, avatar_url, birthday, city, tagline, account_type, created_at FROM public.users WHERE id = $1', [id]),
      findAuthByIdentifier: (identifier) => one('SELECT * FROM public.users WHERE lower(username) = lower($1) OR lower(email) = lower($1) LIMIT 1', [identifier]),
      findByUsernameOrEmail: async (username, email) => {
        const byUser = await one('SELECT id FROM public.users WHERE lower(username) = lower($1)', [username]);
        if (byUser) return { conflict: 'username' };
        if (email) {
          const byMail = await one('SELECT id FROM public.users WHERE lower(email) = lower($1)', [email]);
          if (byMail) return { conflict: 'email' };
        }
        return null;
      },
      create: (u) => one(
        'INSERT INTO public.users (username, display_name, email, password_hash, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, parent_max_usk) VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8,$9,$10,$11,$12,TRUE,TRUE,$13,$14,FALSE,FALSE,\'\',$15,$16,$17,$18,\'[]\',$19) RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, created_at',
        [u.username, u.display_name, u.email, u.password_hash, u.role || 'Mitglied', u.tier || 'ehoser+ Standard', u.status_text || 'Online', u.bio || '', u.avatar_url || '', u.birthday || '', u.city || '', u.tagline || '', Boolean(u.email_verified), u.gender || '', u.active_theme || 'golden', u.account_type || 'standard', u.unlocked_themes || '[]', Number(u.coins ?? 15), Number(u.parent_max_usk ?? 12)]
      ),
      updateProfile: (id, p) => one(
        'UPDATE public.users SET display_name=$1, email=$2, status_text=$3, bio=$4, avatar_url=$5, birthday=$6, city=$7, tagline=$8, email_alerts_security=$9, email_alerts_messages=$10, email_verified=$11, gender=$12, active_theme=$13 WHERE id=$14 RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, created_at',
        [p.display_name, p.email, p.status_text, p.bio, p.avatar_url, p.birthday, p.city, p.tagline, Boolean(p.email_alerts_security), Boolean(p.email_alerts_messages), Boolean(p.email_verified), p.gender ?? '', p.active_theme || 'golden', id]
      ),
      adminUpdate: (id, p) => one(
        'UPDATE public.users SET display_name=$1, email=$2, email_verified=$3, birthday=$4, role=$5, tier=$6, active_theme=$7, account_type=$8, lgbtqia_perks=$9, unlocked_themes=$10, gender=$11, coins=$12, labs_bots_waitlist=$13, parent_max_usk=$14, parent_block_shooters=$15, parent_pin_hash=$16 WHERE id=$17 RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, created_at',
        [p.display_name, p.email ?? '', Boolean(p.email_verified), p.birthday, p.role, p.tier, p.active_theme, p.account_type, Boolean(p.lgbtqia_perks), p.unlocked_themes || '[]', p.gender ?? '', Number(p.coins ?? 0), Boolean(p.labs_bots_waitlist), Number(p.parent_max_usk ?? 12), Boolean(p.parent_block_shooters), p.parent_pin_hash ?? '', id]
      ),
      getParentalPinHash: async (id) => (await one('SELECT parent_pin_hash FROM public.users WHERE id=$1', [id]))?.parent_pin_hash || '',
      updateParentalControls: (id, p) => one(
        'UPDATE public.users SET parent_pin_hash=$1, parent_max_usk=$2, parent_daily_limit_min=$3, parent_block_shooters=$4, parent_chat_strict=$5, parent_email=$6 WHERE id=$7 RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, (parent_pin_hash <> \'\') AS has_parent_pin, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, created_at',
        [p.parent_pin_hash ?? '', Number(p.parent_max_usk ?? 12), Number(p.parent_daily_limit_min ?? 120), Boolean(p.parent_block_shooters), Boolean(p.parent_chat_strict), p.parent_email || '', id]
      ),
      updateCoinsAndGames: (id, coins, ownedGamesJson) => one(
        'UPDATE public.users SET coins=$1, owned_games=$2 WHERE id=$3 RETURNING id, coins, owned_games',
        [Number(coins), ownedGamesJson, id]
      ),
      awardCoin: (id, delta = 1) => one(
        'UPDATE public.users SET coins = COALESCE(coins, 0) + $1 WHERE id=$2 RETURNING coins',
        [Number(delta), id]
      ),
      deleteById: (id) => q('DELETE FROM public.users WHERE id=$1', [id]),
      joinLabsBotsWaitlist: (id, gender, attractionNote) => one(
        'UPDATE public.users SET labs_bots_waitlist=TRUE, lgbtqia_perks=TRUE, active_theme=\'lgbtqia\', attraction_note=$1, gender=COALESCE(NULLIF($2, \'\'), gender) WHERE id=$3 RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, created_at',
        [attractionNote || '', gender || '', id]
      ),
      getEmailVerification: (id) => one('SELECT id, email, email_verified, email_verification_code, email_verification_expires FROM public.users WHERE id = $1', [id]),
      setEmailVerification: (id, codeHash, expiresAt) => q('UPDATE public.users SET email_verification_code=$1, email_verification_expires=$2, email_verified=FALSE WHERE id=$3', [codeHash, Number(expiresAt), id]),
      markEmailVerified: (id) => one('UPDATE public.users SET email_verified=TRUE, email_verification_code=\'\', email_verification_expires=0 WHERE id=$1 RETURNING id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, created_at', [id]),
      update2FA: (id, enabled) => q('UPDATE public.users SET two_fa_enabled=$1 WHERE id=$2', [Boolean(enabled), id]),
      updatePassword: (id, hash) => q('UPDATE public.users SET password_hash=$1 WHERE id=$2', [hash, id]),
      updateTier: (id, tier, role) => q('UPDATE public.users SET tier=$1, role=$2 WHERE id=$3', [tier, role, id]),
      updateLastIp: (id, ip, country = '') => q('UPDATE public.users SET last_ip=$1, last_country=$2 WHERE id=$3', [String(ip || ''), String(country || ''), id]),
      setBan: (id, banned, reason = '') => one('UPDATE public.users SET banned=$1, ban_reason=$2 WHERE id=$3 RETURNING id, username, display_name, banned, ban_reason, last_ip', [Boolean(banned), String(reason || ''), id]),
      bulkVerifyUnverified: async () => (await q("UPDATE public.users SET email_verified=TRUE, email_verification_code='', email_verification_expires=0 WHERE email_verified=FALSE RETURNING id")).length,
      listSafe: () => q('SELECT id, username, display_name, email, email_verified, role, tier, status_text, two_fa_enabled, avatar_url, birthday, city, tagline, gender, active_theme, account_type, lgbtqia_perks, unlocked_themes, coins, owned_games, labs_bots_waitlist, parent_max_usk, parent_block_shooters, parent_daily_limit_min, parent_email, attraction_note, last_ip, last_country, banned, ban_reason, created_at FROM public.users ORDER BY id ASC'),
      listDirectory: (excludeId) => q('SELECT id, username, display_name, status_text, tier, role, avatar_url, birthday, city, tagline, created_at FROM public.users WHERE id <> $1 ORDER BY id DESC LIMIT 100', [excludeId]),
      search: (term, excludeId) => q(
        'SELECT id, username, display_name, status_text, tier, avatar_url, birthday, city, tagline FROM public.users WHERE id <> $1 AND (lower(username) LIKE lower($2) OR lower(display_name) LIKE lower($2)) ORDER BY username ASC LIMIT 20',
        [excludeId, `%${term}%`]
      )
    },
    sessions: {
      listByUser: (userId) => q('SELECT * FROM public.sessions WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      listAll: (limit = 100) => q('SELECT s.*, u.username, u.display_name FROM public.sessions s LEFT JOIN public.users u ON u.id = s.user_id ORDER BY s.created_at DESC LIMIT $1', [Number(limit || 100)]),
      countAll: async () => Number((await one('SELECT COUNT(*)::int AS cnt FROM public.sessions'))?.cnt || 0),
      create: (s) => q('INSERT INTO public.sessions (id, user_id, device, location, ip, last_active) VALUES ($1,$2,$3,$4,$5,$6)', [s.id, s.user_id, s.device, s.location, s.ip, s.last_active]),
      deleteById: (id, userId) => q('DELETE FROM public.sessions WHERE id=$1 AND user_id=$2', [id, userId]),
      deleteByIdAdmin: (id) => q('DELETE FROM public.sessions WHERE id=$1', [String(id)]),
      deleteAllExcept: (userId, keepId) => q('DELETE FROM public.sessions WHERE user_id=$1 AND id <> $2', [userId, keepId || '']),
      deleteAllExceptUser: async (keepUserId) => (await q('DELETE FROM public.sessions WHERE user_id <> $1 RETURNING id', [Number(keepUserId || 0)])).length,
      deleteAllForUser: (userId) => q('DELETE FROM public.sessions WHERE user_id=$1', [userId])
    },
    backupCodes: {
      listByUser: (userId) => q('SELECT * FROM public.backup_codes WHERE user_id=$1 ORDER BY id ASC', [userId]),
      replaceForUser: async (userId, codes) => {
        await q('DELETE FROM public.backup_codes WHERE user_id=$1', [userId]);
        for (const c of codes) await q('INSERT INTO public.backup_codes (user_id, code, used) VALUES ($1,$2,FALSE)', [userId, c]);
      }
    },
    passwordResets: {
      invalidateOpen: (userId) => q('UPDATE public.password_resets SET used=TRUE WHERE user_id=$1 AND used=FALSE', [userId]),
      create: (r) => q('INSERT INTO public.password_resets (user_id, code, method, expires_at) VALUES ($1,$2,$3,$4)', [r.user_id, r.code, r.method, r.expires_at]),
      findValid: (userId, code, requireVerified) => one(
        `SELECT * FROM public.password_resets WHERE user_id=$1 AND code=$2 AND used=FALSE ${requireVerified ? 'AND verified=TRUE' : ''} ORDER BY id DESC LIMIT 1`,
        [userId, code]
      ),
      markVerified: (id) => q('UPDATE public.password_resets SET verified=TRUE WHERE id=$1', [id]),
      markUsed: (id) => q('UPDATE public.password_resets SET used=TRUE WHERE id=$1', [id])
    },
    chat: {
      listThreadsForUser: async (userId) => {
        const rows = await q(`
          SELECT t.*,
            (SELECT m.id FROM public.chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_message_id,
            (SELECT body FROM public.chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_message,
            (SELECT sender FROM public.chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_sender,
            (SELECT created_at FROM public.chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_at,
            (SELECT u.id FROM public.chat_thread_members cm JOIN public.users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> $1 LIMIT 1) AS peer_id,
            (SELECT u.display_name FROM public.chat_thread_members cm JOIN public.users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> $1 LIMIT 1) AS peer_display_name,
            (SELECT u.username FROM public.chat_thread_members cm JOIN public.users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> $1 LIMIT 1) AS peer_username,
            (SELECT u.avatar_url FROM public.chat_thread_members cm JOIN public.users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> $1 LIMIT 1) AS peer_avatar_url,
            (SELECT u.status_text FROM public.chat_thread_members cm JOIN public.users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> $1 LIMIT 1) AS peer_status_text
          FROM public.chat_threads t
          WHERE t.owner_user_id = $1 OR EXISTS (SELECT 1 FROM public.chat_thread_members cm WHERE cm.thread_id = t.id AND cm.user_id = $1)
          ORDER BY t.updated_at DESC
        `, [userId]);
        return rows;
      },
      findDirectThreadBetween: (userIdA, userIdB) => one(`
        SELECT t.* FROM public.chat_threads t
        WHERE t.category = 'direct' AND t.is_bot = FALSE
          AND EXISTS (SELECT 1 FROM public.chat_thread_members a WHERE a.thread_id = t.id AND a.user_id = $1)
          AND EXISTS (SELECT 1 FROM public.chat_thread_members b WHERE b.thread_id = t.id AND b.user_id = $2)
          AND (SELECT COUNT(*) FROM public.chat_thread_members c WHERE c.thread_id = t.id) = 2
        LIMIT 1
      `, [userIdA, userIdB]),
      getThreadForUser: (threadId, userId) => one(`
        SELECT t.* FROM public.chat_threads t
        WHERE t.id = $1 AND (t.owner_user_id = $2 OR EXISTS (SELECT 1 FROM public.chat_thread_members cm WHERE cm.thread_id = t.id AND cm.user_id = $2))
      `, [threadId, userId]),
      createThread: async (t) => {
        const row = await one(
          'INSERT INTO public.chat_threads (id, owner_user_id, name, category, badge, subtitle, is_bot, encryption_key) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
          [t.id, t.owner_user_id, t.name, t.category, t.badge, t.subtitle, Boolean(t.is_bot), t.encryption_key]
        );
        const members = Array.from(new Set([t.owner_user_id, ...(t.memberIds || [])].filter(Boolean)));
        for (const uid of members) {
          await q('INSERT INTO public.chat_thread_members (thread_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [t.id, uid]);
        }
        return row;
      },
      updateThreadKey: (threadId, key) => q('UPDATE public.chat_threads SET encryption_key=$1 WHERE id=$2', [key, threadId]),
      getThreadMemberIds: async (threadId) => (await q('SELECT user_id FROM public.chat_thread_members WHERE thread_id=$1', [threadId])).map((r) => Number(r.user_id)),
      listMessages: (threadId, afterId = 0) => q('SELECT * FROM public.chat_messages WHERE thread_id=$1 AND id > $2 ORDER BY id ASC', [threadId, Number(afterId || 0)]),
      listRecentAll: (limit = 60) => q(`
        SELECT m.*, t.name AS thread_title, t.badge AS thread_tag
        FROM public.chat_messages m
        LEFT JOIN public.chat_threads t ON t.id = m.thread_id
        ORDER BY m.id DESC LIMIT $1
      `, [Number(limit || 60)]),
      deleteMessageById: (id) => q('DELETE FROM public.chat_messages WHERE id=$1', [Number(id)]),
      deleteMessagesByUser: (userId) => q('DELETE FROM public.chat_messages WHERE sender_user_id=$1', [Number(userId)]),
      addMessage: async (m) => {
        const row = await one(
          'INSERT INTO public.chat_messages (thread_id, sender_user_id, sender, sender_role, body, code_snippet, code_filename, voice_duration) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
          [m.thread_id, m.sender_user_id || null, m.sender, m.sender_role || '', m.body, m.code_snippet || '', m.code_filename || '', m.voice_duration || '']
        );
        await q('UPDATE public.chat_threads SET updated_at=NOW() WHERE id=$1', [m.thread_id]);
        return row;
      }
    },
    rtc: {
      sendSignal: (s) => one(
        'INSERT INTO public.rtc_signals (call_id, room_id, from_user_id, to_user_id, mode, signal_type, payload_json, consumed, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,FALSE,$8) RETURNING *',
        [s.call_id, s.room_id || '', s.from_user_id, s.to_user_id, s.mode || 'audio', s.signal_type, s.payload_json || '{}', s.created_at || Date.now()]
      ),
      listIncomingInvites: (userId, sinceMs) => q(`
        SELECT r.*, u.username AS from_username, u.display_name AS from_display_name, u.avatar_url AS from_avatar_url
        FROM public.rtc_signals r
        JOIN public.users u ON u.id = r.from_user_id
        WHERE r.to_user_id = $1 AND r.signal_type = 'invite' AND r.consumed = FALSE AND r.created_at >= $2
        ORDER BY r.id DESC LIMIT 5
      `, [userId, sinceMs]),
      listSignalsForCall: (callId, toUserId, afterId = 0) => q(
        'SELECT * FROM public.rtc_signals WHERE call_id = $1 AND to_user_id = $2 AND id > $3 ORDER BY id ASC',
        [callId, toUserId, Number(afterId || 0)]
      ),
      markInviteHandled: (callId, toUserId = null) => toUserId
        ? q("UPDATE public.rtc_signals SET consumed = TRUE WHERE call_id = $1 AND to_user_id = $2 AND signal_type = 'invite'", [callId, Number(toUserId)])
        : q("UPDATE public.rtc_signals SET consumed = TRUE WHERE call_id = $1 AND signal_type = 'invite'", [callId])
    },
    calls: {
      listLogs: (userId) => q('SELECT * FROM public.call_logs WHERE user_id=$1 ORDER BY id DESC LIMIT 30', [userId]),
      startCall: (c) => one(
        'INSERT INTO public.call_logs (user_id, contact, direction, duration, quality, missed, badge) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
        [c.user_id, c.contact, c.direction, c.duration, c.quality, Boolean(c.missed), c.badge]
      ),
      endCall: (id, userId, duration) => q('UPDATE public.call_logs SET duration=$1 WHERE id=$2 AND user_id=$3', [duration, id, userId]),
      listFavorites: (userId) => q('SELECT * FROM public.call_favorites WHERE user_id=$1 ORDER BY id ASC', [userId]),
      addFavorite: (f) => one('INSERT INTO public.call_favorites (user_id, name, handle, icon, status) VALUES ($1,$2,$3,$4,$5) RETURNING *', [f.user_id, f.name, f.handle, f.icon, f.status])
    },
    video: {
      listMessages: (roomId, userId) => q('SELECT * FROM public.video_messages WHERE room_id=$1 AND (user_id=$2 OR user_id IS NULL) ORDER BY id ASC', [roomId, userId]),
      addMessage: (m) => one('INSERT INTO public.video_messages (room_id, user_id, sender, body, is_system) VALUES ($1,$2,$3,$4,$5) RETURNING *', [m.room_id, m.user_id, m.sender, m.body, Boolean(m.is_system)]),
      getNotes: (roomId, userId) => one('SELECT * FROM public.video_notes WHERE room_id=$1 AND user_id=$2', [roomId, userId]),
      upsertNotes: (roomId, userId, summary, checklistJson) => q(
        'INSERT INTO public.video_notes (room_id, user_id, summary, checklist_json, updated_at) VALUES ($1,$2,$3,$4,NOW()) ON CONFLICT (room_id, user_id) DO UPDATE SET summary=EXCLUDED.summary, checklist_json=EXCLUDED.checklist_json, updated_at=NOW()',
        [roomId, userId, summary, checklistJson]
      )
    },
    dev: {
      listProjects: (userId) => q('SELECT * FROM public.dev_projects WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      createProject: (p) => one(
        'INSERT INTO public.dev_projects (id, user_id, name, env, version, description, endpoint_label, endpoint_url, metric_label, metric_value, uptime, icon) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *',
        [p.id, p.user_id, p.name, p.env, p.version, p.description, p.endpoint_label, p.endpoint_url, p.metric_label, p.metric_value, p.uptime, p.icon]
      ),
      listKeys: (userId) => q('SELECT * FROM public.api_keys WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      findActiveKey: (rawKey) => one('SELECT * FROM public.api_keys WHERE key_value=$1 AND revoked=FALSE', [rawKey]),
      createKey: (k) => one(
        'INSERT INTO public.api_keys (id, user_id, project_id, name, key_value, key_prefix, scope, requests_used, requests_limit) VALUES ($1,$2,$3,$4,$5,$6,$7,0,100000) RETURNING *',
        [k.id, k.user_id, k.project_id || null, k.name, k.key_value, k.key_prefix, k.scope]
      ),
      rotateKey: (id, userId, keyValue, keyPrefix) => one('UPDATE public.api_keys SET key_value=$1, key_prefix=$2 WHERE id=$3 AND user_id=$4 RETURNING *', [keyValue, keyPrefix, id, userId]),
      revokeKey: (id, userId) => q('UPDATE public.api_keys SET revoked=TRUE WHERE id=$1 AND user_id=$2', [id, userId]),
      incrementKeyUsage: (id) => q('UPDATE public.api_keys SET requests_used = requests_used + 1 WHERE id=$1', [id]),
      getLatestWebhook: (userId) => one('SELECT * FROM public.dev_webhooks WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [userId]),
      saveWebhook: (userId, url, eventsJson) => q('INSERT INTO public.dev_webhooks (user_id, url, events_json, active) VALUES ($1,$2,$3,TRUE)', [userId, url, eventsJson]),
      listEvents: (userId, limit = 20) => q('SELECT * FROM public.dev_events WHERE user_id=$1 ORDER BY id DESC LIMIT $2', [userId, limit]),
      listRecentAll: (limit = 80) => q('SELECT * FROM public.dev_events ORDER BY id DESC LIMIT $1', [Number(limit || 80)]),
      clearEvents: () => q('DELETE FROM public.dev_events'),
      addEvent: (e) => one('INSERT INTO public.dev_events (user_id, status_code, method, path, event_name, latency_ms) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *', [e.user_id, e.status_code, e.method, e.path, e.event_name, e.latency_ms])
    },
    apps: {
      listNotes: (userId) => q('SELECT * FROM public.app_notes WHERE user_id=$1 ORDER BY pinned DESC, updated_at DESC', [userId]),
      createNote: (n) => one('INSERT INTO public.app_notes (user_id, title, content, pinned) VALUES ($1,$2,$3,$4) RETURNING *', [n.user_id, n.title, n.content, Boolean(n.pinned)]),
      updateNote: (id, userId, n) => one('UPDATE public.app_notes SET title=$1, content=$2, pinned=$3, updated_at=NOW() WHERE id=$4 AND user_id=$5 RETURNING *', [n.title, n.content, Boolean(n.pinned), id, userId]),
      deleteNote: (id, userId) => q('DELETE FROM public.app_notes WHERE id=$1 AND user_id=$2', [id, userId]),
      listTodos: (userId) => q('SELECT * FROM public.app_todos WHERE user_id=$1 ORDER BY id DESC', [userId]),
      createTodo: (t) => one('INSERT INTO public.app_todos (user_id, title, status, priority) VALUES ($1,$2,$3,$4) RETURNING *', [t.user_id, t.title, t.status, t.priority]),
      updateTodo: (id, userId, t) => one('UPDATE public.app_todos SET title=COALESCE($1,title), status=COALESCE($2,status), priority=COALESCE($3,priority) WHERE id=$4 AND user_id=$5 RETURNING *', [t.title ?? null, t.status ?? null, t.priority ?? null, id, userId]),
      deleteTodo: (id, userId) => q('DELETE FROM public.app_todos WHERE id=$1 AND user_id=$2', [id, userId]),
      listSites: (userId) => q('SELECT * FROM public.app_sites WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      findSiteBySlug: (slug) => one('SELECT * FROM public.app_sites WHERE slug=$1', [slug]),
      createSite: (s) => one('INSERT INTO public.app_sites (id, user_id, slug, title, subtitle, accent, html_content) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *', [s.id, s.user_id, s.slug, s.title, s.subtitle, s.accent, s.html_content]),
      deleteSite: (id, userId) => q('DELETE FROM public.app_sites WHERE id=$1 AND user_id=$2', [id, userId])
    },
    stats: {
      getSystemCounts: async (userId) => {
        const usersCount = Number((await one('SELECT COUNT(*) AS c FROM public.users')).c);
        if (!userId) return { usersCount, messagesCount: 0, projectsCount: 0, apiRequestsTotal: 0 };
        const projectsCount = Number((await one('SELECT COUNT(*) AS c FROM public.dev_projects WHERE user_id=$1', [userId])).c);
        const apiRequestsTotal = Number((await one('SELECT COALESCE(SUM(requests_used),0) AS s FROM public.api_keys WHERE user_id=$1', [userId])).s);
        const messagesCount = Number((await one('SELECT COUNT(*) AS c FROM public.chat_messages m JOIN public.chat_threads t ON t.id=m.thread_id WHERE t.owner_user_id=$1 OR EXISTS (SELECT 1 FROM public.chat_thread_members cm WHERE cm.thread_id=t.id AND cm.user_id=$1)', [userId])).c);
        return { usersCount, messagesCount, projectsCount, apiRequestsTotal };
      }
    },
    bans: {
      listIps: () => q('SELECT ip, reason, banned_by, created_at FROM public.banned_ips ORDER BY created_at DESC'),
      isIpBanned: async (ip) => Boolean(ip && await one('SELECT ip FROM public.banned_ips WHERE ip=$1', [String(ip)])),
      banIp: (ip, reason = '', bannedBy = '') => one('INSERT INTO public.banned_ips (ip, reason, banned_by) VALUES ($1,$2,$3) ON CONFLICT (ip) DO UPDATE SET reason=EXCLUDED.reason, banned_by=EXCLUDED.banned_by RETURNING *', [String(ip), String(reason || ''), String(bannedBy || '')]),
      unbanIp: (ip) => q('DELETE FROM public.banned_ips WHERE ip=$1', [String(ip)]),
      clearAllIps: () => q('DELETE FROM public.banned_ips')
    },
    settings: {
      get: async (k) => {
        const row = await one('SELECT value FROM public.ai_settings WHERE key=$1', [String(k)]);
        return row ? row.value : '';
      },
      set: (k, v) => one('INSERT INTO public.ai_settings (key, value, updated_at) VALUES ($1,$2,NOW()) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW() RETURNING *', [String(k), String(v ?? '')])
    }
  };
}

function createSupabaseRestAdapter(url, key) {
  const rest = async (table, query = '', { method = 'GET', body = null, prefer = '' } = {}) => {
    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    };
    if (prefer) headers.Prefer = prefer;
    const res = await fetch(`${url}/rest/v1/${table}${query}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const txt = await res.text();
    const data = txt ? JSON.parse(txt) : null;
    if (!res.ok) throw new Error(data?.message || data?.hint || `Supabase HTTP ${res.status}`);
    return data;
  };
  const countRows = async (table, filter = '') => {
    const res = await fetch(`${url}/rest/v1/${table}?select=id${filter ? '&' + filter : ''}`, {
      method: 'HEAD',
      headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' }
    });
    const range = res.headers.get('content-range') || '0/0';
    return Number(range.split('/')[1] || 0);
  };

  return {
    driver: 'supabase-rest',
    users: {
      count: () => countRows('users'),
      findById: async (id) => {
        const u = (await rest('users', `?id=eq.${encodeURIComponent(id)}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,coins,owned_games,parent_pin_hash,parent_max_usk,parent_daily_limit_min,parent_block_shooters,parent_chat_strict,parent_email,last_ip,last_country,banned,ban_reason,created_at`))[0] || null;
        if (!u) return null;
        const { parent_pin_hash, ...safe } = u;
        return { ...safe, has_parent_pin: Boolean(parent_pin_hash) };
      },
      findPublicProfile: async (id) => (await rest('users', `?id=eq.${encodeURIComponent(id)}&select=id,username,display_name,role,tier,status_text,bio,avatar_url,birthday,city,tagline,account_type,created_at`))[0] || null,
      findAuthByIdentifier: async (identifier) => {
        const enc = encodeURIComponent(identifier);
        const rows = await rest('users', `?or=(username.ilike.${enc},email.ilike.${enc})&limit=1`);
        return rows[0] || null;
      },
      findByUsernameOrEmail: async (username, email) => {
        const u = await rest('users', `?username=ilike.${encodeURIComponent(username)}&select=id&limit=1`);
        if (u.length) return { conflict: 'username' };
        if (email) {
          const e = await rest('users', `?email=ilike.${encodeURIComponent(email)}&select=id&limit=1`);
          if (e.length) return { conflict: 'email' };
        }
        return null;
      },
      create: async (u) => (await rest('users', '?select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,coins,owned_games,parent_max_usk,parent_daily_limit_min,parent_block_shooters,parent_chat_strict,parent_email,created_at', { method: 'POST', body: u, prefer: 'return=representation' }))[0],
      updateProfile: async (id, p) => (await rest('users', `?id=eq.${id}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,coins,owned_games,parent_max_usk,parent_daily_limit_min,parent_block_shooters,parent_chat_strict,parent_email,created_at`, { method: 'PATCH', body: p, prefer: 'return=representation' }))[0],
      adminUpdate: async (id, p) => (await rest('users', `?id=eq.${id}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,coins,owned_games,parent_max_usk,parent_daily_limit_min,parent_block_shooters,parent_chat_strict,parent_email,created_at`, { method: 'PATCH', body: p, prefer: 'return=representation' }))[0],
      getParentalPinHash: async (id) => (await rest('users', `?id=eq.${encodeURIComponent(id)}&select=parent_pin_hash`))[0]?.parent_pin_hash || '',
      updateParentalControls: async (id, p) => {
        const u = (await rest('users', `?id=eq.${id}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,coins,owned_games,parent_pin_hash,parent_max_usk,parent_daily_limit_min,parent_block_shooters,parent_chat_strict,parent_email,created_at`, { method: 'PATCH', body: p, prefer: 'return=representation' }))[0];
        if (!u) return null;
        const { parent_pin_hash, ...safe } = u;
        return { ...safe, has_parent_pin: Boolean(parent_pin_hash) };
      },
      updateCoinsAndGames: async (id, coins, owned_games) => (await rest('users', `?id=eq.${id}&select=id,coins,owned_games`, { method: 'PATCH', body: { coins: Number(coins), owned_games }, prefer: 'return=representation' }))[0],
      awardCoin: async (id, delta = 1) => {
        const cur = (await rest('users', `?id=eq.${id}&select=coins`))[0];
        const nextCoins = Number(cur?.coins ?? 0) + Number(delta);
        return (await rest('users', `?id=eq.${id}&select=coins`, { method: 'PATCH', body: { coins: nextCoins }, prefer: 'return=representation' }))[0];
      },
      deleteById: (id) => rest('users', `?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }),
      joinLabsBotsWaitlist: async (id, gender, attractionNote) => {
        const body = { labs_bots_waitlist: true, lgbtqia_perks: true, active_theme: 'lgbtqia', attraction_note: attractionNote || '' };
        if (gender) body.gender = gender;
        return (await rest('users', `?id=eq.${id}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,created_at`, { method: 'PATCH', body, prefer: 'return=representation' }))[0];
      },
      getEmailVerification: async (id) => (await rest('users', `?id=eq.${encodeURIComponent(id)}&select=id,email,email_verified,email_verification_code,email_verification_expires`))[0] || null,
      setEmailVerification: (id, codeHash, expiresAt) => rest('users', `?id=eq.${id}`, { method: 'PATCH', body: { email_verification_code: codeHash, email_verification_expires: Number(expiresAt), email_verified: false } }),
      markEmailVerified: async (id) => (await rest('users', `?id=eq.${id}&select=id,username,display_name,email,role,tier,status_text,two_fa_enabled,bio,avatar_url,birthday,city,tagline,email_alerts_security,email_alerts_messages,email_verified,gender,labs_bots_waitlist,lgbtqia_perks,attraction_note,active_theme,account_type,unlocked_themes,created_at`, { method: 'PATCH', body: { email_verified: true, email_verification_code: '', email_verification_expires: 0 }, prefer: 'return=representation' }))[0],
      update2FA: (id, enabled) => rest('users', `?id=eq.${id}`, { method: 'PATCH', body: { two_fa_enabled: Boolean(enabled) } }),
      updatePassword: (id, password_hash) => rest('users', `?id=eq.${id}`, { method: 'PATCH', body: { password_hash } }),
      updateTier: (id, tier, role) => rest('users', `?id=eq.${id}`, { method: 'PATCH', body: { tier, role } }),
      updateLastIp: (id, ip, country = '') => rest('users', `?id=eq.${id}`, { method: 'PATCH', body: { last_ip: String(ip || ''), last_country: String(country || '') } }),
      setBan: async (id, banned, reason = '') => (await rest('users', `?id=eq.${id}&select=id,username,display_name,banned,ban_reason,last_ip`, { method: 'PATCH', body: { banned: Boolean(banned), ban_reason: String(reason || '') }, prefer: 'return=representation' }))[0],
      bulkVerifyUnverified: async () => {
        const res = await rest('users', '?email_verified=eq.false', { method: 'PATCH', body: { email_verified: true, email_verification_code: '', email_verification_expires: 0 }, prefer: 'return=representation' });
        return Array.isArray(res) ? res.length : 0;
      },
      listSafe: () => rest('users', '?select=id,username,display_name,email,email_verified,role,tier,status_text,two_fa_enabled,avatar_url,birthday,city,tagline,gender,active_theme,account_type,lgbtqia_perks,unlocked_themes,coins,owned_games,labs_bots_waitlist,parent_max_usk,parent_block_shooters,parent_daily_limit_min,parent_email,attraction_note,last_ip,last_country,banned,ban_reason,created_at&order=id.asc'),
      listDirectory: (excludeId) => rest('users', `?id=neq.${excludeId}&select=id,username,display_name,status_text,tier,role,avatar_url,birthday,city,tagline,created_at&order=id.desc&limit=100`),
      search: (term, excludeId) => rest('users', `?id=neq.${excludeId}&or=(username.ilike.*${encodeURIComponent(term)}*,display_name.ilike.*${encodeURIComponent(term)}*)&select=id,username,display_name,status_text,tier,avatar_url,birthday,city,tagline&limit=20`)
    },
    sessions: {
      listByUser: (userId) => rest('sessions', `?user_id=eq.${userId}&order=created_at.desc`),
      listAll: async (limit = 100) => {
        const [rows, users] = await Promise.all([
          rest('sessions', `?order=created_at.desc&limit=${Number(limit || 100)}`),
          rest('users', '?select=id,username,display_name')
        ]);
        const uMap = new Map(users.map((u) => [Number(u.id), u]));
        return rows.map((s) => ({ ...s, username: uMap.get(Number(s.user_id))?.username || '', display_name: uMap.get(Number(s.user_id))?.display_name || '' }));
      },
      countAll: async () => (await rest('sessions', '?select=id')).length,
      create: (s) => rest('sessions', '', { method: 'POST', body: s }),
      deleteById: (id, userId) => rest('sessions', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, { method: 'DELETE' }),
      deleteByIdAdmin: (id) => rest('sessions', `?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }),
      deleteAllExcept: (userId, keepId) => rest('sessions', `?user_id=eq.${userId}&id=neq.${encodeURIComponent(keepId || '')}`, { method: 'DELETE' }),
      deleteAllExceptUser: async (keepUserId) => {
        const res = await rest('sessions', `?user_id=neq.${Number(keepUserId || 0)}`, { method: 'DELETE', prefer: 'return=representation' });
        return Array.isArray(res) ? res.length : 0;
      },
      deleteAllForUser: (userId) => rest('sessions', `?user_id=eq.${userId}`, { method: 'DELETE' })
    },
    backupCodes: {
      listByUser: (userId) => rest('backup_codes', `?user_id=eq.${userId}&order=id.asc`),
      replaceForUser: async (userId, codes) => {
        await rest('backup_codes', `?user_id=eq.${userId}`, { method: 'DELETE' });
        if (codes.length) {
          await rest('backup_codes', '', { method: 'POST', body: codes.map((code) => ({ user_id: userId, code, used: false })) });
        }
      }
    },
    passwordResets: {
      invalidateOpen: (userId) => rest('password_resets', `?user_id=eq.${userId}&used=eq.false`, { method: 'PATCH', body: { used: true } }),
      create: (r) => rest('password_resets', '', { method: 'POST', body: r }),
      findValid: async (userId, code, requireVerified) => {
        const extra = requireVerified ? '&verified=eq.true' : '';
        const rows = await rest('password_resets', `?user_id=eq.${userId}&code=eq.${encodeURIComponent(code)}&used=eq.false${extra}&order=id.desc&limit=1`);
        return rows[0] || null;
      },
      markVerified: (id) => rest('password_resets', `?id=eq.${id}`, { method: 'PATCH', body: { verified: true } }),
      markUsed: (id) => rest('password_resets', `?id=eq.${id}`, { method: 'PATCH', body: { used: true } })
    },
    chat: {
      listThreadsForUser: async (userId) => {
        const memberRows = await rest('chat_thread_members', `?user_id=eq.${userId}&select=thread_id`);
        const ids = memberRows.map((m) => m.thread_id);
        const filter = ids.length
          ? `?or=(owner_user_id.eq.${userId},id.in.(${ids.map((x) => encodeURIComponent(x)).join(',')}))&order=updated_at.desc`
          : `?owner_user_id=eq.${userId}&order=updated_at.desc`;
        const threads = await rest('chat_threads', filter);
        for (const t of threads) {
          const [last, mems] = await Promise.all([
            rest('chat_messages', `?thread_id=eq.${encodeURIComponent(t.id)}&order=id.desc&limit=1`),
            t.is_bot ? Promise.resolve([]) : rest('chat_thread_members', `?thread_id=eq.${encodeURIComponent(t.id)}&user_id=neq.${userId}&select=user_id&limit=1`)
          ]);
          t.last_message_id = last[0]?.id || 0;
          t.last_message = last[0]?.body || '';
          t.last_sender = last[0]?.sender || '';
          t.last_at = last[0]?.created_at || t.updated_at;
          if (mems[0]?.user_id) {
            const peer = (await rest('users', `?id=eq.${mems[0].user_id}&select=id,username,display_name,avatar_url,status_text`))[0];
            if (peer) {
              t.peer_id = peer.id;
              t.peer_username = peer.username;
              t.peer_display_name = peer.display_name;
              t.peer_avatar_url = peer.avatar_url;
              t.peer_status_text = peer.status_text;
            }
          }
        }
        return threads;
      },
      findDirectThreadBetween: async (userIdA, userIdB) => {
        const memA = await rest('chat_thread_members', `?user_id=eq.${userIdA}&select=thread_id`);
        if (!memA.length) return null;
        const ids = memA.map((m) => encodeURIComponent(m.thread_id)).join(',');
        const memB = await rest('chat_thread_members', `?user_id=eq.${userIdB}&thread_id=in.(${ids})&select=thread_id`);
        for (const m of memB) {
          const rows = await rest('chat_threads', `?id=eq.${encodeURIComponent(m.thread_id)}&category=eq.direct&is_bot=eq.false&limit=1`);
          if (rows[0]) {
            const countRowsInThread = await countRows('chat_thread_members', `thread_id=eq.${encodeURIComponent(rows[0].id)}`);
            if (countRowsInThread === 2) return rows[0];
          }
        }
        return null;
      },
      getThreadForUser: async (threadId, userId) => {
        const rows = await rest('chat_threads', `?id=eq.${encodeURIComponent(threadId)}&limit=1`);
        const t = rows[0];
        if (!t) return null;
        if (Number(t.owner_user_id) === Number(userId)) return t;
        const mem = await rest('chat_thread_members', `?thread_id=eq.${encodeURIComponent(threadId)}&user_id=eq.${userId}&limit=1`);
        return mem.length ? t : null;
      },
      createThread: async (t) => {
        const { memberIds, ...threadRow } = t;
        const created = (await rest('chat_threads', '', { method: 'POST', body: threadRow, prefer: 'return=representation' }))[0];
        const members = Array.from(new Set([t.owner_user_id, ...(memberIds || [])].filter(Boolean)));
        await rest('chat_thread_members', '', { method: 'POST', body: members.map((user_id) => ({ thread_id: t.id, user_id })), prefer: 'resolution=ignore-duplicates' });
        return created;
      },
      updateThreadKey: (threadId, encryption_key) => rest('chat_threads', `?id=eq.${encodeURIComponent(threadId)}`, { method: 'PATCH', body: { encryption_key } }),
      getThreadMemberIds: async (threadId) => (await rest('chat_thread_members', `?thread_id=eq.${encodeURIComponent(threadId)}&select=user_id`)).map((r) => Number(r.user_id)),
      listMessages: (threadId, afterId = 0) => rest('chat_messages', `?thread_id=eq.${encodeURIComponent(threadId)}&id=gt.${Number(afterId || 0)}&order=id.asc`),
      listRecentAll: async (limit = 60) => {
        const msgs = await rest('chat_messages', `?order=id.desc&limit=${Number(limit || 60)}`);
        const threads = await rest('chat_threads', '?select=id,name,badge');
        const map = new Map(threads.map((t) => [t.id, t]));
        return msgs.map((m) => ({ ...m, thread_title: map.get(m.thread_id)?.name || '', thread_tag: map.get(m.thread_id)?.badge || '' }));
      },
      deleteMessageById: (id) => rest('chat_messages', `?id=eq.${Number(id)}`, { method: 'DELETE' }),
      deleteMessagesByUser: (userId) => rest('chat_messages', `?sender_user_id=eq.${Number(userId)}`, { method: 'DELETE' }),
      addMessage: async (m) => {
        const msg = (await rest('chat_messages', '', { method: 'POST', body: m, prefer: 'return=representation' }))[0];
        await rest('chat_threads', `?id=eq.${encodeURIComponent(m.thread_id)}`, { method: 'PATCH', body: { updated_at: new Date().toISOString() } });
        return msg;
      }
    },
    rtc: {
      sendSignal: async (s) => (await rest('rtc_signals', '', { method: 'POST', body: { ...s, consumed: false, created_at: s.created_at || Date.now() }, prefer: 'return=representation' }))[0],
      listIncomingInvites: async (userId, sinceMs) => {
        const rows = await rest('rtc_signals', `?to_user_id=eq.${userId}&signal_type=eq.invite&consumed=eq.false&created_at=gte.${sinceMs}&order=id.desc&limit=5`);
        for (const r of rows) {
          const u = (await rest('users', `?id=eq.${r.from_user_id}&select=username,display_name,avatar_url`))[0];
          r.from_username = u?.username || '';
          r.from_display_name = u?.display_name || 'Unbekannt';
          r.from_avatar_url = u?.avatar_url || '';
        }
        return rows;
      },
      listSignalsForCall: (callId, toUserId, afterId = 0) => rest('rtc_signals', `?call_id=eq.${encodeURIComponent(callId)}&to_user_id=eq.${toUserId}&id=gt.${Number(afterId || 0)}&order=id.asc`),
      markInviteHandled: (callId, toUserId = null) => toUserId
        ? rest('rtc_signals', `?call_id=eq.${encodeURIComponent(callId)}&to_user_id=eq.${Number(toUserId)}&signal_type=eq.invite`, { method: 'PATCH', body: { consumed: true } })
        : rest('rtc_signals', `?call_id=eq.${encodeURIComponent(callId)}&signal_type=eq.invite`, { method: 'PATCH', body: { consumed: true } })
    },
    calls: {
      listLogs: (userId) => rest('call_logs', `?user_id=eq.${userId}&order=id.desc&limit=30`),
      startCall: async (c) => (await rest('call_logs', '', { method: 'POST', body: c, prefer: 'return=representation' }))[0],
      endCall: (id, userId, duration) => rest('call_logs', `?id=eq.${id}&user_id=eq.${userId}`, { method: 'PATCH', body: { duration } }),
      listFavorites: (userId) => rest('call_favorites', `?user_id=eq.${userId}&order=id.asc`),
      addFavorite: async (f) => (await rest('call_favorites', '', { method: 'POST', body: f, prefer: 'return=representation' }))[0]
    },
    video: {
      listMessages: (roomId, userId) => rest('video_messages', `?room_id=eq.${encodeURIComponent(roomId)}&or=(user_id.eq.${userId},user_id.is.null)&order=id.asc`),
      addMessage: async (m) => (await rest('video_messages', '', { method: 'POST', body: m, prefer: 'return=representation' }))[0],
      getNotes: async (roomId, userId) => (await rest('video_notes', `?room_id=eq.${encodeURIComponent(roomId)}&user_id=eq.${userId}&limit=1`))[0] || null,
      upsertNotes: (roomId, userId, summary, checklist_json) => rest('video_notes', '', {
        method: 'POST',
        body: { room_id: roomId, user_id: userId, summary, checklist_json, updated_at: new Date().toISOString() },
        prefer: 'resolution=merge-duplicates'
      })
    },
    dev: {
      listProjects: (userId) => rest('dev_projects', `?user_id=eq.${userId}&order=created_at.desc`),
      createProject: async (p) => (await rest('dev_projects', '', { method: 'POST', body: p, prefer: 'return=representation' }))[0],
      listKeys: (userId) => rest('api_keys', `?user_id=eq.${userId}&order=created_at.desc`),
      findActiveKey: async (rawKey) => (await rest('api_keys', `?key_value=eq.${encodeURIComponent(rawKey)}&revoked=eq.false&limit=1`))[0] || null,
      createKey: async (k) => (await rest('api_keys', '', { method: 'POST', body: k, prefer: 'return=representation' }))[0],
      rotateKey: async (id, userId, key_value, key_prefix) => (await rest('api_keys', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, { method: 'PATCH', body: { key_value, key_prefix }, prefer: 'return=representation' }))[0],
      revokeKey: (id, userId) => rest('api_keys', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, { method: 'PATCH', body: { revoked: true } }),
      incrementKeyUsage: async (id) => {
        const rows = await rest('api_keys', `?id=eq.${encodeURIComponent(id)}&select=requests_used`);
        const cur = Number(rows[0]?.requests_used || 0);
        await rest('api_keys', `?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: { requests_used: cur + 1 } });
      },
      getLatestWebhook: async (userId) => (await rest('dev_webhooks', `?user_id=eq.${userId}&order=id.desc&limit=1`))[0] || null,
      saveWebhook: (userId, urlVal, events_json) => rest('dev_webhooks', '', { method: 'POST', body: { user_id: userId, url: urlVal, events_json, active: true } }),
      listEvents: (userId, limit = 20) => rest('dev_events', `?user_id=eq.${userId}&order=id.desc&limit=${limit}`),
      listRecentAll: (limit = 80) => rest('dev_events', `?order=id.desc&limit=${Number(limit || 80)}`),
      clearEvents: () => rest('dev_events', '?id=gt.0', { method: 'DELETE' }),
      addEvent: async (e) => (await rest('dev_events', '', { method: 'POST', body: e, prefer: 'return=representation' }))[0]
    },
    apps: {
      listNotes: (userId) => rest('app_notes', `?user_id=eq.${userId}&order=pinned.desc,updated_at.desc`),
      createNote: async (n) => (await rest('app_notes', '', { method: 'POST', body: n, prefer: 'return=representation' }))[0],
      updateNote: async (id, userId, n) => (await rest('app_notes', `?id=eq.${id}&user_id=eq.${userId}`, { method: 'PATCH', body: { ...n, updated_at: new Date().toISOString() }, prefer: 'return=representation' }))[0],
      deleteNote: (id, userId) => rest('app_notes', `?id=eq.${id}&user_id=eq.${userId}`, { method: 'DELETE' }),
      listTodos: (userId) => rest('app_todos', `?user_id=eq.${userId}&order=id.desc`),
      createTodo: async (t) => (await rest('app_todos', '', { method: 'POST', body: t, prefer: 'return=representation' }))[0],
      updateTodo: async (id, userId, t) => (await rest('app_todos', `?id=eq.${id}&user_id=eq.${userId}`, { method: 'PATCH', body: t, prefer: 'return=representation' }))[0],
      deleteTodo: (id, userId) => rest('app_todos', `?id=eq.${id}&user_id=eq.${userId}`, { method: 'DELETE' }),
      listSites: (userId) => rest('app_sites', `?user_id=eq.${userId}&order=created_at.desc`),
      findSiteBySlug: async (slug) => (await rest('app_sites', `?slug=eq.${encodeURIComponent(slug)}&limit=1`))[0] || null,
      createSite: async (s) => (await rest('app_sites', '', { method: 'POST', body: s, prefer: 'return=representation' }))[0],
      deleteSite: (id, userId) => rest('app_sites', `?id=eq.${encodeURIComponent(id)}&user_id=eq.${userId}`, { method: 'DELETE' })
    },
    stats: {
      getSystemCounts: async (userId) => {
        const usersCount = await countRows('users');
        if (!userId) return { usersCount, messagesCount: 0, projectsCount: 0, apiRequestsTotal: 0 };
        const [projectsCount, keys] = await Promise.all([
          countRows('dev_projects', `user_id=eq.${userId}`),
          rest('api_keys', `?user_id=eq.${userId}&select=requests_used`)
        ]);
        const apiRequestsTotal = keys.reduce((acc, k) => acc + Number(k.requests_used || 0), 0);
        return { usersCount, messagesCount: 0, projectsCount, apiRequestsTotal };
      }
    },
    bans: {
      listIps: () => rest('banned_ips', '?select=ip,reason,banned_by,created_at&order=created_at.desc'),
      isIpBanned: async (ip) => Boolean(ip && (await rest('banned_ips', `?ip=eq.${encodeURIComponent(String(ip))}&select=ip&limit=1`)).length),
      banIp: async (ip, reason = '', bannedBy = '') => (await rest('banned_ips', '', { method: 'POST', body: { ip: String(ip), reason: String(reason || ''), banned_by: String(bannedBy || '') }, prefer: 'resolution=merge-duplicates,return=representation' }))[0],
      unbanIp: (ip) => rest('banned_ips', `?ip=eq.${encodeURIComponent(String(ip))}`, { method: 'DELETE' }),
      clearAllIps: () => rest('banned_ips', '?ip=neq.__none__', { method: 'DELETE' })
    },
    settings: {
      get: async (k) => {
        const rows = await rest('ai_settings', `?key=eq.${encodeURIComponent(String(k))}&select=value&limit=1`);
        return rows[0] ? rows[0].value : '';
      },
      set: async (k, v) => (await rest('ai_settings', '', { method: 'POST', body: { key: String(k), value: String(v ?? ''), updated_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates,return=representation' }))[0]
    }
  };
}

function createSqliteAdapter() {
  const { DatabaseSync } = require('node:sqlite');
  const isVercel = Boolean(process.env.VERCEL);
  const dbPath = process.env.SQLITE_PATH || (isVercel ? '/tmp/ehoser-plus.db' : path.join(__dirname, '..', 'ehoser-plus.db'));
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      email TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'Mitglied',
      tier TEXT DEFAULT 'ehoser+ Standard',
      status_text TEXT DEFAULT 'Online',
      two_fa_enabled INTEGER DEFAULT 1,
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      birthday TEXT DEFAULT '',
      city TEXT DEFAULT '',
      tagline TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      device TEXT NOT NULL,
      location TEXT DEFAULT 'Web',
      ip TEXT DEFAULT '',
      last_active TEXT DEFAULT 'Gerade aktiv',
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
      owner_user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'direct',
      badge TEXT DEFAULT 'Direct E2EE',
      subtitle TEXT DEFAULT '',
      is_bot INTEGER DEFAULT 0,
      encryption_key TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS chat_thread_members (
      thread_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      PRIMARY KEY (thread_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_id TEXT NOT NULL,
      sender_user_id INTEGER,
      sender TEXT NOT NULL,
      sender_role TEXT DEFAULT '',
      body TEXT NOT NULL,
      code_snippet TEXT DEFAULT '',
      code_filename TEXT DEFAULT '',
      voice_duration TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS call_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      contact TEXT NOT NULL,
      direction TEXT NOT NULL,
      duration TEXT NOT NULL,
      quality TEXT DEFAULT 'Opus HD 96kHz',
      missed INTEGER DEFAULT 0,
      badge TEXT DEFAULT 'call',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS call_favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      handle TEXT NOT NULL,
      icon TEXT DEFAULT 'person',
      status TEXT DEFAULT 'online'
    );
    CREATE TABLE IF NOT EXISTS video_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT DEFAULT 'default',
      user_id INTEGER,
      sender TEXT NOT NULL,
      body TEXT NOT NULL,
      is_system INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS video_notes (
      room_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      summary TEXT DEFAULT '',
      checklist_json TEXT DEFAULT '[]',
      updated_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (room_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS dev_projects (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      env TEXT DEFAULT 'Production',
      version TEXT DEFAULT 'v1.0.0',
      description TEXT DEFAULT '',
      endpoint_label TEXT DEFAULT 'Webhook URL',
      endpoint_url TEXT DEFAULT '',
      metric_label TEXT DEFAULT 'Requests',
      metric_value TEXT DEFAULT '0 req/min',
      uptime TEXT DEFAULT 'Uptime: 100%',
      icon TEXT DEFAULT 'deployed_code',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      project_id TEXT,
      name TEXT NOT NULL,
      key_value TEXT UNIQUE NOT NULL,
      key_prefix TEXT NOT NULL,
      scope TEXT DEFAULT 'all',
      revoked INTEGER DEFAULT 0,
      requests_used INTEGER DEFAULT 0,
      requests_limit INTEGER DEFAULT 100000,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS dev_webhooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      events_json TEXT DEFAULT '[]',
      active INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS dev_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      status_code TEXT NOT NULL,
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      event_name TEXT NOT NULL,
      latency_ms INTEGER DEFAULT 10,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS app_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      pinned INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS app_todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      status TEXT DEFAULT 'todo',
      priority TEXT DEFAULT 'normal',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS app_sites (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      accent TEXT DEFAULT '#f59e0b',
      html_content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS rtc_signals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      call_id TEXT NOT NULL,
      room_id TEXT DEFAULT '',
      from_user_id INTEGER NOT NULL,
      to_user_id INTEGER NOT NULL,
      mode TEXT DEFAULT 'audio',
      signal_type TEXT NOT NULL,
      payload_json TEXT DEFAULT '{}',
      consumed INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rtc_signals_to_user_idx ON rtc_signals (to_user_id, id);
    CREATE INDEX IF NOT EXISTS rtc_signals_call_id_idx ON rtc_signals (call_id, id);
    CREATE TABLE IF NOT EXISTS ai_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);
  for (const col of ['avatar_url', 'birthday', 'city', 'tagline']) {
    try { db.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT DEFAULT ''`); } catch {}
  }
  for (const bcol of ['email_alerts_security', 'email_alerts_messages']) {
    try { db.exec(`ALTER TABLE users ADD COLUMN ${bcol} INTEGER DEFAULT 1`); } catch {}
  }
  try { db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN email_verification_code TEXT DEFAULT ''"); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN email_verification_expires INTEGER DEFAULT 0'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN gender TEXT DEFAULT ''"); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN labs_bots_waitlist INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN lgbtqia_perks INTEGER DEFAULT 0'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN attraction_note TEXT DEFAULT ''"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN active_theme TEXT DEFAULT 'golden'"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN account_type TEXT DEFAULT 'standard'"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN unlocked_themes TEXT DEFAULT '[]'"); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN coins INTEGER DEFAULT 15'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN owned_games TEXT DEFAULT '[]'"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN parent_pin_hash TEXT DEFAULT ''"); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN parent_max_usk INTEGER DEFAULT 12'); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN parent_daily_limit_min INTEGER DEFAULT 120'); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN parent_block_shooters INTEGER DEFAULT 1'); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN parent_chat_strict INTEGER DEFAULT 1'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN parent_email TEXT DEFAULT ''"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN last_ip TEXT DEFAULT ''"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN last_country TEXT DEFAULT ''"); } catch {}
  try { db.exec('ALTER TABLE users ADD COLUMN banned INTEGER DEFAULT 0'); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN ban_reason TEXT DEFAULT ''"); } catch {}
  db.exec(`CREATE TABLE IF NOT EXISTS banned_ips (
    ip TEXT PRIMARY KEY,
    reason TEXT DEFAULT '',
    banned_by TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );`);

  const sqliteSafeUserCols = "id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, (parent_pin_hash <> '') AS has_parent_pin, parent_max_usk, parent_daily_limit_min, parent_block_shooters, parent_chat_strict, parent_email, last_ip, last_country, banned, ban_reason, created_at";

  return {
    driver: 'sqlite',
    _raw: db,
    users: {
      count: async () => db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
      findById: async (id) => db.prepare(`SELECT ${sqliteSafeUserCols} FROM users WHERE id=?`).get(id) || null,
      findPublicProfile: async (id) => db.prepare('SELECT id, username, display_name, role, tier, status_text, bio, avatar_url, birthday, city, tagline, account_type, created_at FROM users WHERE id=?').get(id) || null,
      findAuthByIdentifier: async (identifier) => db.prepare('SELECT * FROM users WHERE lower(username)=lower(?) OR lower(email)=lower(?) LIMIT 1').get(identifier, identifier) || null,
      findByUsernameOrEmail: async (username, email) => {
        if (db.prepare('SELECT id FROM users WHERE lower(username)=lower(?)').get(username)) return { conflict: 'username' };
        if (email && db.prepare('SELECT id FROM users WHERE lower(email)=lower(?)').get(email)) return { conflict: 'email' };
        return null;
      },
      create: async (u) => {
        const info = db.prepare("INSERT INTO users (username, display_name, email, password_hash, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, coins, owned_games, parent_max_usk) VALUES (?,?,?,?,?,?,?,1,?,?,?,?,?,1,1,?,?,0,0,'',?,?,?,?, '[]',?)").run(
          u.username, u.display_name, u.email, u.password_hash, u.role || 'Mitglied', u.tier || 'ehoser+ Standard', u.status_text || 'Online', u.bio || '', u.avatar_url || '', u.birthday || '', u.city || '', u.tagline || '', u.email_verified ? 1 : 0, u.gender || '', u.active_theme || 'golden', u.account_type || 'standard', u.unlocked_themes || '[]', Number(u.coins ?? 15), Number(u.parent_max_usk ?? 12)
        );
        return db.prepare(`SELECT ${sqliteSafeUserCols} FROM users WHERE id=?`).get(info.lastInsertRowid);
      },
      updateProfile: async (id, p) => {
        db.prepare('UPDATE users SET display_name=?, email=?, status_text=?, bio=?, avatar_url=?, birthday=?, city=?, tagline=?, email_alerts_security=?, email_alerts_messages=?, email_verified=?, gender=?, active_theme=? WHERE id=?').run(
          p.display_name, p.email, p.status_text, p.bio, p.avatar_url, p.birthday, p.city, p.tagline, p.email_alerts_security ? 1 : 0, p.email_alerts_messages ? 1 : 0, p.email_verified ? 1 : 0, p.gender ?? '', p.active_theme || 'golden', id
        );
        return db.prepare(`SELECT ${sqliteSafeUserCols} FROM users WHERE id=?`).get(id);
      },
      adminUpdate: async (id, p) => {
        db.prepare('UPDATE users SET display_name=?, email=?, email_verified=?, birthday=?, role=?, tier=?, active_theme=?, account_type=?, lgbtqia_perks=?, unlocked_themes=?, gender=?, coins=?, labs_bots_waitlist=?, parent_max_usk=?, parent_block_shooters=?, parent_pin_hash=? WHERE id=?').run(
          p.display_name, p.email ?? '', p.email_verified ? 1 : 0, p.birthday, p.role, p.tier, p.active_theme, p.account_type, p.lgbtqia_perks ? 1 : 0, p.unlocked_themes || '[]', p.gender ?? '', Number(p.coins ?? 0), p.labs_bots_waitlist ? 1 : 0, Number(p.parent_max_usk ?? 12), p.parent_block_shooters ? 1 : 0, p.parent_pin_hash ?? '', id
        );
        return db.prepare(`SELECT ${sqliteSafeUserCols} FROM users WHERE id=?`).get(id);
      },
      getParentalPinHash: async (id) => db.prepare('SELECT parent_pin_hash FROM users WHERE id=?').get(id)?.parent_pin_hash || '',
      updateParentalControls: async (id, p) => {
        db.prepare('UPDATE users SET parent_pin_hash=?, parent_max_usk=?, parent_daily_limit_min=?, parent_block_shooters=?, parent_chat_strict=?, parent_email=? WHERE id=?').run(
          p.parent_pin_hash ?? '', Number(p.parent_max_usk ?? 12), Number(p.parent_daily_limit_min ?? 120), p.parent_block_shooters ? 1 : 0, p.parent_chat_strict ? 1 : 0, p.parent_email || '', id
        );
        return db.prepare(`SELECT ${sqliteSafeUserCols} FROM users WHERE id=?`).get(id);
      },
      updateCoinsAndGames: async (id, coins, ownedGamesJson) => {
        db.prepare('UPDATE users SET coins=?, owned_games=? WHERE id=?').run(Number(coins), ownedGamesJson, id);
        return db.prepare('SELECT id, coins, owned_games FROM users WHERE id=?').get(id);
      },
      awardCoin: async (id, delta = 1) => {
        db.prepare('UPDATE users SET coins = COALESCE(coins, 0) + ? WHERE id=?').run(Number(delta), id);
        return db.prepare('SELECT coins FROM users WHERE id=?').get(id);
      },
      deleteById: async (id) => { db.prepare('DELETE FROM users WHERE id=?').run(id); },
      joinLabsBotsWaitlist: async (id, gender, attractionNote) => {
        if (gender) db.prepare("UPDATE users SET labs_bots_waitlist=1, lgbtqia_perks=1, active_theme='lgbtqia', attraction_note=?, gender=? WHERE id=?").run(attractionNote || '', gender, id);
        else db.prepare("UPDATE users SET labs_bots_waitlist=1, lgbtqia_perks=1, active_theme='lgbtqia', attraction_note=? WHERE id=?").run(attractionNote || '', id);
        return db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, created_at FROM users WHERE id=?').get(id);
      },
      getEmailVerification: async (id) => db.prepare('SELECT id, email, email_verified, email_verification_code, email_verification_expires FROM users WHERE id=?').get(id) || null,
      setEmailVerification: async (id, codeHash, expiresAt) => { db.prepare('UPDATE users SET email_verification_code=?, email_verification_expires=?, email_verified=0 WHERE id=?').run(codeHash, Number(expiresAt), id); },
      markEmailVerified: async (id) => {
        db.prepare("UPDATE users SET email_verified=1, email_verification_code='', email_verification_expires=0 WHERE id=?").run(id);
        return db.prepare('SELECT id, username, display_name, email, role, tier, status_text, two_fa_enabled, bio, avatar_url, birthday, city, tagline, email_alerts_security, email_alerts_messages, email_verified, gender, labs_bots_waitlist, lgbtqia_perks, attraction_note, active_theme, account_type, unlocked_themes, created_at FROM users WHERE id=?').get(id);
      },
      update2FA: async (id, enabled) => { db.prepare('UPDATE users SET two_fa_enabled=? WHERE id=?').run(enabled ? 1 : 0, id); },
      updatePassword: async (id, hash) => { db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash, id); },
      updateTier: async (id, tier, role) => { db.prepare('UPDATE users SET tier=?, role=? WHERE id=?').run(tier, role, id); },
      updateLastIp: async (id, ip, country = '') => { db.prepare('UPDATE users SET last_ip=?, last_country=? WHERE id=?').run(String(ip || ''), String(country || ''), id); },
      setBan: async (id, banned, reason = '') => {
        db.prepare('UPDATE users SET banned=?, ban_reason=? WHERE id=?').run(banned ? 1 : 0, String(reason || ''), id);
        return db.prepare('SELECT id, username, display_name, banned, ban_reason, last_ip FROM users WHERE id=?').get(id);
      },
      bulkVerifyUnverified: async () => {
        const res = db.prepare("UPDATE users SET email_verified=1, email_verification_code='', email_verification_expires=0 WHERE email_verified=0").run();
        return Number(res?.changes || 0);
      },
      listSafe: async () => db.prepare('SELECT id, username, display_name, email, email_verified, role, tier, status_text, two_fa_enabled, avatar_url, birthday, city, tagline, gender, active_theme, account_type, lgbtqia_perks, unlocked_themes, coins, owned_games, labs_bots_waitlist, parent_max_usk, parent_block_shooters, parent_daily_limit_min, parent_email, attraction_note, last_ip, last_country, banned, ban_reason, created_at FROM users ORDER BY id ASC').all(),
      listDirectory: async (excludeId) => db.prepare('SELECT id, username, display_name, status_text, tier, role, avatar_url, birthday, city, tagline, created_at FROM users WHERE id <> ? ORDER BY id DESC LIMIT 100').all(excludeId),
      search: async (term, excludeId) => db.prepare('SELECT id, username, display_name, status_text, tier, avatar_url, birthday, city, tagline FROM users WHERE id <> ? AND (lower(username) LIKE lower(?) OR lower(display_name) LIKE lower(?)) ORDER BY username ASC LIMIT 20').all(excludeId, `%${term}%`, `%${term}%`)
    },
    sessions: {
      listByUser: async (userId) => db.prepare('SELECT * FROM sessions WHERE user_id=? ORDER BY created_at DESC').all(userId),
      listAll: async (limit = 100) => db.prepare('SELECT s.*, u.username, u.display_name FROM sessions s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC LIMIT ?').all(Number(limit || 100)),
      countAll: async () => Number(db.prepare('SELECT COUNT(*) AS cnt FROM sessions').get()?.cnt || 0),
      create: async (s) => { db.prepare('INSERT INTO sessions (id, user_id, device, location, ip, last_active) VALUES (?,?,?,?,?,?)').run(s.id, s.user_id, s.device, s.location, s.ip, s.last_active); },
      deleteById: async (id, userId) => { db.prepare('DELETE FROM sessions WHERE id=? AND user_id=?').run(id, userId); },
      deleteByIdAdmin: async (id) => { db.prepare('DELETE FROM sessions WHERE id=?').run(String(id)); },
      deleteAllExcept: async (userId, keepId) => { db.prepare('DELETE FROM sessions WHERE user_id=? AND id <> ?').run(userId, keepId || ''); },
      deleteAllExceptUser: async (keepUserId) => Number(db.prepare('DELETE FROM sessions WHERE user_id <> ?').run(Number(keepUserId || 0))?.changes || 0),
      deleteAllForUser: async (userId) => { db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId); }
    },
    backupCodes: {
      listByUser: async (userId) => db.prepare('SELECT * FROM backup_codes WHERE user_id=? ORDER BY id ASC').all(userId),
      replaceForUser: async (userId, codes) => {
        db.prepare('DELETE FROM backup_codes WHERE user_id=?').run(userId);
        const ins = db.prepare('INSERT INTO backup_codes (user_id, code, used) VALUES (?,?,0)');
        for (const c of codes) ins.run(userId, c);
      }
    },
    passwordResets: {
      invalidateOpen: async (userId) => { db.prepare('UPDATE password_resets SET used=1 WHERE user_id=? AND used=0').run(userId); },
      create: async (r) => { db.prepare('INSERT INTO password_resets (user_id, code, method, expires_at) VALUES (?,?,?,?)').run(r.user_id, r.code, r.method, r.expires_at); },
      findValid: async (userId, code, requireVerified) => db.prepare(`SELECT * FROM password_resets WHERE user_id=? AND code=? AND used=0 ${requireVerified ? 'AND verified=1' : ''} ORDER BY id DESC LIMIT 1`).get(userId, code) || null,
      markVerified: async (id) => { db.prepare('UPDATE password_resets SET verified=1 WHERE id=?').run(id); },
      markUsed: async (id) => { db.prepare('UPDATE password_resets SET used=1 WHERE id=?').run(id); }
    },
    chat: {
      listThreadsForUser: async (userId) => db.prepare(`
        SELECT t.*,
          (SELECT m.id FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_message_id,
          (SELECT body FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_message,
          (SELECT sender FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_sender,
          (SELECT created_at FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_at,
          (SELECT u.id FROM chat_thread_members cm JOIN users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> ? LIMIT 1) AS peer_id,
          (SELECT u.display_name FROM chat_thread_members cm JOIN users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> ? LIMIT 1) AS peer_display_name,
          (SELECT u.username FROM chat_thread_members cm JOIN users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> ? LIMIT 1) AS peer_username,
          (SELECT u.avatar_url FROM chat_thread_members cm JOIN users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> ? LIMIT 1) AS peer_avatar_url,
          (SELECT u.status_text FROM chat_thread_members cm JOIN users u ON u.id = cm.user_id WHERE cm.thread_id = t.id AND cm.user_id <> ? LIMIT 1) AS peer_status_text
        FROM chat_threads t
        WHERE t.owner_user_id = ? OR EXISTS (SELECT 1 FROM chat_thread_members cm WHERE cm.thread_id = t.id AND cm.user_id = ?)
        ORDER BY t.updated_at DESC
      `).all(userId, userId, userId, userId, userId, userId, userId),
      findDirectThreadBetween: async (userIdA, userIdB) => db.prepare(`
        SELECT t.* FROM chat_threads t
        WHERE t.category = 'direct' AND t.is_bot = 0
          AND EXISTS (SELECT 1 FROM chat_thread_members a WHERE a.thread_id = t.id AND a.user_id = ?)
          AND EXISTS (SELECT 1 FROM chat_thread_members b WHERE b.thread_id = t.id AND b.user_id = ?)
          AND (SELECT COUNT(*) FROM chat_thread_members c WHERE c.thread_id = t.id) = 2
        LIMIT 1
      `).get(userIdA, userIdB) || null,
      getThreadForUser: async (threadId, userId) => db.prepare(`
        SELECT t.* FROM chat_threads t
        WHERE t.id = ? AND (t.owner_user_id = ? OR EXISTS (SELECT 1 FROM chat_thread_members cm WHERE cm.thread_id = t.id AND cm.user_id = ?))
      `).get(threadId, userId, userId) || null,
      createThread: async (t) => {
        db.prepare('INSERT INTO chat_threads (id, owner_user_id, name, category, badge, subtitle, is_bot, encryption_key) VALUES (?,?,?,?,?,?,?,?)').run(
          t.id, t.owner_user_id, t.name, t.category, t.badge, t.subtitle, t.is_bot ? 1 : 0, t.encryption_key
        );
        const members = Array.from(new Set([t.owner_user_id, ...(t.memberIds || [])].filter(Boolean)));
        const insMem = db.prepare('INSERT OR IGNORE INTO chat_thread_members (thread_id, user_id) VALUES (?,?)');
        for (const uid of members) insMem.run(t.id, uid);
        return db.prepare('SELECT * FROM chat_threads WHERE id=?').get(t.id);
      },
      updateThreadKey: async (threadId, key) => { db.prepare('UPDATE chat_threads SET encryption_key=? WHERE id=?').run(key, threadId); },
      getThreadMemberIds: async (threadId) => db.prepare('SELECT user_id FROM chat_thread_members WHERE thread_id=?').all(threadId).map((r) => Number(r.user_id)),
      listMessages: async (threadId, afterId = 0) => db.prepare('SELECT * FROM chat_messages WHERE thread_id=? AND id > ? ORDER BY id ASC').all(threadId, Number(afterId || 0)),
      listRecentAll: async (limit = 60) => db.prepare(`
        SELECT m.*, t.name AS thread_title, t.badge AS thread_tag
        FROM chat_messages m
        LEFT JOIN chat_threads t ON t.id = m.thread_id
        ORDER BY m.id DESC LIMIT ?
      `).all(Number(limit || 60)),
      deleteMessageById: async (id) => { db.prepare('DELETE FROM chat_messages WHERE id=?').run(Number(id)); },
      deleteMessagesByUser: async (userId) => { db.prepare('DELETE FROM chat_messages WHERE sender_user_id=?').run(Number(userId)); },
      addMessage: async (m) => {
        const info = db.prepare('INSERT INTO chat_messages (thread_id, sender_user_id, sender, sender_role, body, code_snippet, code_filename, voice_duration) VALUES (?,?,?,?,?,?,?,?)').run(
          m.thread_id, m.sender_user_id || null, m.sender, m.sender_role || '', m.body, m.code_snippet || '', m.code_filename || '', m.voice_duration || ''
        );
        db.prepare("UPDATE chat_threads SET updated_at=datetime('now') WHERE id=?").run(m.thread_id);
        return db.prepare('SELECT * FROM chat_messages WHERE id=?').get(info.lastInsertRowid);
      }
    },
    rtc: {
      sendSignal: async (s) => {
        const ts = s.created_at || Date.now();
        const info = db.prepare('INSERT INTO rtc_signals (call_id, room_id, from_user_id, to_user_id, mode, signal_type, payload_json, consumed, created_at) VALUES (?,?,?,?,?,?,?,0,?)').run(
          s.call_id, s.room_id || '', s.from_user_id, s.to_user_id, s.mode || 'audio', s.signal_type, s.payload_json || '{}', ts
        );
        return db.prepare('SELECT * FROM rtc_signals WHERE id=?').get(info.lastInsertRowid);
      },
      listIncomingInvites: async (userId, sinceMs) => db.prepare(`
        SELECT r.*, u.username AS from_username, u.display_name AS from_display_name, u.avatar_url AS from_avatar_url
        FROM rtc_signals r
        JOIN users u ON u.id = r.from_user_id
        WHERE r.to_user_id = ? AND r.signal_type = 'invite' AND r.consumed = 0 AND r.created_at >= ?
        ORDER BY r.id DESC LIMIT 5
      `).all(userId, sinceMs),
      listSignalsForCall: async (callId, toUserId, afterId = 0) => db.prepare(
        'SELECT * FROM rtc_signals WHERE call_id = ? AND to_user_id = ? AND id > ? ORDER BY id ASC'
      ).all(callId, toUserId, Number(afterId || 0)),
      markInviteHandled: async (callId, toUserId = null) => {
        if (toUserId) db.prepare("UPDATE rtc_signals SET consumed = 1 WHERE call_id = ? AND to_user_id = ? AND signal_type = 'invite'").run(callId, Number(toUserId));
        else db.prepare("UPDATE rtc_signals SET consumed = 1 WHERE call_id = ? AND signal_type = 'invite'").run(callId);
      }
    },
    calls: {
      listLogs: async (userId) => db.prepare('SELECT * FROM call_logs WHERE user_id=? ORDER BY id DESC LIMIT 30').all(userId),
      startCall: async (c) => {
        const info = db.prepare('INSERT INTO call_logs (user_id, contact, direction, duration, quality, missed, badge) VALUES (?,?,?,?,?,?,?)').run(
          c.user_id, c.contact, c.direction, c.duration, c.quality, c.missed ? 1 : 0, c.badge
        );
        return db.prepare('SELECT * FROM call_logs WHERE id=?').get(info.lastInsertRowid);
      },
      endCall: async (id, userId, duration) => { db.prepare('UPDATE call_logs SET duration=? WHERE id=? AND user_id=?').run(duration, id, userId); },
      listFavorites: async (userId) => db.prepare('SELECT * FROM call_favorites WHERE user_id=? ORDER BY id ASC').all(userId),
      addFavorite: async (f) => {
        const info = db.prepare('INSERT INTO call_favorites (user_id, name, handle, icon, status) VALUES (?,?,?,?,?)').run(f.user_id, f.name, f.handle, f.icon, f.status);
        return db.prepare('SELECT * FROM call_favorites WHERE id=?').get(info.lastInsertRowid);
      }
    },
    video: {
      listMessages: async (roomId, userId) => db.prepare('SELECT * FROM video_messages WHERE room_id=? AND (user_id=? OR user_id IS NULL) ORDER BY id ASC').all(roomId, userId),
      addMessage: async (m) => {
        const info = db.prepare('INSERT INTO video_messages (room_id, user_id, sender, body, is_system) VALUES (?,?,?,?,?)').run(m.room_id, m.user_id, m.sender, m.body, m.is_system ? 1 : 0);
        return db.prepare('SELECT * FROM video_messages WHERE id=?').get(info.lastInsertRowid);
      },
      getNotes: async (roomId, userId) => db.prepare('SELECT * FROM video_notes WHERE room_id=? AND user_id=?').get(roomId, userId) || null,
      upsertNotes: async (roomId, userId, summary, checklistJson) => {
        db.prepare(`INSERT INTO video_notes (room_id, user_id, summary, checklist_json, updated_at) VALUES (?,?,?,?,datetime('now')) ON CONFLICT(room_id, user_id) DO UPDATE SET summary=excluded.summary, checklist_json=excluded.checklist_json, updated_at=datetime('now')`).run(roomId, userId, summary, checklistJson);
      }
    },
    dev: {
      listProjects: async (userId) => db.prepare('SELECT * FROM dev_projects WHERE user_id=? ORDER BY created_at DESC').all(userId),
      createProject: async (p) => {
        db.prepare('INSERT INTO dev_projects (id, user_id, name, env, version, description, endpoint_label, endpoint_url, metric_label, metric_value, uptime, icon) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(
          p.id, p.user_id, p.name, p.env, p.version, p.description, p.endpoint_label, p.endpoint_url, p.metric_label, p.metric_value, p.uptime, p.icon
        );
        return db.prepare('SELECT * FROM dev_projects WHERE id=?').get(p.id);
      },
      listKeys: async (userId) => db.prepare('SELECT * FROM api_keys WHERE user_id=? ORDER BY created_at DESC').all(userId),
      findActiveKey: async (rawKey) => db.prepare('SELECT * FROM api_keys WHERE key_value=? AND revoked=0').get(rawKey) || null,
      createKey: async (k) => {
        db.prepare('INSERT INTO api_keys (id, user_id, project_id, name, key_value, key_prefix, scope, requests_used, requests_limit) VALUES (?,?,?,?,?,?,?,0,100000)').run(
          k.id, k.user_id, k.project_id || null, k.name, k.key_value, k.key_prefix, k.scope
        );
        return db.prepare('SELECT * FROM api_keys WHERE id=?').get(k.id);
      },
      rotateKey: async (id, userId, keyValue, keyPrefix) => {
        db.prepare('UPDATE api_keys SET key_value=?, key_prefix=? WHERE id=? AND user_id=?').run(keyValue, keyPrefix, id, userId);
        return db.prepare('SELECT * FROM api_keys WHERE id=?').get(id);
      },
      revokeKey: async (id, userId) => { db.prepare('UPDATE api_keys SET revoked=1 WHERE id=? AND user_id=?').run(id, userId); },
      incrementKeyUsage: async (id) => { db.prepare('UPDATE api_keys SET requests_used=requests_used+1 WHERE id=?').run(id); },
      getLatestWebhook: async (userId) => db.prepare('SELECT * FROM dev_webhooks WHERE user_id=? ORDER BY id DESC LIMIT 1').get(userId) || null,
      saveWebhook: async (userId, urlVal, eventsJson) => { db.prepare('INSERT INTO dev_webhooks (user_id, url, events_json, active) VALUES (?,?,?,1)').run(userId, urlVal, eventsJson); },
      listEvents: async (userId, limit = 20) => db.prepare('SELECT * FROM dev_events WHERE user_id=? ORDER BY id DESC LIMIT ?').all(userId, limit),
      listRecentAll: async (limit = 80) => db.prepare('SELECT * FROM dev_events ORDER BY id DESC LIMIT ?').all(Number(limit || 80)),
      clearEvents: async () => { db.prepare('DELETE FROM dev_events').run(); },
      addEvent: async (e) => {
        const info = db.prepare('INSERT INTO dev_events (user_id, status_code, method, path, event_name, latency_ms) VALUES (?,?,?,?,?,?)').run(
          e.user_id, e.status_code, e.method, e.path, e.event_name, e.latency_ms
        );
        return db.prepare('SELECT * FROM dev_events WHERE id=?').get(info.lastInsertRowid);
      }
    },
    apps: {
      listNotes: async (userId) => db.prepare('SELECT * FROM app_notes WHERE user_id=? ORDER BY pinned DESC, updated_at DESC').all(userId),
      createNote: async (n) => {
        const info = db.prepare('INSERT INTO app_notes (user_id, title, content, pinned) VALUES (?,?,?,?)').run(n.user_id, n.title, n.content, n.pinned ? 1 : 0);
        return db.prepare('SELECT * FROM app_notes WHERE id=?').get(info.lastInsertRowid);
      },
      updateNote: async (id, userId, n) => {
        db.prepare("UPDATE app_notes SET title=?, content=?, pinned=?, updated_at=datetime('now') WHERE id=? AND user_id=?").run(n.title, n.content, n.pinned ? 1 : 0, id, userId);
        return db.prepare('SELECT * FROM app_notes WHERE id=?').get(id);
      },
      deleteNote: async (id, userId) => { db.prepare('DELETE FROM app_notes WHERE id=? AND user_id=?').run(id, userId); },
      listTodos: async (userId) => db.prepare('SELECT * FROM app_todos WHERE user_id=? ORDER BY id DESC').all(userId),
      createTodo: async (t) => {
        const info = db.prepare('INSERT INTO app_todos (user_id, title, status, priority) VALUES (?,?,?,?)').run(t.user_id, t.title, t.status, t.priority);
        return db.prepare('SELECT * FROM app_todos WHERE id=?').get(info.lastInsertRowid);
      },
      updateTodo: async (id, userId, t) => {
        const ex = db.prepare('SELECT * FROM app_todos WHERE id=? AND user_id=?').get(id, userId);
        if (!ex) return null;
        db.prepare('UPDATE app_todos SET title=?, status=?, priority=? WHERE id=? AND user_id=?').run(t.title ?? ex.title, t.status ?? ex.status, t.priority ?? ex.priority, id, userId);
        return db.prepare('SELECT * FROM app_todos WHERE id=?').get(id);
      },
      deleteTodo: async (id, userId) => { db.prepare('DELETE FROM app_todos WHERE id=? AND user_id=?').run(id, userId); },
      listSites: async (userId) => db.prepare('SELECT * FROM app_sites WHERE user_id=? ORDER BY created_at DESC').all(userId),
      findSiteBySlug: async (slug) => db.prepare('SELECT * FROM app_sites WHERE slug=?').get(slug) || null,
      createSite: async (s) => {
        db.prepare('INSERT INTO app_sites (id, user_id, slug, title, subtitle, accent, html_content) VALUES (?,?,?,?,?,?,?)').run(
          s.id, s.user_id, s.slug, s.title, s.subtitle, s.accent, s.html_content
        );
        return db.prepare('SELECT * FROM app_sites WHERE id=?').get(s.id);
      },
      deleteSite: async (id, userId) => { db.prepare('DELETE FROM app_sites WHERE id=? AND user_id=?').run(id, userId); }
    },
    stats: {
      getSystemCounts: async (userId) => {
        const usersCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
        if (!userId) return { usersCount, messagesCount: 0, projectsCount: 0, apiRequestsTotal: 0 };
        const projectsCount = db.prepare('SELECT COUNT(*) AS c FROM dev_projects WHERE user_id=?').get(userId).c;
        const apiRequestsTotal = db.prepare('SELECT COALESCE(SUM(requests_used),0) AS s FROM api_keys WHERE user_id=?').get(userId).s;
        const messagesCount = db.prepare('SELECT COUNT(*) AS c FROM chat_messages m JOIN chat_threads t ON t.id=m.thread_id WHERE t.owner_user_id=? OR EXISTS (SELECT 1 FROM chat_thread_members cm WHERE cm.thread_id=t.id AND cm.user_id=?)').get(userId, userId).c;
        return { usersCount, messagesCount, projectsCount, apiRequestsTotal };
      }
    },
    bans: {
      listIps: async () => db.prepare('SELECT ip, reason, banned_by, created_at FROM banned_ips ORDER BY created_at DESC').all(),
      isIpBanned: async (ip) => Boolean(ip && db.prepare('SELECT ip FROM banned_ips WHERE ip=?').get(String(ip))),
      banIp: async (ip, reason = '', bannedBy = '') => {
        db.prepare("INSERT INTO banned_ips (ip, reason, banned_by) VALUES (?,?,?) ON CONFLICT(ip) DO UPDATE SET reason=excluded.reason, banned_by=excluded.banned_by").run(String(ip), String(reason || ''), String(bannedBy || ''));
        return db.prepare('SELECT * FROM banned_ips WHERE ip=?').get(String(ip));
      },
      unbanIp: async (ip) => { db.prepare('DELETE FROM banned_ips WHERE ip=?').run(String(ip)); },
      clearAllIps: async () => { db.prepare('DELETE FROM banned_ips').run(); }
    },
    settings: {
      get: async (k) => {
        const row = db.prepare('SELECT value FROM ai_settings WHERE key=?').get(String(k));
        return row ? row.value : '';
      },
      set: async (k, v) => {
        db.prepare("INSERT INTO ai_settings (key, value, updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')").run(String(k), String(v ?? ''));
        return db.prepare('SELECT * FROM ai_settings WHERE key=?').get(String(k));
      }
    }
  };
}

function createDb() {
  if (POSTGRES_URL) return createPostgresAdapter(POSTGRES_URL);
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) return createSupabaseRestAdapter(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  return createSqliteAdapter();
}

module.exports = createDb();
