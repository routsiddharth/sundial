/**
 * Calculate the base score using inverted Brier Score.
 * Perfect prediction = 100, completely wrong = 0.
 */
export function calculateBaseScore(
  predictedPct: number,
  actualPct: number
): number {
  const predicted = predictedPct / 100;
  const actual = actualPct / 100;
  return (1 - Math.pow(predicted - actual, 2)) * 100;
}

/**
 * Calculate early bird multiplier based on hours elapsed since question went live.
 * Decays linearly from 1.5x (at hour 0) to ~1.0x (at hour 24).
 */
export function calculateEarlyMultiplier(hoursElapsed: number): number {
  const clamped = Math.max(0, Math.min(24, hoursElapsed));
  return 1.5 - (0.5 * clamped) / 24;
}

/**
 * Calculate rarity multiplier based on percentile rank.
 * Best predictor gets ~2.0x, worst gets ~1.0x.
 * @param rank - 1-based rank (1 = best)
 * @param totalPredictors - total number of predictors
 */
export function calculateRarityMultiplier(
  rank: number,
  totalPredictors: number
): number {
  if (totalPredictors <= 1) return 2.0;
  const percentile = (rank - 1) / (totalPredictors - 1); // 0 = best, 1 = worst
  return 2.0 - percentile;
}

/**
 * Calculate final score with all multipliers.
 */
export function calculateFinalScore(
  baseScore: number,
  earlyMultiplier: number,
  rarityMultiplier: number
): number {
  return Math.round(baseScore * earlyMultiplier * rarityMultiplier * 100) / 100;
}

/**
 * Calculate hours elapsed between two dates.
 */
export function hoursElapsed(submittedAt: Date, questionLiveAt: Date): number {
  return (submittedAt.getTime() - questionLiveAt.getTime()) / (1000 * 60 * 60);
}
