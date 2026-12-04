import { useEffect, useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services';
import { normalizeGameId } from '../services/localService';
import { LeaderboardEntry } from '../services/types';
import { Game } from '../types/game';
import { useApp } from '../store';
import { realtime } from '../lib/realtime';
import { PlatformIcons } from '../components/Icons';
import Art from '../components/Art';
import AdvertisementSlot from '../components/ads/AdvertisementSlot';

export default function Leaderboards() {
  const { gameId } = useParams<{ gameId?: string }>();
  const { user } = useApp();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<string>(gameId || 'all');
  const [dimFilter, setDimFilter] = useState<'all' | '2d' | '3d'>('all');
  const [timeframe, setTimeframe] = useState<'all' | 'month' | 'week' | 'today'>('all');
  const [loading, setLoading] = useState(true);
  const [liveAlert, setLiveAlert] = useState<string | null>(null);

  // Sync route param with state
  useEffect(() => {
    if (gameId) {
      setSelectedGameId(gameId);
    }
  }, [gameId]);

  useEffect(() => {
    // Load published games for the filter dropdown
    api.getGames().then(setGames);
  }, []);

  const loadLeaderboard = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      if (api.getLeaderboard) {
        const targetClean = normalizeGameId(selectedGameId);
        const data = await api.getLeaderboard(targetClean, 100);
        setEntries(data);
      }
    } catch (err) {
      console.error('[Leaderboards] Failed to load scores:', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard(true);
  }, [selectedGameId]);

  // Map games by id for rapid metadata lookup
  const gameMap = useMemo(() => {
    const map = new Map<string, Game>();
    games.forEach((g) => {
      map.set(g.id, g);
      map.set(normalizeGameId(g.id), g);
      if (g.id === 'cyber-surge') {
        map.set('sample', g);
        map.set('cybersurge', g);
      }
    });
    return map;
  }, [games]);

  const activeGame = selectedGameId !== 'all' ? gameMap.get(normalizeGameId(selectedGameId)) : null;

  // Real-time listener: silently refreshes rankings & displays live ticker when any score arrives
  useEffect(() => {
    const unsub = realtime.onScore((scoreData) => {
      loadLeaderboard(false);
      const rawGameId = scoreData.gameId || scoreData.game_id || '';
      const cleanGId = normalizeGameId(rawGameId);
      const g = gameMap.get(cleanGId);
      const gameTitle = g ? g.title : (scoreData.gameTitle || cleanGId || 'a game');
      const playerName = scoreData.displayName || scoreData.username || 'A player';
      const val = Number(scoreData.score || 0);
      if (val > 0) {
        setLiveAlert(`LIVE SCORE: ${playerName} just posted ${val.toLocaleString()} pts on ${gameTitle}!`);
        setTimeout(() => setLiveAlert(null), 4500);
      }
    });
    return unsub;
  }, [selectedGameId, gameMap]);

  // Filter entries by Dimension & Timeframe
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const cleanGId = normalizeGameId(entry.gameId);
      const g = gameMap.get(cleanGId);

      // Dimension filter
      if (dimFilter !== 'all' && g && g.gameType !== dimFilter) {
        return false;
      }

      // Timeframe filter
      if (timeframe !== 'all') {
        const created = new Date(entry.createdAt).getTime();
        const now = Date.now();
        if (timeframe === 'today' && now - created > 86400000) return false;
        if (timeframe === 'week' && now - created > 86400000 * 7) return false;
        if (timeframe === 'month' && now - created > 86400000 * 30) return false;
      }

      return true;
    });
  }, [entries, dimFilter, timeframe, gameMap]);

  // Top 3 Podium
  const top1 = filteredEntries[0];
  const top2 = filteredEntries[1];
  const top3 = filteredEntries[2];

  // User rank detection
  const userRankEntry = useMemo(() => {
    if (!user) return null;
    const idx = filteredEntries.findIndex((e) => e.userId === user.id || e.username === user.username);
    if (idx !== -1) {
      return { rank: idx + 1, entry: filteredEntries[idx] };
    }
    return null;
  }, [user, filteredEntries]);

  const formatDuration = (sec?: number) => {
    if (!sec) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return 'Recent';
    }
  };

  return (
    <div className="leaderboards-container">
      {/* Top Banner Advertisement */}
      <AdvertisementSlot placement="top_banner" className="mb-6" />

      {/* Header Banner */}
      <div className="leaderboards-header">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-amber-400">{PlatformIcons.trophy}</span>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              COMMUNITY COMPETITIVE HALL OF FAME
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {activeGame ? `${activeGame.title} Leaderboard` : 'Global Leaderboards'}
          </h1>
          <p className="muted text-sm mt-1">
            {activeGame
              ? `Individual game rankings for ${activeGame.title}. Verified high scores only.`
              : 'Real-time verified high scores across all official arcade and indie titles.'}
          </p>
        </div>

        {user && (
          <div className="user-score-highlight">
            <div className="text-xs muted">Competitor Profile</div>
            <div className="font-bold text-sm text-[var(--accent-light)]">{user.displayName || user.username}</div>
            {userRankEntry && (
              <div className="text-[11px] text-amber-300 font-semibold mt-0.5">
                Current Rank: #{userRankEntry.rank}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Individual Game Focus Card */}
      {activeGame && (
        <div className="game-leaderboard-hero-strip mb-6">
          <div className="game-hero-strip-thumb">
            <Art game={activeGame} />
          </div>
          <div className="game-hero-strip-info">
            <div className="flex items-center gap-2">
              <span className="badge-pill badge-2d">{activeGame.gameType.toUpperCase()}</span>
              <span className="badge-pill badge-engine">{activeGame.engine}</span>
              <span className="text-xs text-slate-400">
                Strategy: {activeGame.rankingStrategy === 'lower_time_is_better' ? 'Fastest Completion Time' : 'Highest Score Wins'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1">{activeGame.title}</h2>
            <p className="text-xs text-slate-300 line-clamp-1">{activeGame.desc}</p>
          </div>
          <div className="game-hero-strip-action">
            <Link to={`/game/${activeGame.id}/play`} className="btn primary sm">
              Play Game →
            </Link>
          </div>
        </div>
      )}

      {/* Live Real-time Broadcast Banner */}
      {liveAlert && (
        <div className="admin-toast-banner" style={{ background: 'rgba(124, 58, 237, 0.2)', borderColor: '#a78bfa', color: '#e9d5ff' }}>
          {liveAlert}
        </div>
      )}

      {/* Podium for Top Players */}
      {filteredEntries.length > 0 && (
        <div
          className="podium-grid"
          style={!top2 && !top3 ? { gridTemplateColumns: 'minmax(260px, 360px)', justifyContent: 'center' } : undefined}
        >
          {/* Silver #2 */}
          {top2 && (
            <div className="podium-card podium-silver">
              <div className="podium-rank-badge">{PlatformIcons.medal} 2nd Place</div>
              <div className="podium-avatar">
                {top2.displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="podium-name">{top2.displayName}</div>
              <div className="podium-game text-xs muted">{gameMap.get(normalizeGameId(top2.gameId))?.title || top2.gameTitle || top2.gameId}</div>
              <div className="podium-score">{top2.score.toLocaleString()} pts</div>
            </div>
          )}

          {/* Gold #1 */}
          <div className="podium-card podium-gold">
            <div className="podium-crown">{PlatformIcons.crown}</div>
            <div className="podium-rank-badge">{PlatformIcons.medal} Champion (1st)</div>
            <div className="podium-avatar podium-avatar-gold">
              {top1.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="podium-name font-bold">{top1.displayName}</div>
            <div className="podium-game text-xs text-amber-200">{gameMap.get(normalizeGameId(top1.gameId))?.title || top1.gameTitle || top1.gameId}</div>
            <div className="podium-score podium-score-gold">{top1.score.toLocaleString()} pts</div>
          </div>

          {/* Bronze #3 */}
          {top3 && (
            <div className="podium-card podium-bronze">
              <div className="podium-rank-badge">{PlatformIcons.medal} 3rd Place</div>
              <div className="podium-avatar">
                {top3.displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="podium-name">{top3.displayName}</div>
              <div className="podium-game text-xs muted">{gameMap.get(normalizeGameId(top3.gameId))?.title || top3.gameTitle || top3.gameId}</div>
              <div className="podium-score">{top3.score.toLocaleString()} pts</div>
            </div>
          )}
        </div>
      )}

      {/* Leaderboard Toolbar & Filters */}
      <div className="leaderboard-toolbar">
        {/* Game Filter Dropdown */}
        <div className="filter-select-wrap">
          <label className="text-xs muted font-semibold block mb-1">Select Game</label>
          <select
            className="field select-field"
            value={selectedGameId}
            onChange={(e) => setSelectedGameId(e.target.value)}
          >
            <option value="all">All Games (Combined)</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.gameType.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        {/* Dimension Filter */}
        <div className="filter-select-wrap">
          <label className="text-xs muted font-semibold block mb-1">Dimension</label>
          <div className="ratio-selector">
            <button
              className={`ratio-btn ${dimFilter === 'all' ? 'active' : ''}`}
              onClick={() => setDimFilter('all')}
            >
              All
            </button>
            <button
              className={`ratio-btn ${dimFilter === '3d' ? 'active' : ''}`}
              onClick={() => setDimFilter('3d')}
            >
              3D WebGL
            </button>
            <button
              className={`ratio-btn ${dimFilter === '2d' ? 'active' : ''}`}
              onClick={() => setDimFilter('2d')}
            >
              2D Canvas
            </button>
          </div>
        </div>

        {/* Timeframe Filter */}
        <div className="filter-select-wrap">
          <label className="text-xs muted font-semibold block mb-1">Timeframe</label>
          <div className="ratio-selector">
            <button
              className={`ratio-btn ${timeframe === 'all' ? 'active' : ''}`}
              onClick={() => setTimeframe('all')}
            >
              All Time
            </button>
            <button
              className={`ratio-btn ${timeframe === 'month' ? 'active' : ''}`}
              onClick={() => setTimeframe('month')}
            >
              Month
            </button>
            <button
              className={`ratio-btn ${timeframe === 'week' ? 'active' : ''}`}
              onClick={() => setTimeframe('week')}
            >
              Week
            </button>
            <button
              className={`ratio-btn ${timeframe === 'today' ? 'active' : ''}`}
              onClick={() => setTimeframe('today')}
            >
              Today
            </button>
          </div>
        </div>
      </div>

      {/* Main Leaderboard Table */}
      <div className="admin-table-card">
        {loading ? (
          <div className="p-12 text-center muted text-sm">Loading rankings…</div>
        ) : filteredEntries.length === 0 ? (
          <div className="empty-state p-12 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-[rgba(124,58,237,0.12)] border border-[rgba(124,58,237,0.25)] flex items-center justify-center mb-4 text-[var(--accent-light)]">
              {PlatformIcons.trophy}
            </div>
            <h3 className="text-lg font-bold text-[var(--text)] mb-1">No Scores Recorded Yet</h3>
            <p className="muted text-sm max-w-md mb-6">
              Be the first player to achieve a verified high score in this category and claim the #1 spot on the global leaderboard!
            </p>
            {activeGame ? (
              <Link to={`/game/${activeGame.id}/play`} className="btn primary">
                Play {activeGame.title} Now
              </Link>
            ) : (
              <Link to="/games" className="btn primary">
                Browse & Play Games
              </Link>
            )}
          </div>
        ) : (
          <table className="admin-data-table leaderboard-data-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Rank</th>
                <th>Player</th>
                <th>Game</th>
                <th className="text-right">Score</th>
                <th>Session</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((row, index) => {
                const rankNum = index + 1;
                const g = gameMap.get(normalizeGameId(row.gameId));
                const isCurrentUser = user && (user.id === row.userId || user.username === row.username);

                return (
                  <tr key={row.id} className={isCurrentUser ? 'row-highlight' : ''}>
                    <td>
                      <div className="flex items-center gap-1.5 font-bold">
                        {rankNum === 1 ? (
                          <span className="rank-medal gold">{PlatformIcons.medal} #1</span>
                        ) : rankNum === 2 ? (
                          <span className="rank-medal silver">{PlatformIcons.medal} #2</span>
                        ) : rankNum === 3 ? (
                          <span className="rank-medal bronze">{PlatformIcons.medal} #3</span>
                        ) : (
                          <span className="rank-number">#{rankNum}</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="user-avatar-small">
                          {row.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-sm">
                            {row.displayName}
                            {isCurrentUser && <span className="ml-1.5 text-[10px] text-accent-light font-bold">(You)</span>}
                          </div>
                          <div className="text-[11px] muted">@{row.username}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <Link to={`/leaderboards/${row.gameId}`} className="text-xs hover:underline text-purple-200">
                        {row.gameTitle || g?.title || row.gameId}
                      </Link>
                    </td>

                    <td className="text-right font-bold text-sm text-purple-300">
                      {row.score.toLocaleString()} pts
                    </td>

                    <td className="text-xs muted">{formatDuration(row.sessionDurationSec)}</td>

                    <td>
                      {row.verified ? (
                        <span className="verified-badge-chip">
                          {PlatformIcons.shieldCheck}
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="unverified-badge-chip">Unverified</span>
                      )}
                    </td>

                    <td className="text-xs muted">{formatDate(row.createdAt)}</td>

                    <td className="text-right">
                      <Link to={`/game/${row.gameId}/play`} className="btn ghost sm">
                        Play
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Mid Banner Advertisement Slot */}
      <AdvertisementSlot placement="mid_banner" className="my-8" />
    </div>
  );
}
