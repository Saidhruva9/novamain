import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { GAMES, CATEGORIES, getGame, Game } from '../data/games';
import Art from '../components/Art';
import { Section } from './Home';
import { Grid } from './Games';
import { api } from '../services';
import { CategoryIcon, PlatformIcons } from '../components/Icons';
import { useApp } from '../store';
import { LeaderboardEntry } from '../services/types';
import { localService, normalizeGameId } from '../services/localService';
import { GameSocialMetrics } from '../types/voting';
import AdvertisementSlot from '../components/ads/AdvertisementSlot';
import { sound } from '../lib/sound';
import { realtime } from '../lib/realtime';

export default function GameDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, favs, toggleFav } = useApp();
  const [best, setBest] = useState<number>();
  const [metrics, setMetrics] = useState<GameSocialMetrics>({
    gameId: id || '',
    voteCount: 0,
    averageRating: 0,
    ratingCount: 0,
    hasVoted: false,
  });
  const [leaderboardPreview, setLeaderboardPreview] = useState<LeaderboardEntry[]>([]);
  const [isVoting, setIsVoting] = useState(false);
  const [userRating, setUserRating] = useState<number>(0);

  const [loading, setLoading] = useState<boolean>(() => !getGame(id));
  const [game, setGame] = useState<Game | null>(() => getGame(id) || null);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setLoading(false);
      setGame(null);
      return;
    }
    const g = getGame(id);
    if (g) {
      setGame(g);
      setLoading(false);
      return;
    }

    setLoading(true);
    if (api.getGame) {
      api.getGame(id)
        .then((loaded) => {
          if (!cancelled) {
            setGame(loaded || null);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setGame(null);
            setLoading(false);
          }
        });
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!game) return;
    let mounted = true;
    const canonicalId = normalizeGameId(game.id);

    // Load personal best
    api.getBests().then((b) => {
      if (mounted) setBest(b[canonicalId] ?? b[game.id]);
    });

    // Load social metrics (local immediately, then cloud)
    if (localService.getGameSocialMetrics) {
      localService.getGameSocialMetrics(canonicalId).then((m) => {
        if (mounted) {
          setMetrics(m);
          if (m.userRating) setUserRating(m.userRating);
        }
      });
    }
    if (api.getGameSocialMetrics) {
      api.getGameSocialMetrics(canonicalId).then((m) => {
        if (mounted) {
          setMetrics(m);
          if (m.userRating) setUserRating(m.userRating);
        }
      });
    }

    // Load leaderboard preview for this game & subscribe to live updates
    const refreshLeaderboard = () => {
      if (api.getLeaderboard) {
        api.getLeaderboard(canonicalId, 3).then((entries) => {
          if (mounted) setLeaderboardPreview(entries);
        });
      }
      api.getBests().then((b) => {
        if (mounted) setBest(b[canonicalId] ?? b[game.id]);
      });
    };

    refreshLeaderboard();
    const unsubScore = realtime.onScore((scoreData) => {
      const eventGameId = normalizeGameId(scoreData?.gameId || scoreData?.game_id);
      if (!eventGameId || eventGameId === canonicalId) {
        refreshLeaderboard();
      }
    });

    return () => {
      mounted = false;
      unsubScore();
    };
  }, [game, user]);

  if (loading) {
    return (
      <Section title="Loading…">
        <div className="empty-state">
          <span className="empty-icon animate-pulse">🎮</span>
          <h3>Loading Game Details…</h3>
          <p className="muted">Retrieving game from NOVA database…</p>
        </div>
      </Section>
    );
  }

  if (!game) {
    return (
      <Section title="Game not found">
        <div className="empty-state">
          <span className="empty-icon text-muted">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <h3>Game Not Found</h3>
          <p className="muted">We could not find the game you are looking for.</p>
          <Link to="/games" className="btn primary">
            Browse All Games
          </Link>
        </div>
      </Section>
    );
  }

  const canonicalId = normalizeGameId(game.id);
  const isFav = favs.includes(canonicalId) || favs.includes(game.id);

  const handleVote = async () => {
    if (isVoting) return;
    setIsVoting(true);
    sound.playVote();
    try {
      if (api.voteGame) {
        const res = await api.voteGame(canonicalId);
        setMetrics((prev) => ({
          ...prev,
          voteCount: res.voteCount,
          hasVoted: res.hasVoted,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsVoting(false);
    }
  };

  const handleRate = async (stars: number) => {
    try {
      sound.playVote();
      setUserRating(stars);
      if (api.rateGame) {
        const res = await api.rateGame(canonicalId, stars);
        setMetrics((prev) => ({
          ...prev,
          averageRating: res.averageRating,
          ratingCount: res.ratingCount,
          userRating: stars,
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const primaryCategory = CATEGORIES.find((c) => game.categories.includes(c.id));
  const relatedGames = GAMES.filter(
    (g) => g.id !== game.id && g.categories.some((c) => game.categories.includes(c))
  ).slice(0, 4);

  return (
    <div className="page-game-detail">
      {/* Breadcrumb Navigation */}
      <div className="breadcrumbs">
        <Link to="/games">Games</Link>
        {game.isIndie && (
          <>
            <span>/</span>
            <Link to="/indie">Indie Hub</Link>
          </>
        )}
        {!game.isIndie && (
          <>
            <span>/</span>
            <Link to="/arcade">Arcade</Link>
          </>
        )}
        {primaryCategory && (
          <>
            <span>/</span>
            <Link to={`/category/${primaryCategory.id}`}>{primaryCategory.name}</Link>
          </>
        )}
        <span>/</span>
        <span className="current">{game.title}</span>
      </div>

      {/* Main Detail Showcase Card */}
      <div className="detail-card">
        <div className="detail-visual">
          <Art game={game} big />
          <div className="detail-visual-overlay">
            <Link to={`/game/${game.id}/play`} className="detail-play-overlay-btn" title="Launch game">
              <svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </Link>
          </div>
        </div>

        <div className="detail-info">
          <div className="detail-badges">
            <span className={`badge-pill ${game.gameType === '3d' ? 'badge-3d' : 'badge-2d'}`}>
              {game.gameType.toUpperCase()}
            </span>
            <span className="badge-pill badge-engine">{game.engine}</span>
            {game.isIndie && <span className="badge-pill badge-indie">INDIE CREATOR</span>}
            {primaryCategory && (
              <span className="badge-category" style={{ backgroundColor: primaryCategory.color }}>
                <CategoryIcon id={primaryCategory.id} size={13} />
                <span>{primaryCategory.name}</span>
              </span>
            )}
            {game.trending && (
              <span className="badge-pill badge-trending">
                {PlatformIcons.flame} Trending
              </span>
            )}
            {game.isNew && (
              <span className="badge-pill badge-new">
                <span className="pulse-dot" /> New
              </span>
            )}
          </div>

          <h1 className="detail-title">{game.title}</h1>
          <p className="detail-desc">{game.desc}</p>

          {/* Developer / Creator Attribution */}
          {game.developerName && (
            <div className="detail-dev-strip">
              <span className="muted text-xs">Developed by:</span>
              {game.developerId ? (
                <Link to={`/developer/${game.developerId}`} className="detail-dev-name-link">
                  {game.developerName} →
                </Link>
              ) : (
                <span className="font-semibold text-xs text-white">{game.developerName}</span>
              )}
            </div>
          )}

          {/* Social Voting & Star Ratings Bar */}
          <div className="detail-social-bar">
            {/* Upvote Button */}
            <button
              type="button"
              className={`vote-btn ${metrics.hasVoted ? 'voted' : ''}`}
              onClick={handleVote}
              disabled={isVoting}
              title={metrics.hasVoted ? 'Remove your upvote' : 'Upvote this game'}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill={metrics.hasVoted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2">
                <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
              </svg>
              <span>{metrics.hasVoted ? 'Upvoted' : 'Upvote'}</span>
              <span className="vote-badge">{metrics.voteCount}</span>
            </button>

            {/* 5-Star Rating Widget */}
            <div className="star-rating-box">
              <span className="rating-score-num">
                {metrics.averageRating > 0 ? metrics.averageRating.toFixed(1) : '–'}
              </span>
              <div className="stars-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${star <= (userRating || Math.round(metrics.averageRating)) ? 'active' : ''}`}
                    onClick={() => handleRate(star)}
                    title={`Rate ${star} Stars`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <span className="rating-count-label">
                ({metrics.ratingCount} {metrics.ratingCount === 1 ? 'rating' : 'ratings'})
              </span>
            </div>
          </div>

          {/* Metadata Specs Grid */}
          <div className="detail-meta-grid">
            <div className="meta-item">
              <span className="meta-label">Personal Best</span>
              <span className="meta-value score-highlight">
                {best !== undefined ? `${best.toLocaleString()} pts` : 'No score recorded yet'}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Supported Controls</span>
              <span className="meta-value capitalize">{game.supportedControls.join(', ')}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Game Engine</span>
              <span className="meta-value uppercase">{game.engine} · {game.gameType}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Orientation</span>
              <span className="meta-value capitalize">{game.orientation}</span>
            </div>
          </div>

          <div className="detail-tags">
            {game.tags.map((t: string) => (
              <span key={t} className="tag-chip">
                #{t}
              </span>
            ))}
          </div>

          {/* Primary Action Row */}
          <div className="detail-actions">
            <Link className="btn primary lg" to={`/game/${game.id}/play`}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{game.playable ? 'Play Now' : 'Coming Soon'}</span>
            </Link>

            <Link className="btn secondary lg" to={`/leaderboards/${game.id}`}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 21h8m-4-4v4m-6-8a6 6 0 0 1 12 0v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2zm-2-4H3a2 2 0 0 0-2 2v2a5 5 0 0 0 5 5h1m10-9h3a2 2 0 0 1 2 2v2a5 5 0 0 1-5 5h-1" />
              </svg>
              <span>Leaderboard</span>
            </Link>

            <button
              type="button"
              className={`btn secondary lg detail-fav-action-btn ${isFav ? 'active text-rose-400' : ''}`}
              onClick={() => {
                sound.playVote();
                toggleFav(canonicalId);
              }}
              title={isFav ? 'In Favourites (click to remove)' : 'Add to Favourites'}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill={isFav ? '#f43f5e' : 'none'} stroke={isFav ? '#f43f5e' : 'currentColor'} strokeWidth="2">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              <span>{isFav ? 'Favourited' : 'Favourite'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard Fast Preview Section */}
      <div className="detail-leaderboard-preview-card mt-8">
        <div className="detail-card-head flex items-center justify-between pb-3 border-b mb-4">
          <div className="flex items-center gap-2">
            <span className="text-amber-400">{PlatformIcons.trophy}</span>
            <h3 className="font-bold text-base">Top Competitors — {game.title}</h3>
          </div>
          <Link to={`/leaderboards/${game.id}`} className="text-xs font-semibold text-accent-light hover:underline">
            Full Leaderboard & History →
          </Link>
        </div>

        {leaderboardPreview.length === 0 ? (
          <div className="py-4 text-center">
            <p className="muted text-xs">No verified scores recorded yet. Be the first to set a record!</p>
          </div>
        ) : (
          <div className="leaderboard-mini-list">
            {leaderboardPreview.map((entry, idx) => (
              <div key={entry.id} className="leaderboard-mini-row">
                <div className="flex items-center gap-3">
                  <span className={`rank-badge rank-${idx + 1}`}>#{idx + 1}</span>
                  <span className="font-semibold text-sm">{entry.displayName || entry.username}</span>
                  {entry.verified && <span className="verified-chip">Verified</span>}
                </div>
                <span className="font-bold text-sm text-purple-300">
                  {entry.score.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Non-intrusive Advertisement Placement (Outside Viewport) */}
      <AdvertisementSlot placement="mid_banner" className="my-8" />

      {/* Related Titles */}
      {relatedGames.length > 0 && (
        <Section title="You Might Also Like">
          <Grid games={relatedGames} />
        </Section>
      )}
    </div>
  );
}
