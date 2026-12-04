export type GameDimension = '2d' | '3d';
export type GameEngine = 'canvas' | 'threejs' | 'babylon' | 'phaser' | 'playcanvas' | 'godot' | 'unity' | 'custom';
export type GameControl = 'touch' | 'keyboard' | 'mouse' | 'gamepad';
export type GameStatus = 'draft' | 'published' | 'archived';
export type GameOrientation = 'portrait' | 'landscape' | 'any';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Game {
  id: string;
  title: string;
  desc: string;
  tags: string[];
  categories: string[];
  emoji: string;
  bg: string;

  // Common Game Registry fields
  gameType: GameDimension;
  engine: GameEngine;
  entryPoint: string;
  version: string;
  supportedControls: GameControl[];
  status: GameStatus;
  orientation: GameOrientation;
  assetLocation?: string;
  thumbnailUrl?: string;
  author?: string;

  // Catalog presentation flags
  playable?: boolean;
  isNew?: boolean;
  trending?: boolean;

  // Indie & Community extensions
  isIndie?: boolean;
  developerId?: string;
  developerName?: string;
  isSponsored?: boolean;

  // Social & Community metrics
  voteCount?: number;
  rating?: number;
  ratingCount?: number;
  plays?: number;

  // Leaderboard ranking strategy
  rankingStrategy?: 'higher_is_better' | 'lower_time_is_better' | 'highest_level';
  scoreUnit?: string;
  screenshots?: string[];

  // Extended upload & execution source fields
  uploadMethod?: 'zip' | 'html' | 'embed_url' | 'raw_code';
  htmlContent?: string;
  embedUrl?: string;
  packageZipName?: string;
  codeBundle?: string;
  bundleBlobId?: string;
}
