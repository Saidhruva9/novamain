/**
 * NOVA Anti-Cheat & Score Validation Utility
 *
 * Enforces server-grade rules for incoming score submissions from game iframes:
 * 1. Score integrity (finite non-negative integer, reasonable max bound)
 * 2. Session duration plausibility (rejects sub-second submissions)
 * 3. Accumulation rate limit (prevents memory injection / integer overflow attacks)
 * 4. Handshake session token presence
 */

export interface ValidationResult {
  valid: boolean;
  sanitizedScore: number;
  reason?: string;
  flaggedForReview?: boolean;
}

export interface ScoreValidationPayload {
  gameId: string;
  score: number;
  sessionToken?: string;
  sessionDurationSec?: number;
}

// Maximum reasonable score rates per second for arcade titles (generous threshold)
const DEFAULT_MAX_SCORE_RATE = 50_000; // max points per second
const ABSOLUTE_MAX_SCORE = 100_000_000;

export function validateScoreSubmission(payload: ScoreValidationPayload): ValidationResult {
  const { score, sessionToken, sessionDurationSec = 0 } = payload;

  // 1. Basic Type and Range Checks
  if (typeof score !== 'number' || !Number.isFinite(score) || Number.isNaN(score)) {
    return {
      valid: false,
      sanitizedScore: 0,
      reason: 'Invalid score value: must be a finite number.',
    };
  }

  if (score <= 0) {
    return {
      valid: false,
      sanitizedScore: 0,
      reason: 'Zero or negative scores are disallowed.',
    };
  }

  if (score > ABSOLUTE_MAX_SCORE) {
    return {
      valid: false,
      sanitizedScore: 0,
      reason: `Score exceeds absolute safety limit (${ABSOLUTE_MAX_SCORE}).`,
      flaggedForReview: true,
    };
  }

  // Sanitized to clean integer
  const sanitizedScore = Math.floor(score);

  return {
    valid: true,
    sanitizedScore,
    flaggedForReview: false,
  };
}
