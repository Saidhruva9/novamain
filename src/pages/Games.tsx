import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CATEGORIES, Game } from '../data/games';
import GameCard from '../components/GameCard';
import { Section } from './Home';
import { api } from '../services';
import { realtime } from '../lib/realtime';
import { CategoryIcon, PlatformIcons } from '../components/Icons';

export const Grid = ({ games }: { games: Game[] }) => {
  if (!games.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon text-muted">
          <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <h3>No games matched your criteria</h3>
        <p className="muted">Try adjusting your search terms or clearing your filters.</p>
      </div>
    );
  }
  return (
    <div className="grid">
      {games.map((g) => (
        <GameCard key={g.id} game={g} />
      ))}
    </div>
  );
};

export default function Games() {
  const [games, setGames] = useState<Game[]>([]);
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const cat = sp.get('cat') || '';
  const type = sp.get('type') || ''; // '2d' | '3d'
  const sort = sp.get('sort') || 'featured';

  const loadGames = () => {
    api.getGames().then(setGames);
  };

  useEffect(() => {
    loadGames();
    const unsub = realtime.onGameUpdate(() => {
      loadGames();
    });
    return unsub;
  }, []);

  const s = q.toLowerCase().trim();

  let list = games.filter((g) => {
    const matchesCat = !cat || g.categories.includes(cat) || (cat === '3d' && g.gameType === '3d');
    const matchesType = !type || g.gameType === type;
    const matchesSearch =
      !s ||
      g.title.toLowerCase().includes(s) ||
      g.desc.toLowerCase().includes(s) ||
      g.engine.toLowerCase().includes(s) ||
      g.tags.some((t) => t.toLowerCase().includes(s)) ||
      g.categories.some((c) => c.toLowerCase().includes(s));
    return matchesCat && matchesType && matchesSearch;
  });

  if (sort === 'alpha') {
    list = [...list].sort((a, b) => a.title.localeCompare(b.title));
  } else if (sort === 'trending') {
    list = [...list].sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0));
  } else if (sort === 'new') {
    list = [...list].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
  }

  const setParam = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };

  const count2d = games.filter((g) => g.gameType === '2d').length;
  const count3d = games.filter((g) => g.gameType === '3d').length;

  return (
    <div className="page-games">
      <Section title="Game Library & Registry" as="h1">
        <div className="catalog-toolbar">
          <div className="search-field-wrap">
            <svg className="field-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              className="field search-field"
              placeholder="Search by title, 2D, 3D, Three.js, Canvas, genre…"
              value={q}
              onChange={(e) => setParam('q', e.target.value)}
            />
            {q && (
              <button className="clear-btn" onClick={() => setParam('q', '')} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>

          <div className="sort-wrap">
            <label htmlFor="sort-select" className="muted text-sm">Sort by:</label>
            <select
              id="sort-select"
              className="field select-field"
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="trending">Trending First</option>
              <option value="new">New Releases</option>
              <option value="alpha">Alphabetical (A-Z)</option>
            </select>
          </div>
        </div>

        {/* 2D vs 3D Dimension Switcher */}
        <div className="dimension-filter-bar">
          <span className="filter-label">Dimension:</span>
          <div className="dimension-chips">
            <button
              className={`dim-chip ${!type ? 'active' : ''}`}
              onClick={() => setParam('type', '')}
            >
              All Types ({games.length})
            </button>
            <button
              className={`dim-chip ${type === '2d' ? 'active' : ''}`}
              onClick={() => setParam('type', '2d')}
            >
              2D Games ({count2d})
            </button>
            <button
              className={`dim-chip dim-chip-3d ${type === '3d' ? 'active' : ''}`}
              onClick={() => setParam('type', '3d')}
            >
              3D WebGL ({count3d})
            </button>
          </div>
        </div>

        {/* Category Genre Chips */}
        <div className="filter-chips-bar">
          <button
            className={`chip ${!cat ? 'on' : ''}`}
            onClick={() => setParam('cat', '')}
          >
            All Genres
          </button>
          {CATEGORIES.map((c) => {
            const count = games.filter((g: Game) => g.categories.includes(c.id) || (c.id === '3d' && g.gameType === '3d')).length;
            if (count === 0) return null;
            return (
              <button
                key={c.id}
                className={`chip ${cat === c.id ? 'on' : ''}`}
                onClick={() => setParam('cat', c.id)}
              >
                <span className="chip-icon">
                  <CategoryIcon id={c.id} size={13} />
                </span>
                <span>{c.name}</span>
                <span className="chip-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="results-count-bar">
          <span className="muted">
            Showing {list.length} {list.length === 1 ? 'game' : 'games'}
            {type ? ` (${type.toUpperCase()} only)` : ''}
          </span>
          {(q || cat || type) && (
            <button
              className="text-link"
              onClick={() => {
                setSp(new URLSearchParams(), { replace: true });
              }}
            >
              Reset all filters
            </button>
          )}
        </div>

        <Grid games={list} />
      </Section>
    </div>
  );
}
