import { getClub } from "./data";
import { overall } from "./engine";
import type { Career, PositionId, SeasonRecord, Trophy } from "./types";

export type CareerHighlight = {
  name: string;
  position: PositionId;
  age: number;
  seasons: number;
  apps: number;
  goals: number;
  caps: number;
  trophies: Trophy[];
  peak: number;
  clubs: { id: string; name: string }[];
  best: SeasonRecord | null;
};

function seasonScore(row: SeasonRecord, trophies: Trophy[]) {
  const silver = trophies.filter((item) => item.year === row.year).length;
  return silver * 12 + (20 - row.pos) * 3 + row.goals + row.avg * 2 + row.ovr * 0.05;
}

/** Clubs, peak, trophies and the best season — everything on the retirement card. */
export function careerHighlight(career: Career): CareerHighlight {
  const live = overall(career.player.position, career.player.attrs);
  const peak = career.history.reduce((best, row) => Math.max(best, row.ovr), live);
  const seen = new Set<string>();
  const clubs: { id: string; name: string }[] = [];
  for (const row of career.history) {
    if (seen.has(row.clubId)) continue;
    seen.add(row.clubId);
    clubs.push({ id: row.clubId, name: getClub(row.clubId).name });
  }
  if (!seen.has(career.clubId)) clubs.push({ id: career.clubId, name: getClub(career.clubId).name });
  let best: SeasonRecord | null = null;
  let bestScore = -Infinity;
  for (const row of career.history) {
    const score = seasonScore(row, career.trophies);
    if (score > bestScore) {
      best = row;
      bestScore = score;
    }
  }
  return {
    name: career.player.name,
    position: career.player.position,
    age: career.player.age,
    seasons: career.totals.seasons,
    apps: career.totals.apps,
    goals: career.totals.goals,
    caps: career.totals.caps,
    trophies: career.trophies,
    peak,
    clubs,
    best,
  };
}

/** True when today's daily race should sit large on the home screen (not yet finished a season). */
export function showDailyRaceCard(attempt: { date: string; seasons: number | null } | null, today: string): boolean {
  if (!attempt || attempt.date !== today) return true;
  return attempt.seasons == null;
}
