import { useState, useEffect } from 'react';
import { GAMES, Game } from '../data/games';
import { api } from '../services';
import { Section } from './Home';
import { Grid } from './Games';

export default function Explore() {
  const [games, setGames] = useState<Game[]>(GAMES);

  useEffect(() => {
    api.getGames(false).then(setGames);
  }, []);

  const sorted = [...games].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div className="page-explore">
      <Section title="Explore the Complete Catalog" as="h1">
        <p className="section-desc muted">
          Browse through all {games.length} titles in alphabetical order.
        </p>
        <Grid games={sorted} />
      </Section>
    </div>
  );
}
