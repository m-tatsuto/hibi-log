import type { State, RecordHead } from './common';
import type { Season } from './season';

export const seasonNames = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
export const seasons = Object.keys(seasonNames) as Season[];

export function chapterDays(dates: string[], year: string, state: State, seasonOf: (date: string) => Season) {
  const work = new Map<string, RecordHead>();
  // State is newest first. A bookmark takes priority over the last entry of the day.
  for (const record of state.entries) {
    if (record.archived || !record.date.startsWith(year + '-')) continue;
    const current = work.get(record.date);
    if (!current || (!current.bookmarked && record.bookmarked)) work.set(record.date, record);
  }
  return seasons.map((season) => {
    const options = dates.filter((date) => date.startsWith(year + '-') && seasonOf(date) === season);
    let selected = '';
    let best = -1;
    for (const date of options) {
      const { note, title } = state.days[date] ?? {};
      const score = (note ? 4 : 0) + (title ? 2 : 0) + (work.get(date)?.bookmarked ? 1 : 0);
      if (score >= best) {
        selected = date;
        best = score;
      }
    }
    return { season, options, selected, work };
  });
}
