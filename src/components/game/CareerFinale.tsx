import { useMemo, useState, type ReactNode } from "react";
import { Trophy } from "lucide-react";
import { careerHighlight } from "@/game/career-card";
import { careerShareText, shareCareerCard } from "@/game/share-career";
import { getClub } from "@/game/data";
import { seasonLabel } from "@/game/engine";
import { cname, type Lang } from "@/game/i18n";
import type { Career } from "@/game/types";

export function CareerFinale({
  career,
  lang,
  portrait,
  tr,
  text,
}: {
  career: Career;
  lang: Lang;
  portrait?: ReactNode;
  tr: (key: string, vars?: Record<string, string | number>) => string;
  text: (raw: string) => string;
}) {
  const card = useMemo(() => careerHighlight(career), [career]);
  const [state, setState] = useState<"idle" | "shared" | "saved" | "copied" | "failed">("idle");
  const rtl = lang === "he";
  const message = careerShareText(card, lang);
  const bestClub = card.best ? getClub(card.best.clubId).name : "";

  async function share() {
    const result = await shareCareerCard(card, lang, rtl);
    if (result === "aborted") return;
    setState(result === "shared" || result === "saved" || result === "copied" || result === "failed" ? result : "failed");
  }

  const shareLabel =
    state === "saved" ? tr("finale.saved") : state === "copied" ? tr("copied") : tr("finale.share");

  return (
    <section className="finale-card" data-career-finale>
      <div className="finale-inner">
        <p className="finale-kicker">STAR · {tr("finale.kicker")}</p>
        <div className="finale-hero">
          {portrait ? <div className="finale-portrait">{portrait}</div> : null}
          <div className="finale-id">
            <h2 className="finale-name">{card.name}</h2>
            <p className="finale-meta">
              {tr(`pos.${card.position}`)} · {tr("ageN", { n: card.age })}
            </p>
          </div>
        </div>
        <dl className="finale-stats">
          <div>
            <dt>{tr("season")}</dt>
            <dd className="num">{card.seasons}</dd>
          </div>
          <div>
            <dt>{tr("ovr")}</dt>
            <dd className="num">{card.peak}</dd>
          </div>
          <div>
            <dt>{tr("goals")}</dt>
            <dd className="num">{card.goals}</dd>
          </div>
          <div>
            <dt>{tr("trophies")}</dt>
            <dd className="num">{card.trophies.length}</dd>
          </div>
        </dl>
        <p className="finale-clubs">
          <span className="finale-label">{tr("finale.clubs")}</span>
          {card.clubs.map((club) => cname(club.name, lang)).join(" · ") || "—"}
        </p>
        {card.best ? (
          <p className="finale-best">
            <span className="finale-label">{tr("finale.best")}</span>
            {tr("finale.bestLine", {
              year: seasonLabel(card.best.year),
              club: cname(bestClub, lang),
              pos: String(card.best.pos),
              g: card.best.goals,
            })}
          </p>
        ) : null}
        {card.trophies.length ? (
          <ul className="finale-cups">
            {card.trophies.slice(0, 6).map((trophy) => (
              <li key={trophy.id}>
                <Trophy className="size-4 text-trophy" aria-hidden="true" />
                {text(trophy.name)}
              </li>
            ))}
          </ul>
        ) : null}
        <button type="button" className="btn-light mt-4 h-12 w-full" data-share-career onClick={() => void share()}>
          {shareLabel}
        </button>
        {state === "failed" ? <p className="finale-fallback select-all whitespace-pre-line">{message}</p> : null}
      </div>
    </section>
  );
}
