import { useEffect, useState } from 'react';
import {
  ActiveGuestSessionRow,
  AdminAuditEntry,
  DEFAULT_PLATFORM_SETTINGS,
  PlatformSettings,
  deleteTempScoreByAdmin,
  fetchActiveGuestSessions,
  fetchAdminAuditLogs,
  fetchPlatformSettings,
  savePlatformSettings,
  terminateGuestSessionByAdmin,
} from '../../lib/guestSession';
import { api, LeaderboardEntry } from '../../services';
import type { Game } from '../../types/game';

function formatElapsed(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function getSessionStatus(lastActivityIso: string, inactivityMinutes: number): 'Active' | 'Expiring' {
  const idleMs = Date.now() - new Date(lastActivityIso).getTime();
  return idleMs > inactivityMinutes * 60_000 * 0.7 ? 'Expiring' : 'Active';
}

export function LivePlayersPanel({ games, onChanged }: { games: Game[]; onChanged?: () => void }) {
  const [sessions, setSessions] = useState<ActiveGuestSessionRow[]>([]);
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [inactivityMins, setInactivityMins] = useState(30);
  const [search, setSearch] = useState('');
  const [gameFilter, setGameFilter] = useState('all');
  const [selectedSession, setSelectedSession] = useState<ActiveGuestSessionRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const [sessList, lbList, settings] = await Promise.all([
      fetchActiveGuestSessions(),
      api.getLeaderboard ? api.getLeaderboard('all', 200) : Promise.resolve([]),
      fetchPlatformSettings(),
    ]);
    setSessions(sessList);
    setScores(lbList);
    setInactivityMins(settings.inactivityMinutes);
  };

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const gameTitleMap = new Map(games.map((g) => [g.id, g.title]));

  const filtered = sessions.filter((s) => {
    const matchSearch = !search.trim() || s.publicDisplayId.toLowerCase().includes(search.toLowerCase());
    const matchGame = gameFilter === 'all' || s.currentGameId === gameFilter;
    return matchSearch && matchGame;
  });

  const handleTerminate = async (sess: ActiveGuestSessionRow) => {
    const ok = window.confirm(
      `Terminate session ${sess.publicDisplayId}? This immediately deletes the session and ALL of its temporary scores and leaderboard entries.`
    );
    if (!ok) return;
    setBusyId(sess.id);
    try {
      await terminateGuestSessionByAdmin(sess.id);
      if (selectedSession?.id === sess.id) setSelectedSession(null);
      await load();
      onChanged?.();
    } finally {
      setBusyId(null);
    }
  };

  const selectedScores = selectedSession
    ? scores.filter((sc) => sc.userId === selectedSession.id || sc.username === selectedSession.publicDisplayId)
    : [];

  return (
    <div className="admin-card">
      <div className="admin-card-header flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3>Live Players (Anonymous Guest Sessions)</h3>
          <p className="muted text-xs">Active temporary sessions only. No personal data or internal tokens are exposed.</p>
        </div>
        <button type="button" className="btn ghost sm" onClick={() => void load()}>
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mt-4 mb-4">
        <input
          type="search"
          className="field text-xs"
          style={{ maxWidth: 260 }}
          placeholder="Search by Guest ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field select-field text-xs"
          style={{ maxWidth: 220 }}
          value={gameFilter}
          onChange={(e) => setGameFilter(e.target.value)}
        >
          <option value="all">All Active Games</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-8 muted text-sm">
          No active guest sessions match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Guest ID</th>
                <th className="py-2.5 px-3">Current Game</th>
                <th className="py-2.5 px-3">Session Started</th>
                <th className="py-2.5 px-3">Duration</th>
                <th className="py-2.5 px-3">Last Activity</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const status = getSessionStatus(s.lastActivityAt, inactivityMins);
                return (
                  <tr key={s.id}>
                    <td className="py-2.5 px-3 font-mono font-bold">{s.publicDisplayId}</td>
                    <td className="py-2.5 px-3">
                      {s.currentGameId ? gameTitleMap.get(s.currentGameId) || s.currentGameId : <span className="muted">Browsing Portal</span>}
                    </td>
                    <td className="py-2.5 px-3 muted">{new Date(s.createdAt).toLocaleTimeString()}</td>
                    <td className="py-2.5 px-3">{formatElapsed(s.createdAt)}</td>
                    <td className="py-2.5 px-3 muted">{formatElapsed(s.lastActivityAt)} ago</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        className="btn ghost sm mr-1.5"
                        onClick={() => setSelectedSession(s)}
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        className="btn danger sm"
                        disabled={busyId === s.id}
                        onClick={() => void handleTerminate(s)}
                      >
                        {busyId === s.id ? 'Ending…' : 'Terminate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedSession && (
        <div className="mt-4 p-4 rounded-xl border border-[var(--line)] bg-[var(--bg)]">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-sm">Session Details: {selectedSession.publicDisplayId}</h4>
            <button type="button" className="btn ghost sm" onClick={() => setSelectedSession(null)}>
              Close
            </button>
          </div>
          <p className="text-xs muted mb-3">
            Started: {new Date(selectedSession.createdAt).toLocaleString()} · Expires: {new Date(selectedSession.expiresAt).toLocaleString()}
          </p>
          {selectedScores.length === 0 ? (
            <p className="text-xs muted">No temporary scores submitted in this session yet.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {selectedScores.map((sc) => (
                <li key={sc.id} className="flex items-center justify-between py-1 px-2 rounded bg-[var(--panel)] border border-[var(--line)]">
                  <span>{gameTitleMap.get(sc.gameId) || sc.gameId}</span>
                  <strong className="text-purple-300">{sc.score.toLocaleString()} pts</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function LiveLeaderboardPanel({ games, onChanged }: { games: Game[]; onChanged?: () => void }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [gameFilter, setGameFilter] = useState('all');

  const load = async () => {
    const list = api.getLeaderboard ? await api.getLeaderboard(gameFilter, 100) : [];
    setEntries(list);
  };

  useEffect(() => {
    void load();
  }, [gameFilter]);

  const gameTitleMap = new Map(games.map((g) => [g.id, g.title]));

  const handleRemoveScore = async (entry: LeaderboardEntry) => {
    const ok = window.confirm(`Remove invalid temporary score (${entry.score.toLocaleString()} pts) for ${entry.displayName}?`);
    if (!ok) return;
    await deleteTempScoreByAdmin(entry.id);
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    onChanged?.();
  };

  return (
    <div className="admin-card">
      <div className="admin-card-header flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3>Live Temporary Leaderboard Moderation</h3>
          <p className="muted text-xs">Shows active guest players only. Historical rankings are never retained.</p>
        </div>
        <select
          className="field select-field text-xs"
          style={{ maxWidth: 220 }}
          value={gameFilter}
          onChange={(e) => setGameFilter(e.target.value)}
        >
          <option value="all">Global Rankings (All Games)</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-8 muted text-sm">No active temporary leaderboard entries.</div>
      ) : (
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Guest ID</th>
                <th className="py-2.5 px-3">Game</th>
                <th className="py-2.5 px-3 text-right">Score</th>
                <th className="py-2.5 px-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, idx) => (
                <tr key={entry.id}>
                  <td className="py-2.5 px-3 font-bold">#{idx + 1}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold">{entry.displayName}</td>
                  <td className="py-2.5 px-3">{gameTitleMap.get(entry.gameId) || entry.gameId}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-purple-300">{entry.score.toLocaleString()} pts</td>
                  <td className="py-2.5 px-3 text-right">
                    <button type="button" className="btn danger sm" onClick={() => void handleRemoveScore(entry)}>
                      Remove Score
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PlatformSettingsPanel() {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    void fetchPlatformSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const next = await savePlatformSettings(settings);
      setSettings(next);
      setSavedMsg('Platform settings saved and enforced.');
      window.setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="admin-card">
      <div className="admin-card-header">
        <div>
          <h3>Guest Session & Platform Settings</h3>
          <p className="muted text-xs">Configure temporary session timeouts, heartbeat frequency, and score rate limits.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className="text-xs font-semibold block mb-1">Guest Inactivity Timeout (minutes)</label>
          <input
            type="number"
            min={1}
            max={240}
            className="field text-xs"
            value={settings.inactivityMinutes}
            onChange={(e) => setSettings((s) => ({ ...s, inactivityMinutes: Number(e.target.value) }))}
          />
        </div>
        <div>
          <label className="text-xs font-semibold block mb-1">Max Session Duration (hours)</label>
          <input
            type="number"
            min={1}
            max={48}
            className="field text-xs"
            value={settings.maxSessionHours}
            onChange={(e) => setSettings((s) => ({ ...s, maxSessionHours: Number(e.target.value) }))}
          />
        </div>
        <div>
          <label className="text-xs font-semibold block mb-1">Heartbeat Interval (seconds)</label>
          <input
            type="number"
            min={15}
            max={300}
            className="field text-xs"
            value={settings.heartbeatSeconds}
            onChange={(e) => setSettings((s) => ({ ...s, heartbeatSeconds: Number(e.target.value) }))}
          />
        </div>
        <div>
          <label className="text-xs font-semibold block mb-1">Leaderboard Refresh Interval (seconds)</label>
          <input
            type="number"
            min={5}
            max={120}
            className="field text-xs"
            value={settings.leaderboardRefreshSeconds}
            onChange={(e) => setSettings((s) => ({ ...s, leaderboardRefreshSeconds: Number(e.target.value) }))}
          />
        </div>
        <div>
          <label className="text-xs font-semibold block mb-1">Max Score Submissions / Minute</label>
          <input
            type="number"
            min={5}
            max={240}
            className="field text-xs"
            value={settings.maxScoresPerMinute}
            onChange={(e) => setSettings((s) => ({ ...s, maxScoresPerMinute: Number(e.target.value) }))}
          />
        </div>
        <label className="flex items-center gap-2.5 text-xs font-semibold mt-5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoCleanupEnabled}
            onChange={(e) => setSettings((s) => ({ ...s, autoCleanupEnabled: e.target.checked }))}
          />
          <span>Enable automatic expired guest session cleanup</span>
        </label>
      </div>

      <div className="flex items-center gap-3 mt-5">
        <button type="submit" className="btn primary sm" disabled={saving}>
          {saving ? 'Saving…' : 'Save Platform Settings'}
        </button>
        {savedMsg && <span className="text-xs font-semibold text-emerald-500">{savedMsg}</span>}
      </div>
    </form>
  );
}

export function AdminAuditPanel() {
  const [logs, setLogs] = useState<AdminAuditEntry[]>([]);

  useEffect(() => {
    void fetchAdminAuditLogs().then(setLogs);
  }, []);

  return (
    <div className="admin-card">
      <div className="admin-card-header flex items-center justify-between">
        <div>
          <h3>Admin Security Audit Log</h3>
          <p className="muted text-xs">Tracks administrative actions without retaining deleted player scores or Guest IDs.</p>
        </div>
        <button type="button" className="btn ghost sm" onClick={() => void fetchAdminAuditLogs().then(setLogs)}>
          Refresh
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-8 muted text-sm">No administrative audit entries recorded yet.</div>
      ) : (
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th className="py-2 px-3">Timestamp</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Summary</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2 px-3 muted whitespace-nowrap">{new Date(entry.createdAt).toLocaleString()}</td>
                  <td className="py-2 px-3 font-mono font-semibold">{entry.action}</td>
                  <td className="py-2 px-3">{entry.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
