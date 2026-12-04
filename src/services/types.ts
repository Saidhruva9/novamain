import { UserProfile, UserRole } from '../types/user';
import { Game } from '../types/game';
import { DeveloperProfile, IndieSubmission, IndieSubmissionStatus } from '../types/indie';
import { PromotionCampaign, AdPlacement } from '../types/ads';
import { GameSocialMetrics } from '../types/voting';

export type User = UserProfile | null;
export type { UserProfile, UserRole };
export type { DeveloperProfile, IndieSubmission, IndieSubmissionStatus };
export type { PromotionCampaign, AdPlacement };
export type { GameSocialMetrics };

export interface PlayRecord {
  gameId: string;
  at: number;
}

export interface ScoreSubmission {
  gameId: string;
  score: number;
  sessionToken?: string;
  sessionDurationSec?: number;
  verified?: boolean;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  gameId: string;
  gameTitle?: string;
  userId: string;
  username: string;
  displayName: string;
  score: number;
  sessionDurationSec?: number;
  verified: boolean;
  createdAt: string;
}

/** Data-access contract for NOVA platform */
export interface DataService {
  getUser(): Promise<UserProfile | null>;
  signIn(name: string, role?: UserRole): Promise<UserProfile>;
  signInWithEmail?(email: string, password: string): Promise<UserProfile>;
  signUpWithEmail?(email: string, password: string, username: string, role?: UserRole): Promise<UserProfile>;
  signOut(): Promise<void>;

  getFavourites(): Promise<string[]>;
  toggleFavourite(gameId: string): Promise<string[]>;

  getRecent(): Promise<PlayRecord[]>;
  recordPlay(gameId: string): Promise<void>;

  getBests(): Promise<Record<string, number>>;
  saveScore(gameId: string, score: number, sessionToken?: string, sessionDurationSec?: number): Promise<void>;
  getLeaderboard?(gameId?: string, limit?: number): Promise<LeaderboardEntry[]>;

  getGames(includeDrafts?: boolean): Promise<Game[]>;
  getGame?(id: string): Promise<Game | null>;
  publishGame?(gameId: string, publish: boolean): Promise<boolean>;
  saveGame?(game: Game): Promise<Game>;
  deleteGame?(gameId: string): Promise<boolean>;

  // Arcade & Indie Separation
  getArcadeGames?(): Promise<Game[]>;
  getIndieGames?(): Promise<Game[]>;

  // Developer Profiles & Submissions
  getDeveloper?(id: string): Promise<DeveloperProfile | null>;
  getDevelopers?(): Promise<DeveloperProfile[]>;
  submitIndieGame?(submission: Omit<IndieSubmission, 'id' | 'status' | 'submittedAt'>): Promise<IndieSubmission>;
  getIndieSubmissions?(): Promise<IndieSubmission[]>;
  updateIndieSubmissionStatus?(id: string, status: IndieSubmissionStatus, reviewNotes?: string): Promise<boolean>;

  // Voting & Social Metrics
  voteGame?(gameId: string): Promise<{ voteCount: number; hasVoted: boolean }>;
  rateGame?(gameId: string, rating: number): Promise<{ averageRating: number; ratingCount: number }>;
  getGameSocialMetrics?(gameId: string): Promise<GameSocialMetrics>;

  // Promotions & Advertisement System
  getPromotions?(placement?: AdPlacement, includeInactive?: boolean): Promise<PromotionCampaign[]>;
  savePromotion?(promo: PromotionCampaign): Promise<PromotionCampaign>;
  deletePromotion?(id: string): Promise<boolean>;
  recordAdClick?(id: string): Promise<void>;
}
