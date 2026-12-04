import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { GAMES, CATEGORIES, Game } from '../data/games';
import { api } from '../services';
import { Section } from './Home';
import { Grid } from './Games';

export default function CategoryDetail() {
  const { id } = useParams();
  const [games, setGames] = useState<Game[]>(GAMES);
  const c = CATEGORIES.find((x) => x.id === id);

  useEffect(() => {
    api.getGames(false).then(setGames);
  }, []);

  if (!c) {
    return (
      <Section title="Category not found">
        <p className="muted">The category you are looking for does not exist.</p>
        <Link to="/categories" className="btn ghost">
          ← Back to Categories
        </Link>
      </Section>
    );
  }

  const categoryGames = games.filter(
    (g) => g.categories.includes(c.id) || (c.id === '3d' && g.gameType === '3d')
  );

  const headingTitle = c.name.toLowerCase().endsWith('games') ? c.name : `${c.name} Games`;

  return (
    <div className="page-category-detail">
      <div className="category-hero-banner" style={{ background: `linear-gradient(135deg, ${c.color}dd, #0b0b1a)` }}>
        <div className="category-hero-content">
          <span className="category-hero-icon">{c.icon}</span>
          <div>
            <div className="breadcrumbs">
              <Link to="/categories">Categories</Link> / <span>{c.name}</span>
            </div>
            <h1>{headingTitle}</h1>
            <p className="muted">{categoryGames.length} {categoryGames.length === 1 ? 'title' : 'titles'} available to play</p>
          </div>
        </div>
      </div>

      <Section title={`${c.name} Collection`}>
        <Grid games={categoryGames} />
      </Section>
    </div>
  );
}
