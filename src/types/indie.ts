import { GameDimension, GameEngine, GameControl, GameOrientation } from './game';

export interface DeveloperProfile {
  id: string;
  userId?: string;
  name: string;
  teamName?: string;
  avatarUrl?: string;
  bio: string;
  portfolioUrl?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    discord?: string;
    youtube?: string;
  };
  publishedGamesCount: number;
  totalVotes?: number;
  verified?: boolean;
  createdAt: string;
}

export type IndieSubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'changes_requested';

export interface IndieSubmission {
  id: string;
  developerId: string;
  developerName: string;
  developerEmail: string;
  teamName?: string;
  portfolioUrl?: string;
  title: string;
  desc: string;
  detailedDesc?: string;
  categories: string[];
  gameType: GameDimension;
  engine: GameEngine;
  version: string;
  supportedControls: GameControl[];
  orientation: GameOrientation;
  thumbnailUrl?: string;
  screenshots?: string[];
  packageZipName?: string;
  entryPoint: string;
  status: IndieSubmissionStatus;
  reviewNotes?: string;
  submittedAt: string;
  reviewedAt?: string;

  // Extended upload format & source
  uploadMethod?: 'zip' | 'html' | 'embed_url' | 'raw_code';
  htmlContent?: string;
  embedUrl?: string;
  codeBundle?: string;
  bundleBlobId?: string;
}
