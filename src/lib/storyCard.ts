import { getClogTier, type BackdropType } from "@shared/catalog";
import type { PooPublic, ToiletPublic } from "@shared/types";
import { TRANSLATIONS, type Lang } from "../i18n/translations";

const BACKDROP_PALETTE: Record<BackdropType, { bg: string; tile: string; ink: string; accent: string }> = {
  subway: { bg: "#e7fbf4", tile: "#c7f0e2", ink: "#2b1e16", accent: "#ffbf3c" },
  nightclub: { bg: "#17132b", tile: "#2a2052", ink: "#fdfaff", accent: "#ff6b9d" },
  washlet: { bg: "#fbf1de", tile: "#ebd9ba", ink: "#3a2718", accent: "#3ad1a3" },
  haunted: { bg: "#122019", tile: "#1f3529", ink: "#ecfae8", accent: "#a8e65a" },
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(" ");
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) return lines;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    if (lines.length >= maxLines) return lines.slice(0, maxLines);
  }
  return lines.slice(0, maxLines);
}

function triggerDownload(canvas: HTMLCanvasElement, filename: string): void {
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadInviteStoryCard(toilet: ToiletPublic, shareUrl: string, lang: Lang): void {
  const t = TRANSLATIONS[lang];
  const pal = BACKDROP_PALETTE[toilet.backdrop];
  const clog = getClogTier(toilet.pooCount);

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Tile backdrop
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = pal.tile;
  ctx.lineWidth = 4;
  for (let x = 0; x < 1080; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }
  for (let y = 0; y < 1920; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Main sticker card
  ctx.fillStyle = "#2b1e16";
  drawRoundRect(ctx, 98, 224, 900, 1460, 56);
  ctx.fill();

  ctx.fillStyle = "#fffdf6";
  drawRoundRect(ctx, 84, 210, 900, 1460, 56);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#2b1e16";
  ctx.stroke();

  // Brand pill
  ctx.fillStyle = pal.accent;
  drawRoundRect(ctx, 290, 278, 500, 88, 44);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#2b1e16";
  ctx.font = '800 42px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(`🚽 ${t.appName}`, 540, 336);

  // Toilet Owner Title
  ctx.fillStyle = "#2b1e16";
  ctx.font = '800 72px "Be Vietnam Pro", sans-serif';
  const titleLines = wrapLines(ctx, t.toiletTitle(toilet.ownerName), 760, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 540, 495 + idx * 88);
  });

  // Big Cartoon Toilet & Poo emblem
  ctx.font = "270px sans-serif";
  ctx.fillText("🚽", 540, 935);
  ctx.font = "128px sans-serif";
  ctx.fillText("💩", 665, 830);

  // Clog status pill
  ctx.fillStyle = "#f4ebd7";
  drawRoundRect(ctx, 180, 1055, 720, 106, 53);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#2b1e16";
  ctx.font = '800 42px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`${t.pooCountLabel(toilet.pooCount)} · ${t.clogTiers[clog.key]}`, 540, 1122);

  // Prompt
  ctx.fillStyle = "#5b483b";
  ctx.font = '700 44px "Be Vietnam Pro", sans-serif';
  const ctaText =
    lang === "vi"
      ? "Vào thả một cục + để lại lời nhắn bí mật!"
      : "Come drop a poo & leave a secret note!";
  const subLines = wrapLines(ctx, ctaText, 760, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, 540, 1265 + idx * 60);
  });

  // Share URL box
  ctx.fillStyle = "#ffbf3c";
  drawRoundRect(ctx, 150, 1445, 780, 120, 32);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#2b1e16";
  ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
  const cleanUrl = shareUrl.replace(/^https?:\/\//, "");
  ctx.fillText(cleanUrl.slice(0, 38), 540, 1518);

  triggerDownload(canvas, `poo-my-toilet-${toilet.slug}.png`);
}

export function downloadTpRoastCard(toilet: ToiletPublic, poo: PooPublic, lang: Lang): void {
  const t = TRANSLATIONS[lang];
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#231b35";
  ctx.fillRect(0, 0, 1080, 1080);

  // TP Sheet shadow + paper
  ctx.fillStyle = "#0d0917";
  drawRoundRect(ctx, 112, 112, 880, 880, 36);
  ctx.fill();

  ctx.fillStyle = "#fffdf5";
  drawRoundRect(ctx, 96, 96, 880, 880, 36);
  ctx.fill();
  ctx.strokeStyle = "#2b1e16";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Perforation dashes
  ctx.save();
  ctx.setLineDash([18, 16]);
  ctx.strokeStyle = "#c9bda5";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(126, 210);
  ctx.lineTo(946, 210);
  ctx.moveTo(126, 855);
  ctx.lineTo(946, 855);
  ctx.stroke();
  ctx.restore();

  // Header
  ctx.fillStyle = "#2b1e16";
  ctx.textAlign = "center";
  ctx.font = '800 40px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`🚽 ${t.toiletTitle(toilet.ownerName)}`, 536, 170);

  // Message
  ctx.font = '400 58px "Patrick Hand", cursive, sans-serif';
  const msg = poo.message ?? "";
  const lines = wrapLines(ctx, msg, 740, 8);
  const startY = 315 + Math.max(0, (6 - lines.length) * 32);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 536, startY + idx * 72);
  });

  // Footer
  const from = poo.isAnonymous ? t.anonymousName : poo.senderName;
  ctx.fillStyle = "#6c5a4f";
  ctx.font = '700 34px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`💩 ${t.poos[poo.pooType]} — ${t.tpFromLabel}: ${from}`, 536, 922);

  triggerDownload(canvas, `tp-note-${poo.id}.png`);
}
