import { cname, t, type Lang } from "./i18n";
import { seasonLabel } from "./engine";
import type { CareerHighlight } from "./career-card";

const W = 1080;
const H = 1350;

type Palette = {
  paper: string;
  ink: string;
  muted: string;
  green: string;
  rule: string;
};

const COLORS: Palette = {
  paper: "#f3f1ec",
  ink: "#111418",
  muted: "#62666d",
  green: "#0b6b3a",
  rule: "#d3cfc4",
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Draw the shareable career card. Typographic only — no new art assets. */
export function drawCareerCard(ctx: CanvasRenderingContext2D, card: CareerHighlight, lang: Lang, rtl: boolean) {
  const { paper, ink, muted, green, rule } = COLORS;
  ctx.save();
  ctx.direction = rtl ? "rtl" : "ltr";
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  // faint programme rule around the edge
  ctx.strokeStyle = rule;
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  const align: CanvasTextAlign = rtl ? "right" : "left";
  const start = rtl ? W - 100 : 100;
  const end = rtl ? 100 : W - 100;
  const max = W - 200;
  ctx.textAlign = align;
  ctx.fillStyle = green;
  ctx.font = "700 36px 'STAR Display', 'Oswald', 'Heebo', sans-serif";
  ctx.fillText("STAR", start, 130);

  ctx.fillStyle = muted;
  ctx.font = "600 28px 'Heebo', sans-serif";
  ctx.fillText(t("finale.kicker", undefined, lang).toUpperCase(), start, 178);

  ctx.fillStyle = ink;
  ctx.font = "700 96px 'STAR Display', 'Oswald', 'Heebo', sans-serif";
  const nameLines = wrapLines(ctx, card.name, max);
  let y = 300;
  for (const line of nameLines.slice(0, 2)) {
    ctx.fillText(line, start, y);
    y += 100;
  }
  ctx.font = "600 36px 'Heebo', sans-serif";
  ctx.fillStyle = muted;
  ctx.fillText(`${t(`pos.${card.position}`, undefined, lang)}  ·  ${t("ageN", { n: card.age }, lang)}`, start, y + 8);

  y += 48;
  ctx.beginPath();
  ctx.moveTo(start, y);
  ctx.lineTo(end, y);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 2;
  ctx.stroke();
  y += 80;

  const stats: [string, string][] = [
    [String(card.seasons), t("finale.seasons", { n: card.seasons }, lang)],
    [String(card.peak), t("finale.peak", { n: card.peak }, lang)],
    [String(card.goals), t("finale.goals", { n: card.goals }, lang)],
    [String(card.trophies.length), t("trophies", undefined, lang)],
  ];
  const col = max / 2;
  ctx.textAlign = align;
  stats.forEach((stat, index) => {
    const colX = rtl ? start - (index % 2) * col : start + (index % 2) * col;
    const rowY = y + Math.floor(index / 2) * 150;
    ctx.fillStyle = ink;
    ctx.font = "700 72px 'STAR Display', 'Oswald', 'Heebo', sans-serif";
    ctx.fillText(stat[0], colX, rowY);
    ctx.fillStyle = muted;
    ctx.font = "600 26px 'Heebo', sans-serif";
    ctx.fillText(stat[1], colX, rowY + 42);
  });

  y += 330;
  ctx.fillStyle = muted;
  ctx.font = "600 24px 'Heebo', sans-serif";
  ctx.fillText(t("finale.clubs", undefined, lang).toUpperCase(), start, y);
  ctx.fillStyle = ink;
  ctx.font = "600 32px 'Heebo', sans-serif";
  const clubLine = card.clubs.map((club) => cname(club.name, lang)).join("  ·  ") || "—";
  y += 48;
  for (const line of wrapLines(ctx, clubLine, max).slice(0, 3)) {
    ctx.fillText(line, start, y);
    y += 42;
  }

  if (card.best) {
    y += 24;
    ctx.fillStyle = muted;
    ctx.font = "600 24px 'Heebo', sans-serif";
    ctx.fillText(t("finale.best", undefined, lang).toUpperCase(), start, y);
    const club = card.clubs.find((item) => item.id === card.best!.clubId)?.name ?? card.best.clubId;
    ctx.fillStyle = ink;
    ctx.font = "600 32px 'Heebo', sans-serif";
    ctx.fillText(
      t("finale.bestLine", { year: seasonLabel(card.best.year), club: cname(club, lang), pos: String(card.best.pos), g: card.best.goals }, lang),
      start,
      y + 48,
    );
  }

  ctx.fillStyle = green;
  ctx.font = "700 28px 'STAR Display', 'Oswald', 'Heebo', sans-serif";
  ctx.textAlign = "center";
  ctx.direction = "ltr";
  ctx.fillText("STAR  ·  FOOTBALL CAREER STORY", W / 2, H - 80);
  ctx.restore();
}

export async function careerCardBlob(card: CareerHighlight, lang: Lang, rtl: boolean): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* use fallbacks */
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  drawCareerCard(ctx, card, lang, rtl);
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("blob"))), "image/png");
  });
}

export function careerShareText(card: CareerHighlight, lang: Lang) {
  return t(
    "finale.shareText",
    {
      name: card.name,
      seasons: card.seasons,
      peak: card.peak,
      goals: card.goals,
      trophies: card.trophies.length,
    },
    lang,
  );
}

export type ShareResult = "shared" | "saved" | "copied" | "failed" | "aborted";

function fileName(card: CareerHighlight) {
  const slug = card.name.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "career";
  return `star-${slug}.png`;
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Share the career card image through the Web Share API when the device allows it.
 * Otherwise download the PNG (and copy the text if the download is not available).
 */
export async function shareCareerCard(card: CareerHighlight, lang: Lang, rtl: boolean): Promise<ShareResult> {
  const text = careerShareText(card, lang);
  let blob: Blob | null = null;
  try {
    blob = await careerCardBlob(card, lang, rtl);
  } catch {
    blob = null;
  }
  const name = fileName(card);
  try {
    if (blob && typeof File !== "undefined" && typeof navigator.share === "function") {
      const file = new File([blob], name, { type: "image/png" });
      const payload: ShareData = { files: [file], title: "STAR", text };
      if (typeof navigator.canShare !== "function" || navigator.canShare(payload)) {
        await navigator.share(payload);
        return "shared";
      }
    }
    if (typeof navigator.share === "function") {
      await navigator.share({ title: "STAR", text });
      if (blob) downloadBlob(blob, name);
      return blob ? "saved" : "shared";
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "aborted";
  }
  if (blob) {
    try {
      downloadBlob(blob, name);
      return "saved";
    } catch {
      /* fall through */
    }
  }
  try {
    if (typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return "copied";
    }
  } catch {
    /* ignore */
  }
  return "failed";
}
