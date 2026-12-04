import { useState, useEffect } from 'react';
import { GAMES, Game } from '../data/games';
import { api } from '../services';
import { CategoryTiles, Section } from './Home';

export default function Categories() {
  const [games, setGames] = useState<Game[]>(GAMES);

  useEffect(() => {
    api.getGames(false).then(setGames);
  }, []);

  return (
    <div className="page-categories">
      <Section title="Browse by Category">
        <p className="section-desc muted">
          Explore our collection of browser games sorted by genre, style, and gameplay mechanics.
        </p>
        <CategoryTiles games={games} />
      </Section>
    </div>
  );
}
