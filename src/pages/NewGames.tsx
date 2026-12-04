import { useState, useEffect } from 'react';
import { GAMES, Game } from '../data/games';
import { api } from '../services';
import { Section } from './Home';
import { Grid } from './Games';

export default function NewGames() {
  const [games, setGames] = useState<Game[]>(GAMES);

  useEffect(() => {
    api.getGames(false).then(setGames);
  }, []);

  const newGames = games.filter((x) => x.isNew);

  return (
    <div className="page-new-games">
      <Section title="Fresh & New Games" badge="New" as="h1">
        <p className="section-desc muted">
          Recently released titles added to the NOVA collection.
        </p>
        <Grid games={newGames} />
      </Section>
    </div>
  );
}
