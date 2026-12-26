export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

// Read the month directly from the journal's local YYYY-MM-DD, without a UTC conversion.
export function seasonOf(date: string): Season {
  const month = Number(date.slice(5, 7));
  if (month < 3 || month === 12) return 'winter';
  if (month < 6) return 'spring';
  if (month < 9) return 'summer';
  return 'autumn';
}
