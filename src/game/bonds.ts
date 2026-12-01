import type { Career, StoryMemory } from "./types";

/**
 * Coach, teammate and fans who remember story choices and how the season went.
 * Stored only on the local career save. Does not change odds, attributes, or difficulty.
 */
export type BondWho = "coach" | "teammate" | "fans";
export type Voice = { who: BondWho; key: string };

const MEMORY_CAP = 12;
const COACH_STORIES = new Set(["extra", "captain", "academy"]);
const TEAMMATE_STORIES = new Set(["teammate"]);
const FAN_STORIES = new Set(["press", "social"]);

export function rememberStory(career: Career, id: string, choice: "a" | "b"): Career {
  const entry: StoryMemory = { id, choice, clubId: career.clubId, year: career.year };
  const memory = [...(career.bonds?.memory ?? []).filter((item) => item.id !== id), entry].slice(-MEMORY_CAP);
  return { ...career, bonds: { memory } };
}

function lastOf(memory: StoryMemory[], pred: (item: StoryMemory) => boolean): StoryMemory | undefined {
  for (let i = memory.length - 1; i >= 0; i--) if (pred(memory[i])) return memory[i];
  return undefined;
}

function fanSeasonKey(career: Career): "bond.fans.good" | "bond.fans.poor" | null {
  if (career.growthPreview) return career.growthPreview.targetHit ? "bond.fans.good" : "bond.fans.poor";
  const last = career.history[career.history.length - 1];
  if (!last) return null;
  if (last.pos <= 4) return "bond.fans.good";
  if (last.pos >= 12) return "bond.fans.poor";
  return null;
}

/**
 * Up to three lines, one per voice the people around the player would say now, derived from
 * remembered choices and the last finished (or just-reviewed) season.
 */
export function careerVoices(career: Career): Voice[] {
  const memory = career.bonds?.memory ?? [];
  const voices: Voice[] = [];

  const teammate = lastOf(memory, (item) => TEAMMATE_STORIES.has(item.id) && item.clubId === career.clubId);
  if (teammate) voices.push({ who: "teammate", key: `bond.teammate.${teammate.choice}` });

  const coach = lastOf(
    memory,
    (item) => COACH_STORIES.has(item.id) && (item.clubId === career.clubId || item.id === "extra"),
  );
  if (coach) voices.push({ who: "coach", key: `bond.${coach.id}.${coach.choice}` });

  const press = lastOf(memory, (item) => item.id === "press");
  const social = lastOf(memory, (item) => item.id === "social");
  if (press?.choice === "b") {
    const hit = career.growthPreview?.targetHit;
    const last = career.history[career.history.length - 1];
    const won = hit === true || (hit == null && last != null && last.pos <= 2);
    const lost = hit === false || (hit == null && last != null && last.pos >= 8);
    voices.push({ who: "fans", key: won ? "bond.press.b.hit" : lost ? "bond.press.b.miss" : "bond.press.b" });
  } else if (press) {
    voices.push({ who: "fans", key: "bond.press.a" });
  } else if (social) {
    voices.push({ who: "fans", key: `bond.social.${social.choice}` });
  } else {
    const season = fanSeasonKey(career);
    if (season) voices.push({ who: "fans", key: season });
  }

  const seen = new Set<BondWho>();
  return voices.filter((voice) => {
    if (seen.has(voice.who)) return false;
    seen.add(voice.who);
    return true;
  }).slice(0, 3);
}

export function isRememberedStory(id: string) {
  return COACH_STORIES.has(id) || TEAMMATE_STORIES.has(id) || FAN_STORIES.has(id);
}
