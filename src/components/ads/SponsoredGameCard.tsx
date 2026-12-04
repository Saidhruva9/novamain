import React from 'react';
import { Game } from '../../types/game';
import GameCard from '../GameCard';

interface SponsoredGameCardProps {
  game: Game;
}

export default function SponsoredGameCard({ game }: SponsoredGameCardProps) {
  return (
    <div className="sponsored-game-card-wrapper">
      <div className="sponsored-tag-pill">
        <span>SPONSORED</span>
      </div>
      <GameCard game={{ ...game, isSponsored: true }} />
    </div>
  );
}
