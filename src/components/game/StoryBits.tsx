import { careerVoices } from "@/game/bonds";
import { matchStoryEvents } from "@/game/match-copy";
import type { Career, MatchReport } from "@/game/types";

type Tr = (key: string, vars?: Record<string, string | number>) => string;

function paperLine(raw: string, minute: number, text: (s: string) => string) {
  const shown = text(raw);
  if (!shown.includes("|")) return shown;
  const bag = shown.split("|").map((part) => part.trim()).filter(Boolean);
  return bag[minute % bag.length] ?? bag[0] ?? shown;
}

export function Voices({ career, tr, compact = false }: { career: Career; tr: Tr; compact?: boolean }) {
  const voices = careerVoices(career);
  if (!voices.length) return null;
  return (
    <ul className={`voice-list${compact ? " is-compact" : ""}`} data-career-voices>
      {voices.map((voice) => (
        <li key={voice.key} data-voice={voice.who}>
          <span className="voice-who">{tr(`bond.${voice.who}`)}</span>
          <p>{tr(voice.key)}</p>
        </li>
      ))}
    </ul>
  );
}

export function NewspaperClip({
  report,
  tr,
  text,
}: {
  report: MatchReport;
  tr: Tr;
  text: (raw: string) => string;
}) {
  const lines = matchStoryEvents(report);
  if (!lines.length && !report.headline) return null;
  return (
    <article className="paper-clip" data-match-paper>
      <p className="paper-kicker">{tr("paper.kicker")}</p>
      <h3 className="paper-hed">{text(report.headline)}</h3>
      {lines.length ? (
        <ul className="paper-lines">
          {lines.map((event, index) => (
            <li key={`${event.minute}-${event.text}-${index}`}>
              <span className="paper-min num">{tr("paper.minute", { n: event.minute })}</span>
              <span>{paperLine(event.text, event.minute, text)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
