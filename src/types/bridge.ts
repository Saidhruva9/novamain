/**
 * NOVA Game Communication Bridge - Type Definitions & Schemas
 * Standardized postMessage communication protocol between NOVA portal and games.
 */

export const NOVA_BRIDGE_CHANNEL = 'nova:game-bridge';
export const NOVA_BRIDGE_VERSION = '1.0.0';

// Events dispatched from Game -> NOVA Platform
export type NovaGameEventType =
  | 'GAME_READY'
  | 'GAME_STARTED'
  | 'SCORE_UPDATED'
  | 'GAME_COMPLETED'
  | 'GAME_EXITED';

// Events dispatched from NOVA Platform -> Game
export type NovaPlatformEventType =
  | 'NOVA_INIT'
  | 'NOVA_PAUSE'
  | 'NOVA_RESUME'
  | 'NOVA_RESTART';

// Generic typed message envelope
export interface NovaMessageEnvelope<T = unknown> {
  channel: typeof NOVA_BRIDGE_CHANNEL;
  version: typeof NOVA_BRIDGE_VERSION;
  type: NovaGameEventType | NovaPlatformEventType;
  gameId: string;
  sessionToken: string;
  timestamp: number;
  payload: T;
}

// Payload schemas
export interface GameReadyPayload {
  engine?: string;
  version?: string;
  capabilities?: string[];
}

export interface GameStartedPayload {
  level?: number;
  mode?: string;
}

export interface ScoreUpdatedPayload {
  score: number;
  level?: number;
  delta?: number;
}

export interface GameCompletedPayload {
  finalScore: number;
  level?: number;
  durationSeconds?: number;
  victory?: boolean;
  reason?: string;
}

export interface GameExitedPayload {
  reason?: 'user_quit' | 'game_over' | 'completed';
}

export interface NovaInitPayload {
  playerName?: string;
  playerId?: string;
  personalBest?: number;
  soundEnabled?: boolean;
}

// Session tracking state in portal
export type GameSessionState = 'initializing' | 'ready' | 'playing' | 'paused' | 'completed';

export interface ActiveGameSession {
  gameId: string;
  sessionToken: string;
  state: GameSessionState;
  startedAt?: number;
  lastScore: number;
  personalBest: number;
  durationSeconds: number;
  verified: boolean;
}
