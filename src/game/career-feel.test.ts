import assert from "node:assert/strict";
import { test } from "node:test";
import { rememberStory, careerVoices, isRememberedStory } from "./bonds";
import { careerHighlight, showDailyRaceCard } from "./career-card";
import { matchStoryEvents } from "./match-copy";
import { buzzForOutcome, buzzPattern } from "./haptics";
import { createCareer } from "./engine";
import { ATTR_KEYS, type Career, type MatchEvent, type MatchReport, type SeasonRecord } from "./types";

function career(): Career {
  return createCareer("Ada", "ST", "eng", 7);
}

function event(minute: number, tone: MatchEvent["tone"], text: string): MatchEvent {
  return { minute, tone, text, us: 1, them: 0 };
}

function report(events: MatchEvent[], extra: Partial<MatchReport> = {}): MatchReport {
  const empty = Object.fromEntries(ATTR_KEYS.map((key) => [key, 0])) as MatchReport["deltas"];
  return {
    fixtureId: "f1",
    competition: "league",
    round: "league",
    roundLabel: "@round.league",
    opponentName: "North End",
    home: true,
    us: 2,
    them: 1,
    missed: false,
    rating: 8.1,
    goals: 1,
    assists: 0,
    tackles: 0,
    keyPasses: 0,
    saves: 0,
    shots: 2,
    errors: 0,
    injured: false,
    events,
    deltas: empty,
    headline: "@head.goalwin",
    ...extra,
  };
}

test("remembering a story does not change attributes, form, or reputation", () => {
  const base = career();
  const next = rememberStory(base, "extra", "a");
  assert.deepEqual(next.player.attrs, base.player.attrs);
  assert.equal(next.player.morale, base.player.morale);
  assert.equal(next.player.form, base.player.form);
  assert.equal(next.reputation, base.reputation);
  assert.equal(next.bonds?.memory.at(-1)?.id, "extra");
  assert.equal(next.bonds?.memory.at(-1)?.choice, "a");
});

test("the coach, teammate and fans recall the latest relevant choice", () => {
  let c = career();
  c = rememberStory(c, "extra", "a");
  c = rememberStory(c, "teammate", "b");
  c = rememberStory(c, "press", "b");
  const keys = careerVoices(c).map((voice) => `${voice.who}:${voice.key}`);
  assert.ok(keys.includes("coach:bond.extra.a"));
  assert.ok(keys.includes("teammate:bond.teammate.b"));
  assert.ok(keys.some((key) => key.startsWith("fans:bond.press")));
  assert.equal(careerVoices(c).length, 3);
});

test("a teammate memory is left behind when the player changes club", () => {
  let c = career();
  c = rememberStory(c, "teammate", "a");
  c = { ...c, clubId: "other-club" };
  const who = careerVoices(c).map((voice) => voice.who);
  assert.ok(!who.includes("teammate"));
});

test("fans who heard a promise react to a title-winning season", () => {
  const c = rememberStory(career(), "press", "b");
  c.growthPreview = { targetHit: true } as Career["growthPreview"];
  const fans = careerVoices(c).find((voice) => voice.who === "fans");
  assert.equal(fans?.key, "bond.press.b.hit");
});

test("only the listed stories are remembered as relationships", () => {
  assert.equal(isRememberedStory("extra"), true);
  assert.equal(isRememberedStory("diet"), false);
});

test("the newspaper clipping keeps two or three notable events in minute order", () => {
  const lines = matchStoryEvents(
    report([
      event(0, "neutral", "@ev.kick"),
      event(12, "neutral", "@ev.quiet"),
      event(33, "goal", "@ev.mygoal"),
      event(54, "good", "@ev.tackle"),
      event(71, "bad", "@ev.theirgoal"),
      event(90, "neutral", "@ev.ftWin"),
    ]),
  );
  assert.deepEqual(
    lines.map((item) => item.text),
    ["@ev.mygoal", "@ev.tackle", "@ev.theirgoal"],
  );
  assert.ok(lines.every((item, index) => index === 0 || item.minute >= lines[index - 1].minute));
});

test("a missed match has no newspaper body, and quiet kickoff lines are dropped", () => {
  assert.deepEqual(matchStoryEvents(report([], { missed: true })), []);
  const onlyQuiet = matchStoryEvents(report([event(0, "neutral", "@ev.kick"), event(40, "neutral", "@ev.quiet")]));
  assert.deepEqual(onlyQuiet, []);
});

test("career highlight names clubs, peak and the best season without inventing trophies", () => {
  const c = career();
  const row = (year: number, pos: number, goals: number, ovr: number): SeasonRecord => ({
    year,
    clubId: c.clubId,
    leagueId: c.season.leagueId,
    pos,
    apps: 30,
    goals,
    avg: 7 + goals / 20,
    ovr,
  });
  c.history = [row(2026, 8, 4, 68), row(2027, 1, 14, 78)];
  c.trophies = [{ id: "league-2027", name: "@ach.league_title", year: 2027, detail: "" }];
  c.totals = { ...c.totals, seasons: 2, apps: 60, goals: 18 };
  const card = careerHighlight(c);
  assert.equal(card.peak, 78);
  assert.equal(card.best?.year, 2027);
  assert.equal(card.trophies.length, 1);
  assert.ok(card.clubs.some((club) => club.id === c.clubId));
  assert.equal(card.goals, 18);
});

test("the daily race stays large on home until a season is finished today", () => {
  assert.equal(showDailyRaceCard(null, "2026-12-01"), true);
  assert.equal(showDailyRaceCard({ date: "2026-11-30", seasons: 3 }, "2026-12-01"), true);
  assert.equal(showDailyRaceCard({ date: "2026-12-01", seasons: null }, "2026-12-01"), true);
  assert.equal(showDailyRaceCard({ date: "2026-12-01", seasons: 2 }, "2026-12-01"), false);
});

test("haptic patterns stay short and map from board outcomes without inventing results", () => {
  assert.equal(buzzForOutcome("goal"), "goal");
  assert.equal(buzzForOutcome("stop"), "stop");
  assert.equal(buzzForOutcome("miss"), "miss");
  assert.equal(buzzForOutcome("beaten"), "miss");
  assert.equal(buzzForOutcome("close"), "miss");
  assert.equal(buzzForOutcome(null), null);
  assert.ok(buzzPattern("goal").reduce((a, b) => a + b, 0) < 200);
  assert.ok(buzzPattern("miss").length <= 3);
});
