export interface GameVote {
  gameId: string;
  userId: string;
  createdAt: string;
}

export interface GameRating {
  gameId: string;
  userId: string;
  rating: number; // 1 to 5
  createdAt: string;
}

export interface GameSocialMetrics {
  gameId: string;
  voteCount: number;
  averageRating: number;
  ratingCount: number;
  hasVoted?: boolean;
  userRating?: number;
}
