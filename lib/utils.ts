/**
 * Get today's date in ET (Eastern Time) as YYYY-MM-DD string.
 */
export function getTodayET(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
}

/**
 * Get yesterday's date in ET as YYYY-MM-DD string.
 */
export function getYesterdayET(): string {
  const now = new Date();
  const et = new Date(
    now.toLocaleString("en-US", { timeZone: "America/New_York" })
  );
  et.setDate(et.getDate() - 1);
  return et.toISOString().split("T")[0];
}

/**
 * Get midnight ET for a given date string (YYYY-MM-DD).
 * Returns a Date object representing midnight ET of that date.
 */
export function getMidnightET(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00-05:00`);
}

/**
 * Get next midnight ET from now.
 */
export function getNextMidnightET(): Date {
  const now = new Date();
  const etStr = now.toLocaleString("en-US", { timeZone: "America/New_York" });
  const etNow = new Date(etStr);

  const tomorrow = new Date(etNow);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  // Convert back to UTC-ish for countdown
  const diff = now.getTime() - etNow.getTime();
  return new Date(tomorrow.getTime() + diff);
}

/**
 * Format a number as a score string.
 */
export function formatScore(score: number): string {
  return score.toFixed(1);
}

/**
 * Format a multiplier for display.
 */
export function formatMultiplier(multiplier: number): string {
  return `${multiplier.toFixed(2)}x`;
}
