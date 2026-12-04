import { Link } from 'react-router-dom';
import type { Game } from '../types/game';
import Art from './Art';
import { useApp } from '../store';
import { PlatformIcons } from './Icons';
import { sound } from '../lib/sound';

export function Heart({ id }: { id: string }) {
  const { favs, toggleFav } = useApp();
  const on = favs.includes(id);

  return (
    <button
      className={`heart-btn ${on ? 'on' : ''}`}
      aria-label={on ? 'Remove from favourites' : 'Add to favourites'}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        sound.playVote();
        toggleFav(id);
      }}
      title={on ? 'In Favourites' : 'Add to Favourites'}
    >
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path
          d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.4 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.6 0 5.8 3.6 4.5 6.8C19.5 16.4 12 21 12 21z"
          fill={on ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    </button>
  );
}

export default function GameCard({ game, minimal }: { game: Game; minimal?: boolean }) {
  return (
    <Link
      to={`/game/${game.id}`}
      className="card"
      aria-label={`View ${game.title}`}
      onMouseEnter={() => sound.playHover()}
      onClick={() => sound.playClick()}
    >
      <div className="card-media">
        <Art game={game} />
        
        {/* Floating Badges */}
        <div className="card-floating-badges">
          {game.isSponsored && (
            <span className="card-badge badge-sponsored">Sponsored</span>
          )}
          <span className={`card-badge ${game.gameType === '3d' ? 'badge-3d' : 'badge-2d'}`}>
            {game.gameType.toUpperCase()}
          </span>
          {game.isIndie && (
            <span className="card-badge badge-indie-tag">Indie</span>
          )}
          {game.trending && (
            <span className="card-badge badge-trending">
              {PlatformIcons.flame}
              <span>Hot</span>
            </span>
          )}
          {game.isNew && (
            <span className="card-badge badge-new">
              <span className="pulse-dot" />
              <span>New</span>
            </span>
          )}
        </div>

        {/* Quick Play Hover Overlay */}
        <div className="card-play-hover">
          <span className="card-play-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </div>
      </div>

      {!minimal && (
        <div className="card-body">
          <div className="card-header-row">
            <div className="card-title-wrap">
              <b className="card-title" title={game.title}>{game.title}</b>
              {game.developerName && (
                <span className="card-dev-sub">by {game.developerName}</span>
              )}
            </div>
            <Heart id={game.id} />
          </div>

          <div className="card-tags-row">
            <span className="card-engine-tag">{game.engine}</span>
            {game.tags.slice(0, 2).map((t) => (
              <span key={t} className="card-tag">
                {t}
              </span>
            ))}
            {game.voteCount !== undefined && game.voteCount > 0 && (
              <span className="card-vote-pill" title={`${game.voteCount} community upvotes`}>
                ▲ {game.voteCount}
              </span>
            )}
            {game.rating !== undefined && game.rating > 0 && (
              <span className="card-rating-pill" title={`Rating: ${game.rating.toFixed(1)} / 5`}>
                ★ {game.rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      )}
    </Link>
  );
}
