import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { GAMES, getGame, Game } from '../data/games';
import { Section } from './Home';
import { Grid } from './Games';
import { api, PlayRecord } from '../services';
import { useApp } from '../store';
import { PlatformIcons } from '../components/Icons';

export default function Library() {
  const { favs } = useApp();
  const [allGames, setAllGames] = useState<Game[]>(GAMES);
  const [recent, setRecent] = useState<PlayRecord[]>([]);
  const [bests, setBests] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<'favourites' | 'recent' | 'bests'>('favourites');

  useEffect(() => {
    api.getGames(true).then(setAllGames);
    api.getRecent().then(setRecent);
    api.getBests().then(setBests);
  }, []);

  const favouriteGames = allGames.filter((g) => favs.includes(g.id) || (g.id === 'cyber-surge' && (favs.includes('sample') || favs.includes('cybersurge'))));
  const bestKeys = Object.keys(bests);

  return (
    <div className="page-library">
      <div className="library-header">
        <div>
          <h1>My Game Library</h1>
          <p className="muted text-sm">
            Track your saved favourites, recently played sessions, and all personal best records.
          </p>
        </div>

        <div className="library-tabs">
          <button
            className={`tab-btn ${activeTab === 'favourites' ? 'active' : ''}`}
            onClick={() => setActiveTab('favourites')}
          >
            Favourites ({favouriteGames.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'recent' ? 'active' : ''}`}
            onClick={() => setActiveTab('recent')}
          >
            Recently Played ({recent.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'bests' ? 'active' : ''}`}
            onClick={() => setActiveTab('bests')}
          >
            Personal Bests ({bestKeys.length})
          </button>
        </div>
      </div>

      {activeTab === 'favourites' && (
        <Section title="Saved Favourites">
          {favouriteGames.length ? (
            <Grid games={favouriteGames} />
          ) : (
            <div className="empty-state">
              <span className="empty-icon text-muted">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.4 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.6 0 5.8 3.6 4.5 6.8C19.5 16.4 12 21 12 21z" />
                </svg>
              </span>
              <h3>No Favourites Saved Yet</h3>
              <p className="muted">Click the heart icon on any game card to bookmark it here.</p>
              <Link to="/games" className="btn primary sm">Explore Games</Link>
            </div>
          )}
        </Section>
      )}

      {activeTab === 'recent' && (
        <Section title="Recently Played">
          {recent.length ? (
            <div className="record-list-card">
              <ul className="record-list">
                {recent.map((r) => {
                  const g = allGames.find((x) => x.id === r.gameId) || getGame(r.gameId);
                  return (
                    <li key={`${r.gameId}-${r.at}`} className="record-item">
                      <div className="record-game-info">
                        <div className="w-10 h-10 rounded-lg bg-[var(--panel-hover)] border border-[var(--line)] flex items-center justify-center text-[var(--accent-light)]">
                          {PlatformIcons.gamepad}
                        </div>
                        <div>
                          <Link to={`/game/${r.gameId}`} className="record-title font-semibold">
                            {g?.title ?? r.gameId}
                          </Link>
                          <span className="record-time muted text-xs block">
                            Played on {new Date(r.at).toLocaleDateString()} at {new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                      <Link to={`/game/${r.gameId}/play`} className="btn ghost sm">
                        Play Again
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon text-muted">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </span>
              <h3>No Recent Games</h3>
              <p className="muted">Your play history will appear here once you start playing.</p>
              <Link to="/games" className="btn primary sm">Play a Game</Link>
            </div>
          )}
        </Section>
      )}

      {activeTab === 'bests' && (
        <Section title="Personal Best Scores">
          {bestKeys.length ? (
            <div className="record-list-card">
              <ul className="record-list">
                {bestKeys.map((k) => {
                  const g = allGames.find((x) => x.id === k) || getGame(k);
                  return (
                    <li key={k} className="record-item">
                      <div className="record-game-info">
                        <div className="w-10 h-10 rounded-lg bg-[rgba(245,158,11,0.12)] border border-[rgba(245,158,11,0.25)] flex items-center justify-center text-amber-400">
                          {PlatformIcons.trophy}
                        </div>
                        <div>
                          <Link to={`/game/${k}`} className="record-title font-semibold">
                            {g?.title ?? k}
                          </Link>
                          <span className="muted text-xs block">Personal High Score</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="score-pill">{bests[k].toLocaleString()} pts</span>
                        <Link to={`/game/${k}/play`} className="btn ghost sm">
                          Beat Score
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon text-muted">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M8 21h8m-4-4v4m-6-8a6 6 0 0 1 12 0v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2zm-2-4H3a2 2 0 0 0-2 2v2a5 5 0 0 0 5 5h1m10-9h3a2 2 0 0 1 2 2v2a5 5 0 0 1-5 5h-1" />
                </svg>
              </span>
              <h3>No High Scores Yet</h3>
              <p className="muted">Complete any game challenge to record your personal bests.</p>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}
