import { supabase, isSupabaseConfigured } from './supabase';

export const GUEST_CONFIG = {
  heartbeatIntervalMs: 60_000, // 60 seconds
  inactivityTimeoutMs: 30 * 60_000, // 30 minutes
  maxSessionDurationMs: 12 * 60 * 60_000, // 12 hours
  inactivityMinutes: 30,
  ttlHours: 12,
};

export interface GuestSessionState {
  id: string;
  publicDisplayId: string;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  isActive: boolean;
  cloudSynced: boolean;
}

const SESSION_META_KEY = 'nova.guest.meta';
const SESSION_TOKEN_KEY = 'nova.guest.cred'; // Stored in sessionStorage only (never localStorage)
const SESSION_SCORES_KEY = 'nova.guest.temp_scores';

function randomHex(byteLen: number): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generatePublicGuestId(): string {
  return `NOVA-PLAYER-${randomHex(2).toUpperCase()}`;
}

function readStoredMeta(): GuestSessionState | null {
  try {
    const raw = sessionStorage.getItem(SESSION_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSessionState;
    if (!parsed?.publicDisplayId || !parsed?.expiresAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredMeta(meta: GuestSessionState) {
  try {
    sessionStorage.setItem(SESSION_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

export function isSessionExpired(meta: GuestSessionState | null): boolean {
  if (!meta || !meta.isActive) return true;
  const now = Date.now();
  const expiresAt = new Date(meta.expiresAt).getTime();
  const lastActive = new Date(meta.lastActivityAt).getTime();
  if (!Number.isFinite(expiresAt) || now >= expiresAt) return true;
  if (!Number.isFinite(lastActive) || now - lastActive >= GUEST_CONFIG.inactivityTimeoutMs) return true;
  return false;
}

export function getActiveGuestMeta(): GuestSessionState | null {
  const meta = readStoredMeta();
  if (isSessionExpired(meta)) return null;
  return meta;
}

export function getActiveGuestToken(): string | null {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getActiveGuestTokenHash(): Promise<string | null> {
  const token = getActiveGuestToken();
  if (!token) return null;
  return sha256Hex(token);
}

/**
 * Initialize or resume the current browser session's temporary anonymous guest identity.
 * Never creates a new session on page navigation or refresh while active.
 */
export async function initOrResumeGuestSession(): Promise<GuestSessionState> {
  const existing = readStoredMeta();
  const existingToken = getActiveGuestToken();

  if (existing && existingToken && !isSessionExpired(existing)) {
    const updated: GuestSessionState = {
      ...existing,
      lastActivityAt: new Date().toISOString(),
    };
    saveStoredMeta(updated);

    // Best-effort cloud heartbeat check
    if (isSupabaseConfigured && supabase) {
      try {
        const tokenHash = await sha256Hex(existingToken);
        const { data, error } = await supabase.rpc('heartbeat_guest_session', {
          p_token_hash: tokenHash,
          p_inactivity_minutes: GUEST_CONFIG.inactivityMinutes,
        });
        const row = Array.isArray(data) ? data[0] : data;
        if (!error && row) {
          const synced: GuestSessionState = {
            id: row.id,
            publicDisplayId: row.public_display_id,
            createdAt: existing.createdAt,
            lastActivityAt: row.last_activity_at,
            expiresAt: row.expires_at,
            isActive: true,
            cloudSynced: true,
          };
          saveStoredMeta(synced);
          return synced;
        }
        // If RPC exists and returned no active row, fall through to create a fresh guest session
        if (!error && !row) {
          clearLocalGuestSession();
        } else {
          return updated;
        }
      } catch {
        return updated;
      }
    } else {
      return updated;
    }
  }

  // Create fresh cryptographically random guest session
  clearLocalGuestSession();
  const rawToken = randomHex(32);
  const publicDisplayId = generatePublicGuestId();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + GUEST_CONFIG.maxSessionDurationMs);

  let sessionState: GuestSessionState = {
    id: `guest-${randomHex(8)}`,
    publicDisplayId,
    createdAt: now.toISOString(),
    lastActivityAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    isActive: true,
    cloudSynced: false,
  };

  try {
    sessionStorage.setItem(SESSION_TOKEN_KEY, rawToken);
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const tokenHash = await sha256Hex(rawToken);
      const { data, error } = await supabase.rpc('create_guest_session', {
        p_token_hash: tokenHash,
        p_public_display_id: publicDisplayId,
        p_ttl_hours: GUEST_CONFIG.ttlHours,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row) {
        sessionState = {
          id: row.id,
          publicDisplayId: row.public_display_id,
          createdAt: row.created_at,
          lastActivityAt: row.last_activity_at,
          expiresAt: row.expires_at,
          isActive: true,
          cloudSynced: true,
        };
      }
    } catch {
      // Migration not applied yet — stay seamlessly active in temporary session mode
    }
  }

  saveStoredMeta(sessionState);
  return sessionState;
}

export async function sendGuestHeartbeat(): Promise<GuestSessionState | null> {
  const meta = readStoredMeta();
  const token = getActiveGuestToken();
  if (!meta || !token || isSessionExpired(meta)) {
    return initOrResumeGuestSession();
  }

  const next: GuestSessionState = {
    ...meta,
    lastActivityAt: new Date().toISOString(),
  };
  saveStoredMeta(next);

  if (isSupabaseConfigured && supabase && meta.cloudSynced) {
    try {
      const tokenHash = await sha256Hex(token);
      const { data, error } = await supabase.rpc('heartbeat_guest_session', {
        p_token_hash: tokenHash,
        p_inactivity_minutes: GUEST_CONFIG.inactivityMinutes,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row) {
        const synced: GuestSessionState = {
          ...next,
          lastActivityAt: row.last_activity_at,
          expiresAt: row.expires_at,
          isActive: true,
          cloudSynced: true,
        };
        saveStoredMeta(synced);
        return synced;
      }
      if (!error && !row) {
        // Session expired server-side; issue fresh Guest ID
        return initOrResumeGuestSession();
      }
    } catch {
      // Ignore transient network failures
    }
  }

  return next;
}

export function clearLocalGuestSession() {
  try {
    sessionStorage.removeItem(SESSION_META_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_SCORES_KEY);
  } catch {
    // ignore
  }
}

export interface TempSessionScore {
  id: string;
  guestSessionId: string;
  publicDisplayId: string;
  gameId: string;
  score: number;
  sessionDurationSec: number;
  createdAt: string;
}

export function getSessionTempScores(): Record<string, TempSessionScore> {
  try {
    const raw = sessionStorage.getItem(SESSION_SCORES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function submitGuestScoreToSession(
  gameId: string,
  score: number,
  durationSec = 0
): Promise<{ ok: boolean; cloudSynced: boolean }> {
  const cleanScore = Math.floor(score);
  if (!Number.isFinite(cleanScore) || cleanScore <= 0) {
    return { ok: false, cloudSynced: false };
  }

  let meta = getActiveGuestMeta();
  if (!meta) {
    meta = await initOrResumeGuestSession();
  }

  const cleanGame = gameId.toLowerCase().trim();
  const normalizedGame = cleanGame === 'sample' || cleanGame === 'cybersurge' ? 'cyber-surge' : cleanGame;

  // Store session-local best immediately so UI is responsive
  const existing = getSessionTempScores();
  const prev = existing[normalizedGame];
  if (!prev || cleanScore >= prev.score) {
    existing[normalizedGame] = {
      id: `tmp-${normalizedGame}`,
      guestSessionId: meta.id,
      publicDisplayId: meta.publicDisplayId,
      gameId: normalizedGame,
      score: cleanScore,
      sessionDurationSec: Math.max(0, Math.floor(durationSec)),
      createdAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem(SESSION_SCORES_KEY, JSON.stringify(existing));
    } catch {
      // ignore
    }
  }

  // Update lastActivityAt
  saveStoredMeta({ ...meta, lastActivityAt: new Date().toISOString() });

  // Submit validated score to Supabase RPC if active
  let cloudSynced = false;
  if (isSupabaseConfigured && supabase) {
    const tokenHash = await getActiveGuestTokenHash();
    if (tokenHash) {
      try {
        const { data, error } = await supabase.rpc('submit_guest_score', {
          p_token_hash: tokenHash,
          p_game_id: normalizedGame,
          p_score: cleanScore,
          p_duration_sec: Math.max(0, Math.floor(durationSec)),
        });
        if (!error && data === true) {
          cloudSynced = true;
        }
      } catch {
        // Fallback when migration SQL not applied yet
      }
    }
  }

  return { ok: true, cloudSynced };
}

/**
 * Best-effort departure cleanup using sendBeacon when tab/browser closes.
 * Note: sessionStorage stays alive on reload, so we only beacon-end when
 * navigation is NOT a reload if supported; backend expiration handles all remaining cases.
 */
export function registerDepartureCleanup() {
  const onPageHide = (e: PageTransitionEvent) => {
    if (e.persisted) return; // BFCache navigation, session stays active
    const meta = readStoredMeta();
    const token = getActiveGuestToken();
    if (!meta || !token || !meta.cloudSynced) return;

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    // Best-effort hash + sendBeacon to end_guest_session RPC
    // Note: keep backend inactivity cleanup as the authoritative safety net
    void sha256Hex(token).then((tokenHash) => {
      try {
        const endpoint = `${supabaseUrl}/rest/v1/rpc/end_guest_session?apikey=${encodeURIComponent(supabaseKey)}`;
        const blob = new Blob([JSON.stringify({ p_token_hash: tokenHash })], {
          type: 'application/json',
        });
        navigator.sendBeacon(endpoint, blob);
      } catch {
        // ignore
      }
    });
  };

  window.addEventListener('pagehide', onPageHide);
  return () => window.removeEventListener('pagehide', onPageHide);
}

// ============================================================================
// Admin Monitoring, Platform Settings & Security Audit Helpers
// ============================================================================

export interface ActiveGuestSessionRow {
  id: string;
  publicDisplayId: string;
  currentGameId: string | null;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  isActive: boolean;
}

export interface PlatformSettings {
  inactivityMinutes: number;
  maxSessionHours: number;
  heartbeatSeconds: number;
  leaderboardRefreshSeconds: number;
  maxScoresPerMinute: number;
  autoCleanupEnabled: boolean;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  inactivityMinutes: 30,
  maxSessionHours: 12,
  heartbeatSeconds: 60,
  leaderboardRefreshSeconds: 15,
  maxScoresPerMinute: 30,
  autoCleanupEnabled: true,
};

export interface AdminAuditEntry {
  id: string;
  action: string;
  summary: string;
  createdAt: string;
}

const LOCAL_AUDIT_KEY = 'nova.admin.audit_local';
const LOCAL_SETTINGS_KEY = 'nova.platform.settings_local';

export async function fetchActiveGuestSessions(): Promise<ActiveGuestSessionRow[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('guest_sessions')
        .select('id, public_display_id, current_game_id, created_at, last_activity_at, expires_at, is_active')
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .order('last_activity_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        return data.map((row: any) => ({
          id: row.id,
          publicDisplayId: row.public_display_id,
          currentGameId: row.current_game_id || null,
          createdAt: row.created_at,
          lastActivityAt: row.last_activity_at,
          expiresAt: row.expires_at,
          isActive: !!row.is_active,
        }));
      }
    } catch {
      // Fallback to active local session if migration not applied yet
    }
  }

  const localMeta = getActiveGuestMeta();
  if (!localMeta) return [];
  return [
    {
      id: localMeta.id,
      publicDisplayId: localMeta.publicDisplayId,
      currentGameId: null,
      createdAt: localMeta.createdAt,
      lastActivityAt: localMeta.lastActivityAt,
      expiresAt: localMeta.expiresAt,
      isActive: localMeta.isActive,
    },
  ];
}

export async function terminateGuestSessionByAdmin(sessionId: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('admin_terminate_guest_session', {
        p_session_id: sessionId,
      });
      if (!error) return Boolean(data);
    } catch {
      // fall through
    }
  }
  const localMeta = getActiveGuestMeta();
  if (localMeta && localMeta.id === sessionId) {
    clearLocalGuestSession();
    await logAdminAction('session_terminate', 'Terminated active temporary guest session and cleared scores.');
    return true;
  }
  return false;
}

export async function deleteTempScoreByAdmin(scoreId: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('admin_delete_temp_score', {
        p_score_id: scoreId,
      });
      if (!error) return Boolean(data);
    } catch {
      // fall through
    }
  }
  await logAdminAction('score_moderate', 'Removed an invalid or suspicious temporary leaderboard score.');
  return true;
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (!error && data) {
        return {
          inactivityMinutes: Number(data.inactivity_minutes) || 30,
          maxSessionHours: Number(data.max_session_hours) || 12,
          heartbeatSeconds: Number(data.heartbeat_seconds) || 60,
          leaderboardRefreshSeconds: Number(data.leaderboard_refresh_seconds) || 15,
          maxScoresPerMinute: Number(data.max_scores_per_minute) || 30,
          autoCleanupEnabled: data.auto_cleanup_enabled !== false,
        };
      }
    } catch {
      // fallback
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_PLATFORM_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_PLATFORM_SETTINGS };
}

export async function savePlatformSettings(next: PlatformSettings): Promise<PlatformSettings> {
  const sanitized: PlatformSettings = {
    inactivityMinutes: Math.max(1, Math.min(240, Math.round(next.inactivityMinutes))),
    maxSessionHours: Math.max(1, Math.min(48, Math.round(next.maxSessionHours))),
    heartbeatSeconds: Math.max(15, Math.min(300, Math.round(next.heartbeatSeconds))),
    leaderboardRefreshSeconds: Math.max(5, Math.min(120, Math.round(next.leaderboardRefreshSeconds))),
    maxScoresPerMinute: Math.max(5, Math.min(240, Math.round(next.maxScoresPerMinute))),
    autoCleanupEnabled: Boolean(next.autoCleanupEnabled),
  };

  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('platform_settings').upsert({
        id: 1,
        inactivity_minutes: sanitized.inactivityMinutes,
        max_session_hours: sanitized.maxSessionHours,
        heartbeat_seconds: sanitized.heartbeatSeconds,
        leaderboard_refresh_seconds: sanitized.leaderboardRefreshSeconds,
        max_scores_per_minute: sanitized.maxScoresPerMinute,
        auto_cleanup_enabled: sanitized.autoCleanupEnabled,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // fallback saved locally
    }
  }

  await logAdminAction('settings_update', 'Updated anonymous guest session and platform settings.');
  return sanitized;
}

export async function logAdminAction(action: string, summary: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { error } = await supabase.from('admin_audit_logs').insert({
          admin_user_id: userData.user.id,
          action,
          summary,
        });
        if (!error) return;
      }
    } catch {
      // fall back to local audit list
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_AUDIT_KEY);
    const list: AdminAuditEntry[] = raw ? JSON.parse(raw) : [];
    list.unshift({
      id: `aud-${Date.now()}`,
      action,
      summary,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore
  }
}

export async function fetchAdminAuditLogs(): Promise<AdminAuditEntry[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .select('id, action, summary, created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && Array.isArray(data)) {
        return data.map((row: any) => ({
          id: row.id,
          action: row.action,
          summary: row.summary,
          createdAt: row.created_at,
        }));
      }
    } catch {
      // fallback
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_AUDIT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
