import { useState, useEffect } from 'react';
import { GAMES, Game } from '../data/games';
import { api } from '../services';
import { Section } from './Home';
import { Grid } from './Games';

export default function Trending() {
  const [games, setGames] = useState<Game[]>(GAMES);

  useEffect(() => {
    api.getGames(false).then(setGames);
  }, []);

  const trendingGames = games.filter((x) => x.trending);

  return (
    <div className="page-trending">
      <Section title="Trending Games" badge="Hot" as="h1">
        <p className="section-desc muted">
          The most popular and intensely played mini-games on NOVA right now.
        </p>
        <Grid games={trendingGames} />
      </Section>
    </div>
  );
}
