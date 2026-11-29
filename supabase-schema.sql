-- ehoser+ Production Schema for Supabase Postgres
-- Zero demo accounts, zero seeded fake data, multi-user isolation with RLS enabled.

CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Mitglied',
  tier TEXT NOT NULL DEFAULT 'ehoser+ Standard',
  status_text TEXT NOT NULL DEFAULT 'Online',
  two_fa_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  birthday TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  email_alerts_security BOOLEAN NOT NULL DEFAULT TRUE,
  email_alerts_messages BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verification_code TEXT NOT NULL DEFAULT '',
  email_verification_expires BIGINT NOT NULL DEFAULT 0,
  gender TEXT NOT NULL DEFAULT '',
  labs_bots_waitlist BOOLEAN NOT NULL DEFAULT FALSE,
  lgbtqia_perks BOOLEAN NOT NULL DEFAULT FALSE,
  attraction_note TEXT NOT NULL DEFAULT '',
  active_theme TEXT NOT NULL DEFAULT 'golden',
  account_type TEXT NOT NULL DEFAULT 'standard',
  unlocked_themes TEXT NOT NULL DEFAULT '[]',
  coins INTEGER NOT NULL DEFAULT 15,
  owned_games TEXT NOT NULL DEFAULT '[]',
  parent_pin_hash TEXT NOT NULL DEFAULT '',
  parent_max_usk INTEGER NOT NULL DEFAULT 12,
  parent_daily_limit_min INTEGER NOT NULL DEFAULT 120,
  parent_block_shooters BOOLEAN NOT NULL DEFAULT TRUE,
  parent_chat_strict BOOLEAN NOT NULL DEFAULT TRUE,
  parent_email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS users_username_lower_idx ON public.users (lower(username));
CREATE INDEX IF NOT EXISTS users_email_lower_idx ON public.users (lower(email));

CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Web',
  ip TEXT NOT NULL DEFAULT '',
  last_active TEXT NOT NULL DEFAULT 'Gerade aktiv',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON public.sessions (user_id);

CREATE TABLE IF NOT EXISTS public.backup_codes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS backup_codes_user_id_idx ON public.backup_codes (user_id);

CREATE TABLE IF NOT EXISTS public.password_resets (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'email',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON public.password_resets (user_id);

CREATE TABLE IF NOT EXISTS public.chat_threads (
  id TEXT PRIMARY KEY,
  owner_user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'direct',
  badge TEXT NOT NULL DEFAULT 'Direct E2EE',
  subtitle TEXT NOT NULL DEFAULT '',
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  encryption_key TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_threads_owner_idx ON public.chat_threads (owner_user_id);

CREATE TABLE IF NOT EXISTS public.chat_thread_members (
  thread_id TEXT NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (thread_id, user_id)
);
CREATE INDEX IF NOT EXISTS chat_thread_members_user_idx ON public.chat_thread_members (user_id);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id BIGSERIAL PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender_user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
  sender TEXT NOT NULL,
  sender_role TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  code_snippet TEXT NOT NULL DEFAULT '',
  code_filename TEXT NOT NULL DEFAULT '',
  voice_duration TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_messages_thread_id_idx ON public.chat_messages (thread_id, id);

CREATE TABLE IF NOT EXISTS public.call_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  contact TEXT NOT NULL,
  direction TEXT NOT NULL,
  duration TEXT NOT NULL,
  quality TEXT NOT NULL DEFAULT 'Opus HD 96kHz',
  missed BOOLEAN NOT NULL DEFAULT FALSE,
  badge TEXT NOT NULL DEFAULT 'call',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS call_logs_user_id_idx ON public.call_logs (user_id);

CREATE TABLE IF NOT EXISTS public.call_favorites (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  handle TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'person',
  status TEXT NOT NULL DEFAULT 'online'
);
CREATE INDEX IF NOT EXISTS call_favorites_user_id_idx ON public.call_favorites (user_id);

CREATE TABLE IF NOT EXISTS public.video_messages (
  id BIGSERIAL PRIMARY KEY,
  room_id TEXT NOT NULL DEFAULT 'default',
  user_id BIGINT REFERENCES public.users(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS video_messages_room_user_idx ON public.video_messages (room_id, user_id);

CREATE TABLE IF NOT EXISTS public.video_notes (
  room_id TEXT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  summary TEXT NOT NULL DEFAULT '',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.dev_projects (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  env TEXT NOT NULL DEFAULT 'Production',
  version TEXT NOT NULL DEFAULT 'v1.0.0',
  description TEXT NOT NULL DEFAULT '',
  endpoint_label TEXT NOT NULL DEFAULT 'Webhook URL',
  endpoint_url TEXT NOT NULL DEFAULT '',
  metric_label TEXT NOT NULL DEFAULT 'Requests',
  metric_value TEXT NOT NULL DEFAULT '0 req/min',
  uptime TEXT NOT NULL DEFAULT 'Uptime: 100%',
  icon TEXT NOT NULL DEFAULT 'deployed_code',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS dev_projects_user_id_idx ON public.dev_projects (user_id);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES public.dev_projects(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  key_value TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'all',
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  requests_used INTEGER NOT NULL DEFAULT 0,
  requests_limit INTEGER NOT NULL DEFAULT 100000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS api_keys_user_id_idx ON public.api_keys (user_id);

CREATE TABLE IF NOT EXISTS public.dev_webhooks (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  events_json TEXT NOT NULL DEFAULT '[]',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS dev_webhooks_user_id_idx ON public.dev_webhooks (user_id);

CREATE TABLE IF NOT EXISTS public.dev_events (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status_code TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  event_name TEXT NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS dev_events_user_id_idx ON public.dev_events (user_id);

CREATE TABLE IF NOT EXISTS public.app_notes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS app_notes_user_id_idx ON public.app_notes (user_id);

CREATE TABLE IF NOT EXISTS public.app_todos (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'normal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS app_todos_user_id_idx ON public.app_todos (user_id);

CREATE TABLE IF NOT EXISTS public.app_sites (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  accent TEXT NOT NULL DEFAULT '#f59e0b',
  html_content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS app_sites_user_id_idx ON public.app_sites (user_id);

CREATE TABLE IF NOT EXISTS public.rtc_signals (
  id BIGSERIAL PRIMARY KEY,
  call_id TEXT NOT NULL,
  room_id TEXT NOT NULL DEFAULT '',
  from_user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  to_user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'audio',
  signal_type TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  consumed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS rtc_signals_to_user_idx ON public.rtc_signals (to_user_id, id);
CREATE INDEX IF NOT EXISTS rtc_signals_call_id_idx ON public.rtc_signals (call_id, id);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_thread_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dev_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dev_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dev_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rtc_signals ENABLE ROW LEVEL SECURITY;
