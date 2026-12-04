import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import { CATEGORIES, countIn, getGame, GAMES } from '../data/games';
import { Game } from '../types/game';
import GameCard from '../components/GameCard';
import Art, { img } from '../components/Art';
import { CategoryIcon, PlatformIcons } from '../components/Icons';
import { api } from '../services';
import { realtime } from '../lib/realtime';
import AdvertisementSlot from '../components/ads/AdvertisementSlot';
import PromotionalBanner from '../components/ads/PromotionalBanner';
import { sound } from '../lib/sound';

export function Section({
  title,
  to,
  children,
  badge,
  as: HeadingTag = 'h2',
}: {
  title: string;
  to?: string;
  children: React.ReactNode;
  badge?: string;
  as?: 'h1' | 'h2' | 'h3';
}) {
  return (
    <section className="section">
      <div className="sec-head">
        <div className="flex items-center gap-2">
          <HeadingTag>{title}</HeadingTag>
          {badge && <span className="sec-badge">{badge}</span>}
        </div>
        {to && (
          <Link to={to} className="see">
            <span>Explore All</span>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function CategoryTiles({ games }: { games?: Game[] }) {
  const getCount = (catId: string) => {
    if (games && games.length) {
      return games.filter((g) => g.categories.includes(catId)).length;
    }
    return countIn(catId);
  };

  return (
    <div className="cats">
      {CATEGORIES.map((c) => (
        <Link
          key={c.id}
          to={`/category/${c.id}`}
          className="cat"
          style={{ '--cat-bg': c.color } as React.CSSProperties}
        >
          <div className="cat-ic-wrap">
            <CategoryIcon id={c.id} size={22} />
          </div>
          <div className="cat-details">
            <b>{c.name}</b>
            <small>{getCount(c.id)} games</small>
          </div>
        </Link>
      ))}
    </div>
  );
}

const RAIL = ['impossible-trophy', 'rabbit-vs-turtle', 'pixel-pancake', 'gravity-still-works', 'color-chaos'];
const CYCLE_INTERVAL = 8000;

export default function Home() {
  const [games, setGames] = useState<Game[]>(GAMES);
  const [arcadeGames, setArcadeGames] = useState<Game[]>([]);
  const [indieGames, setIndieGames] = useState<Game[]>([]);
  const [sel, setSel] = useState(RAIL[0]);
  const [progress, setProgress] = useState(0);
  const [userInteracted, setUserInteracted] = useState(false);
  const nav = useNavigate();

  // Dynamically load live games from backend & subscribe to real-time updates
  useEffect(() => {
    const loadAll = () => {
      api.getGames().then((loaded) => {
        if (loaded && loaded.length) setGames(loaded);
      });
      if (api.getArcadeGames) {
        api.getArcadeGames().then((arc) => setArcadeGames(arc));
      }
      if (api.getIndieGames) {
        api.getIndieGames().then((ind) => setIndieGames(ind));
      }
    };

    loadAll();
    const unsub = realtime.onGameUpdate(() => {
      loadAll();
    });
    return unsub;
  }, []);

  const game = useMemo(() => {
    return games.find((g) => g.id === sel) || games[0] || getGame(RAIL[0])!;
  }, [games, sel]);

  const playableCount = useMemo(() => games.filter((g) => g.playable).length, [games]);
  const trendingGames = useMemo(() => games.filter((g) => g.trending), [games]);
  const newGames = useMemo(() => games.filter((g) => g.isNew), [games]);

  // Auto-cycle through featured rail every 8 seconds if not interacted
  useEffect(() => {
    if (userInteracted) return;
    setProgress(0);
    const startTime = Date.now();
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setProgress(Math.min((elapsed / CYCLE_INTERVAL) * 100, 100));
    }, 50);
    const timer = setTimeout(() => {
      setSel((current) => {
        const nextIdx = (RAIL.indexOf(current) + 1) % RAIL.length;
        return RAIL[nextIdx];
      });
      setUserInteracted(false);
    }, CYCLE_INTERVAL);
    return () => {
      clearInterval(progressInterval);
      clearTimeout(timer);
    };
  }, [sel, userInteracted]);

  const handleRailSelect = (id: string) => {
    setSel(id);
    setUserInteracted(false);
    setProgress(0);
  };

  return (
    <div className="page-home">
      
      {/* Section 1: Top Advertisement Banner */}
      <AdvertisementSlot placement="top_banner" className="mb-4" />

      {/* Section 2: Hero Premiere Spotlight */}
      <div className="hero">
        <div className="hero-art">
          <img src={img(sel === RAIL[0] ? 'hero' : game.id)} alt={game.title} />
          <div className="hero-gradient-overlay" />
          <div className="hero-bottom-vignette" />
        </div>

        <div className="hero-text">
          <div className="hero-badge-wrap">
            <span className="hero-status-pill">
              <span className="pulse-dot" />
              <span>FEATURED PREMIERE</span>
            </span>
            {game.trending && (
              <span className="hero-trending-tag">
                {PlatformIcons.flame} Trending
              </span>
            )}
          </div>

          <h1 className="hero-title">{game.title}</h1>
          <p className="hero-desc">{game.desc}</p>

          <div className="hero-tags">
            <span className="hero-engine-pill">{game.gameType.toUpperCase()} · {game.engine}</span>
            {game.tags.map((t) => (
              <span key={t} className="hero-tag">#{t}</span>
            ))}
          </div>

          <div className="hero-btns">
            <button
              className="btn primary lg"
              onClick={() => {
                sound.playLaunch();
                nav(`/game/${game.id}/play`);
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Play Now</span>
            </button>
            <button
              className="btn ghost lg"
              onClick={() => {
                sound.playClick();
                nav(`/game/${game.id}`);
              }}
            >
              <span>Game Details</span>
            </button>
          </div>
        </div>

        {/* Featured Selector Rail */}
        <div className="rail">
          <span className="rail-label">SPOTLIGHT</span>
          {RAIL.map((id, index) => {
            const item = getGame(id);
            if (!item) return null;
            return (
              <button
                key={id}
                className={`rail-btn ${id === sel ? 'on' : ''}`}
                onClick={() => {
                  sound.playClick();
                  handleRailSelect(id);
                }}
                onMouseEnter={() => sound.playHover()}
                title={item.title}
                aria-label={`Select ${item.title}`}
              >
                <Art game={item} />
                <span className="rail-index-badge">0{index + 1}</span>
                <span className="rail-title-preview">{item.title}</span>
                {id === sel && (
                  <div
                    className="rail-progress-bar"
                    style={{ width: `${progress}%` }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: Promotional Banner (Partner / Championship announcement) */}
      <PromotionalBanner placement="hero_promo" className="mt-5 mb-5" />

      {/* Section 4: Quick Platform Highlights Strip */}
      <div className="platform-highlights-bar">
        <div className="highlight-stat">
          <div className="highlight-icon-wrap icon-cyan">
            {PlatformIcons.lightning}
          </div>
          <div>
            <b>Instant Browser Play</b>
            <small className="muted">Zero downloads, 60 FPS WebGL</small>
          </div>
        </div>
        <div className="highlight-stat">
          <div className="highlight-icon-wrap icon-purple">
            {PlatformIcons.gamepad}
          </div>
          <div>
            <b>{playableCount} Playable Titles</b>
            <small className="muted">Skill, Puzzle, Action & Arcade</small>
          </div>
        </div>
        <div className="highlight-stat">
          <div className="highlight-icon-wrap icon-blue">
            {PlatformIcons.cube3d}
          </div>
          <div>
            <b>2D & 3D Web Engines</b>
            <small className="muted">Three.js, WebGL & Canvas</small>
          </div>
        </div>
        <div className="highlight-stat">
          <div className="highlight-icon-wrap icon-amber">
            {PlatformIcons.trophy}
          </div>
          <div>
            <b>Global Live Rankings</b>
            <small className="muted">Anti-cheat cryptographic bridge</small>
          </div>
        </div>
      </div>

      {/* Section 5: Browse by Genre */}
      <Section title="Browse by Genre" to="/categories">
        <CategoryTiles games={games} />
      </Section>

      {/* Section 6: Responsive Horizontal Mid-Page Ad Slot */}
      <AdvertisementSlot placement="mid_banner" className="my-6" />

      {/* Section 7: Trending Games */}
      <Section title="Trending Games" to="/trending" badge="Hot">
        <div className="row">
          {trendingGames.slice(0, 8).map((x) => (
            <GameCard key={x.id} game={x} />
          ))}
        </div>
      </Section>

      {/* Section 8: Sponsored / Promotional Content Card */}
      <AdvertisementSlot placement="promo_card" className="my-6" />

      {/* Section 9: Fresh Additions */}
      <Section title="Fresh Additions" to="/new" badge="New">
        <div className="row">
          {newGames.slice(0, 8).map((x) => (
            <GameCard key={x.id} game={x} minimal />
          ))}
        </div>
      </Section>

      {/* Section 10: Game Arcade Preview (Official NOVA Games) */}
      <Section title="Official Game Arcade" to="/arcade" badge="Official">
        <div className="row">
          {(arcadeGames.length > 0 ? arcadeGames : games).slice(0, 4).map((x) => (
            <GameCard key={x.id} game={x} />
          ))}
        </div>
      </Section>

      {/* Section 11: Indie Hub Spotlight (Independent Developers) */}
      <Section title="Indie Hub Spotlight" to="/indie" badge="Community">
        {indieGames.length > 0 ? (
          <div className="row">
            {indieGames.slice(0, 4).map((x) => (
              <GameCard key={x.id} game={x} />
            ))}
          </div>
        ) : (
          <div className="indie-hub-empty-card">
            <div className="indie-hub-empty-icon">
              {PlatformIcons.cube3d}
            </div>
            <div className="indie-hub-empty-text">
              <h3>Community Indie Showcase</h3>
              <p>
                No community indie games have been published yet. Are you an independent developer?
                Submit your browser game to be featured here and voted on by the global NOVA community!
              </p>
            </div>
            <Link to="/indie/submit" className="btn primary sm">
              Submit Your Game →
            </Link>
          </div>
        )}
      </Section>

      {/* Section 12: Lower Promotional Banner */}
      <PromotionalBanner placement="lower_banner" className="mt-8 mb-4" />
    </div>
  );
}
