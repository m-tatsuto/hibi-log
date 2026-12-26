import type { State } from './common';

// Only include dates the user can read. Clearing the last field leaves a revision, not a memory.
export function recordedDates({ entries, days }: State, today: string) {
  const dates = new Set<string>();
  for (const { date, archived } of entries) {
    if (!archived && date <= today) dates.add(date);
  }
  for (const [date, page] of Object.entries(days)) {
    if (date <= today && (page.title || page.note)) dates.add(date);
  }
  return [...dates].sort();
}

export function drawDay(candidates: string[], seen: Set<string>, random = Math.random) {
  if (!candidates.length) return;
  let pool = candidates.filter((date) => !seen.has(date));
  if (!pool.length) {
    seen.clear();
    pool = candidates;
  }
  const date = pool[Math.floor(random() * pool.length)];
  seen.add(date);
  return date;
}
