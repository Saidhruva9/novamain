import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services';
import { Game, GameDimension, GameEngine } from '../types/game';
import GameCard from '../components/GameCard';
import { CATEGORIES } from '../data/games';
import { CategoryIcon, PlatformIcons } from '../components/Icons';
import AdvertisementSlot from '../components/ads/AdvertisementSlot';

type SortOption = 'featured' | 'trending' | 'newest' | 'voted' | 'played';

export default function Arcade() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [dimension, setDimension] = useState<GameDimension | 'all'>('all');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [selectedEngine, setSelectedEngine] = useState<GameEngine | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    const fetchGames = async () => {
      try {
        const data = api.getArcadeGames ? await api.getArcadeGames() : await api.getGames();
        if (mounted) {
          // Strictly official arcade titles (not indie submissions)
          setGames(data.filter((g) => !g.isIndie));
          setLoading(false);
        }
      } catch {
        if (mounted) setLoading(false);
      }
    };
    fetchGames();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredGames = useMemo(() => {
    return games
      .filter((g) => {
        if (dimension !== 'all' && g.gameType !== dimension) return false;
        if (selectedCat !== 'all' && !g.categories.includes(selectedCat)) return false;
        if (selectedEngine !== 'all' && g.engine !== selectedEngine) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchTitle = g.title.toLowerCase().includes(q);
          const matchTag = g.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchTag) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'trending') return (b.trending ? 1 : 0) - (a.trending ? 1 : 0);
        if (sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
        if (sortBy === 'voted') return (b.voteCount || 0) - (a.voteCount || 0);
        if (sortBy === 'played') return (b.plays || 0) - (a.plays || 0);
        return 0;
      });
  }, [games, dimension, selectedCat, selectedEngine, sortBy, searchQuery]);

  const count2D = games.filter((g) => g.gameType === '2d').length;
  const count3D = games.filter((g) => g.gameType === '3d').length;

  return (
    <div className="arcade-page-container">
      {/* Top Banner Advertisement Slot */}
      <AdvertisementSlot placement="top_banner" className="mb-6" />

      {/* Hero Header */}
      <div className="arcade-hero-card">
        <div className="arcade-hero-badge">
          <span>OFFICIAL NOVA ARCADE</span>
        </div>
        <h1 className="arcade-hero-title">High-Performance Browser Arcade</h1>
        <p className="arcade-hero-desc">
          Official launch titles engineered for zero-latency instant play, responsive touch/keyboard controls,
          and tamper-resistant global leaderboard competition.
        </p>

        <div className="arcade-meta-stats">
          <div className="meta-stat-pill">
            <span className="stat-value">{games.length}</span>
            <span className="stat-name">Official Titles</span>
          </div>
          <div className="meta-stat-pill">
            <span className="stat-value">{count2D}</span>
            <span className="stat-name">2D Canvas</span>
          </div>
          <div className="meta-stat-pill">
            <span className="stat-value">{count3D}</span>
            <span className="stat-name">3D WebGL</span>
          </div>
          <div className="meta-stat-pill">
            <span className="stat-value">60 FPS</span>
            <span className="stat-name">Direct Browser</span>
          </div>
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="arcade-filter-bar">
        {/* Dimension Chips */}
        <div className="arcade-chip-group">
          <button
            className={`arcade-filter-chip ${dimension === 'all' ? 'active' : ''}`}
            onClick={() => setDimension('all')}
          >
            All Dimensions ({games.length})
          </button>
          <button
            className={`arcade-filter-chip ${dimension === '2d' ? 'active' : ''}`}
            onClick={() => setDimension('2d')}
          >
            2D Canvas ({count2D})
          </button>
          <button
            className={`arcade-filter-chip ${dimension === '3d' ? 'active' : ''}`}
            onClick={() => setDimension('3d')}
          >
            3D WebGL ({count3D})
          </button>
        </div>

        {/* Sort & Search Controls */}
        <div className="arcade-right-controls">
          <div className="arcade-search-box">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search official games..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="search-clear-btn" onClick={() => setSearchQuery('')}>✕</button>
            )}
          </div>

          <div className="arcade-select-wrap">
            <label>Sort:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="arcade-select"
            >
              <option value="featured">Featured First</option>
              <option value="trending">Trending Now</option>
              <option value="newest">Recently Added</option>
              <option value="voted">Most Voted</option>
              <option value="played">Most Played</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Genre Pills */}
      <div className="arcade-genre-scroll-bar">
        <button
          className={`genre-pill ${selectedCat === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCat('all')}
        >
          All Genres
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`genre-pill ${selectedCat === c.id ? 'active' : ''}`}
            onClick={() => setSelectedCat(c.id)}
          >
            <CategoryIcon id={c.id} size={14} />
            <span>{c.name}</span>
          </button>
        ))}
      </div>

      {/* Game Grid */}
      {loading ? (
        <div className="empty-state py-16">
          <div className="pulse-dot mb-3" style={{ width: 12, height: 12 }} />
          <h3>Loading Official Game Arcade…</h3>
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon text-muted">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <h3>No Official Games Found</h3>
          <p className="muted text-sm">Try adjusting your filters or search terms.</p>
          <button
            className="btn ghost sm mt-3"
            onClick={() => {
              setDimension('all');
              setSelectedCat('all');
              setSelectedEngine('all');
              setSearchQuery('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid">
          {filteredGames.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}

      {/* Mid Banner Advertisement Slot */}
      <AdvertisementSlot placement="mid_banner" className="my-8" />
    </div>
  );
}
