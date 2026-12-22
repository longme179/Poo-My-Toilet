import QRCode from "qrcode";
import { getClogTier, type BackdropType, type BowlStyle } from "@shared/catalog";
import type { PooPublic, ToiletPublic } from "@shared/types";
import { TRANSLATIONS, type Lang } from "../i18n/translations";

const BACKDROP_PALETTE: Record<
  BackdropType,
  { bg: string; grid: string; card: string; main: string; accent: string; ink: string; sub: string }
> = {
  subway: {
    bg: "#daf5f0",
    grid: "rgba(0,0,0,0.09)",
    card: "#ffffff",
    main: "#52e5a8",
    accent: "#ffdc58",
    ink: "#000000",
    sub: "#3f3f46",
  },
  nightclub: {
    bg: "#1d192b",
    grid: "rgba(192,132,252,0.16)",
    card: "#ffffff",
    main: "#c084fc",
    accent: "#ffdc58",
    ink: "#000000",
    sub: "#3f3f46",
  },
  washlet: {
    bg: "#fdf0d5",
    grid: "rgba(0,0,0,0.09)",
    card: "#ffffff",
    main: "#ffbe3b",
    accent: "#69db7c",
    ink: "#000000",
    sub: "#44403c",
  },
  haunted: {
    bg: "#132018",
    grid: "rgba(163,230,53,0.15)",
    card: "#ffffff",
    main: "#a3e635",
    accent: "#facc15",
    ink: "#000000",
    sub: "#3f3f46",
  },
  vaporwave: {
    bg: "#fce7f3",
    grid: "rgba(192,132,252,0.22)",
    card: "#ffffff",
    main: "#67e8f9",
    accent: "#ffdc58",
    ink: "#000000",
    sub: "#581c87",
  },
  checker: {
    bg: "#fffbeb",
    grid: "rgba(0,0,0,0.12)",
    card: "#ffffff",
    main: "#facc15",
    accent: "#ff8a5b",
    ink: "#000000",
    sub: "#44403c",
  },
  palace: {
    bg: "#faf3e0",
    grid: "rgba(168,128,42,0.16)",
    card: "#fffdf7",
    main: "#f4c430",
    accent: "#e8b923",
    ink: "#1c1917",
    sub: "#57493a",
  },
  greenhouse: {
    bg: "#f5e6d8",
    grid: "rgba(68,92,66,0.12)",
    card: "#fffaf5",
    main: "#65b887",
    accent: "#f4a261",
    ink: "#1c1917",
    sub: "#4d453b",
  },
  arcade: {
    bg: "#141c3d",
    grid: "rgba(56,189,248,0.18)",
    card: "#ffffff",
    main: "#38bdf8",
    accent: "#ffdc58",
    ink: "#000000",
    sub: "#1e293b",
  },
};

const MINI_BOWL_FILL: Record<BowlStyle, { tank: string; bowl: string; pipe: string }> = {
  classic: { tank: "#ffffff", bowl: "#f3f7fb", pipe: "#d5e0ea" },
  gold: { tank: "#ffd43b", bowl: "#ffe066", pipe: "#e6b422" },
  bidet: { tank: "#dbe4ff", bowl: "#edf2ff", pipe: "#91a7ff" },
  squat: { tank: "#e6f4ea", bowl: "#f1f8f3", pipe: "#b7d4c0" },
  outhouse: { tank: "#b97a45", bowl: "#c88a55", pipe: "#7f4f24" },
  crystal: { tank: "#a5f3fc", bowl: "#cffafe", pipe: "#67e8f9" },
  gaming: { tank: "#27272a", bowl: "#1f1f23", pipe: "#3f3f46" },
  sakura_bowl: { tank: "#ffd6e7", bowl: "#ffe4f0", pipe: "#f472b6" },
  lava: { tank: "#3b3432", bowl: "#443c39", pipe: "#7c2d12" },
  delft: { tank: "#eff6ff", bowl: "#ffffff", pipe: "#3b82f6" },
  marble: { tank: "#f8fafc", bowl: "#ffffff", pipe: "#e8b923" },
  steampunk: { tank: "#c97b42", bowl: "#d99255", pipe: "#8c4e20" },
  terrazzo: { tank: "#f5efe4", bowl: "#fffaf0", pipe: "#52e5a8" },
};

function drawNeoBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  borderW = 8,
  shadowOffset = 10,
) {
  if (shadowOffset > 0) {
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.roundRect(x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  if (borderW > 0) {
    ctx.lineWidth = borderW;
    ctx.strokeStyle = "#000000";
    ctx.stroke();
  }
}

function drawGridBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: string,
  gridColor: string,
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 3;
  const step = 64;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/** Auto-shrinks font size until text fits cleanly inside maxWidth — zero box overflow or truncation! */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight: string,
  family: string,
  color: string,
  align: CanvasTextAlign = "center",
) {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y, maxWidth);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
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

/** Draws a crisp integer-pixel scannable QR code inside a Neobrutalist card */
export function buildQrMatrix(url: string): { size: number; get: (r: number, c: number) => boolean } {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  return {
    size: qr.modules.size,
    get: (r, c) => Boolean(qr.modules.get(r, c)),
  };
}

function drawQrCard(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
  shadow = 10,
) {
  drawNeoBox(ctx, x, y, boxSize, boxSize, 10, "#ffffff", 7, shadow);
  const qr = buildQrMatrix(url);
  const quiet = Math.max(16, Math.round(boxSize * 0.09));
  const inner = boxSize - quiet * 2;
  const cell = Math.floor(inner / qr.size);
  const gridPx = cell * qr.size;
  const startX = Math.round(x + (boxSize - gridPx) / 2);
  const startY = Math.round(y + (boxSize - gridPx) / 2);

  ctx.fillStyle = "#000000";
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.get(r, c)) {
        ctx.fillRect(startX + c * cell, startY + r * cell, cell, cell);
      }
    }
  }
}

/** Draws a clean Neobrutalist side-view cutaway toilet + cute cartoon swirl poo (zero OS emoji artifacts) */
function drawMiniCutawayToilet(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bowlStyle: BowlStyle,
  waterColor: string,
) {
  const pal = MINI_BOWL_FILL[bowlStyle];
  ctx.save();
  ctx.translate(cx - 180, cy - 145);
  ctx.scale(1.15, 1.15);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Floor line
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, 240);
  ctx.lineTo(310, 240);
  ctx.stroke();

  // Rubber duck on tank lid
  ctx.fillStyle = "#ffdc58";
  ctx.beginPath();
  ctx.ellipse(66, 48, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(78, 32, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff7a00";
  ctx.beginPath();
  ctx.moveTo(89, 30);
  ctx.lineTo(100, 34);
  ctx.lineTo(89, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(82, 30, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Left tank + lid
  ctx.fillStyle = pal.tank;
  ctx.beginPath();
  ctx.roundRect(24, 62, 82, 86, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(18, 52, 94, 14, 4);
  ctx.fill();
  ctx.stroke();
  // Flush handle
  ctx.fillStyle = "#ffdc58";
  ctx.beginPath();
  ctx.roundRect(68, 76, 32, 10, 3);
  ctx.fill();
  ctx.stroke();

  // Pedestal base
  ctx.fillStyle = pal.bowl;
  ctx.beginPath();
  ctx.moveTo(128, 174);
  ctx.lineTo(118, 240);
  ctx.lineTo(240, 240);
  ctx.lineTo(228, 174);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer bowl shell
  ctx.fillStyle = pal.bowl;
  ctx.beginPath();
  ctx.moveTo(104, 118);
  ctx.lineTo(264, 118);
  ctx.bezierCurveTo(260, 176, 232, 204, 184, 204);
  ctx.bezierCurveTo(136, 204, 108, 176, 104, 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // S-trap cutaway pipe
  ctx.fillStyle = pal.pipe;
  ctx.beginPath();
  ctx.moveTo(168, 192);
  ctx.lineTo(168, 224);
  ctx.lineTo(134, 224);
  ctx.lineTo(134, 240);
  ctx.lineTo(198, 240);
  ctx.lineTo(198, 192);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cutaway inner cavity + water
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(118, 122);
  ctx.bezierCurveTo(122, 170, 146, 194, 184, 194);
  ctx.bezierCurveTo(222, 194, 246, 170, 250, 122);
  ctx.closePath();
  ctx.fillStyle = "#edf6fb";
  ctx.fill();
  ctx.clip();

  // Rippling water
  ctx.fillStyle = waterColor;
  ctx.beginPath();
  ctx.moveTo(112, 150);
  ctx.quadraticCurveTo(148, 140, 184, 150);
  ctx.quadraticCurveTo(220, 160, 256, 148);
  ctx.lineTo(256, 204);
  ctx.lineTo(112, 204);
  ctx.closePath();
  ctx.fill();

  // Cute cartoon swirl poo splashing inside
  ctx.fillStyle = "#8a5027";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(184, 166, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(184, 152, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(171, 145);
  ctx.quadraticCurveTo(182, 122, 192, 132);
  ctx.quadraticCurveTo(200, 140, 196, 145);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cute eyes & smile
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(176, 156, 3.2, 0, Math.PI * 2);
  ctx.arc(192, 156, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(184, 161, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Wave surface black stroke
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(112, 150);
  ctx.quadraticCurveTo(148, 140, 184, 150);
  ctx.quadraticCurveTo(220, 160, 256, 148);
  ctx.stroke();
  ctx.restore();

  // Front cutaway rim caps
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(102, 114, 22, 11, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(244, 114, 22, 11, 5);
  ctx.fill();
  ctx.stroke();

  // Splash droplets flying up!
  ctx.fillStyle = waterColor;
  ctx.lineWidth = 3.5;
  [
    [152, 102, 6],
    [216, 98, 7],
    [190, 86, 5],
  ].forEach(([dx, dy, dr]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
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

  // 1. Neobrutalist graph-grid backdrop
  drawGridBackground(ctx, 1080, 1920, pal.bg, pal.grid);

  // 2. Main Neobrutalist Card
  drawNeoBox(ctx, 76, 126, 928, 1660, 16, pal.card, 10, 16);

  // 3. Top Brand Badge
  drawNeoBox(ctx, 250, 186, 580, 88, 10, pal.main, 7, 8);
  drawFittedText(
    ctx,
    t.appName.toUpperCase(),
    540,
    231,
    520,
    42,
    26,
    "900",
    '"Be Vietnam Pro", sans-serif',
    "#000000",
  );

  // 4. Owner Toilet Title (auto-wrapped + fitted)
  ctx.fillStyle = pal.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '900 68px "Be Vietnam Pro", sans-serif';
  const titleLines = wrapLines(ctx, t.toiletTitle(toilet.ownerName), 800, 2);
  const titleBaseY = titleLines.length === 1 ? 372 : 346;
  titleLines.forEach((line, idx) => {
    drawFittedText(
      ctx,
      line,
      540,
      titleBaseY + idx * 78,
      820,
      68,
      36,
      "900",
      '"Be Vietnam Pro", sans-serif',
      "#000000",
    );
  });

  // 5. Crisp Vector Side-View Cutaway Toilet Illustration
  drawMiniCutawayToilet(ctx, 540, 620, toilet.bowlStyle, clog.waterColor);

  // 6. Auto-fitted Clog & Poo Count Pill (NEVER overflows box edges!)
  drawNeoBox(ctx, 134, 836, 812, 92, 10, "#f5efe3", 6, 8);
  const statusText = `${t.pooCountLabel(toilet.pooCount)}  •  ${t.clogTiers[clog.key]}`;
  drawFittedText(
    ctx,
    statusText,
    540,
    883,
    756,
    36,
    22,
    "800",
    '"Be Vietnam Pro", sans-serif',
    "#000000",
  );

  // 7. Invite Prompt
  const ctaText =
    lang === "vi"
      ? "Quét mã QR hoặc mở link để thả cục + gửi lời nhắn bí mật!"
      : "Scan QR or visit link to drop a poo & leave a secret note!";
  ctx.font = '800 38px "Be Vietnam Pro", sans-serif';
  const subLines = wrapLines(ctx, ctaText, 800, 2);
  subLines.forEach((line, idx) => {
    drawFittedText(
      ctx,
      line,
      540,
      1006 + idx * 52,
      800,
      38,
      24,
      "800",
      '"Be Vietnam Pro", sans-serif',
      pal.sub,
    );
  });

  // 8. Prominent Scannable QR Code Card
  const qrSize = 310;
  const qrX = Math.round((1080 - qrSize) / 2);
  const qrY = 1138;
  drawQrCard(ctx, shareUrl, qrX, qrY, qrSize, 12);
  drawFittedText(
    ctx,
    lang === "vi" ? "QUÉT MÃ QR ĐỂ THẢ CỤC!" : "SCAN QR TO DROP A POO!",
    540,
    1496,
    780,
    28,
    20,
    "700",
    '"Space Mono", monospace',
    "#000000",
  );

  // 9. Full Untruncated Share URL Box (auto-fitted, zero slug cut-off!)
  drawNeoBox(ctx, 126, 1554, 828, 110, 10, pal.accent, 7, 10);
  const cleanUrl = shareUrl.replace(/^https?:\/\//, "");
  drawFittedText(
    ctx,
    cleanUrl,
    540,
    1610,
    776,
    34,
    20,
    "700",
    '"Space Mono", monospace',
    "#000000",
  );

  // Footer credit
  drawFittedText(
    ctx,
    "POO MY TOILET! // MADE BY LONGME",
    540,
    1730,
    760,
    22,
    16,
    "700",
    '"Space Mono", monospace',
    "#52525b",
  );

  triggerDownload(canvas, `poo-my-toilet-${toilet.slug}.png`);
}

export function downloadTpRoastCard(
  toilet: ToiletPublic,
  poo: PooPublic,
  shareUrl: string,
  lang: Lang,
): void {
  const t = TRANSLATIONS[lang];
  const pal = BACKDROP_PALETTE[toilet.backdrop];
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Neobrutalist grid backdrop
  drawGridBackground(ctx, 1080, 1080, pal.bg, pal.grid);

  // Perforated Neobrutalist Toilet Paper Sheet
  drawNeoBox(ctx, 72, 72, 936, 936, 14, "#fffef7", 10, 16);

  // Subtle TP dimple dots
  ctx.fillStyle = "rgba(0, 0, 0, 0.06)";
  for (let gx = 104; gx < 984; gx += 32) {
    for (let gy = 104; gy < 984; gy += 32) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bold dashed perforation lines
  ctx.save();
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(106, 198);
  ctx.lineTo(974, 198);
  ctx.moveTo(106, 774);
  ctx.lineTo(974, 774);
  ctx.stroke();
  ctx.restore();

  // Header
  drawFittedText(
    ctx,
    t.toiletTitle(toilet.ownerName).toUpperCase(),
    540,
    140,
    820,
    40,
    24,
    "900",
    '"Be Vietnam Pro", sans-serif',
    "#000000",
  );

  // Handwritten Message Body
  ctx.font = '400 56px "Patrick Hand", cursive, sans-serif';
  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const msg = poo.message ?? "";
  const lines = wrapLines(ctx, msg, 790, 7);
  const lineH = 68;
  const blockH = lines.length * lineH;
  const startY = 486 - blockH / 2 + lineH / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 540, startY + idx * lineH, 810);
  });

  // Bottom Left: Sender + Poo Type + Full URL
  const from = poo.isAnonymous ? t.anonymousName : poo.senderName;
  drawFittedText(
    ctx,
    `${t.poos[poo.pooType].toUpperCase()}`,
    114,
    832,
    620,
    30,
    20,
    "900",
    '"Be Vietnam Pro", sans-serif',
    "#000000",
    "left",
  );
  drawFittedText(
    ctx,
    `${t.tpFromLabel}: ${from}`,
    114,
    878,
    620,
    28,
    18,
    "700",
    '"Be Vietnam Pro", sans-serif',
    "#3f3f46",
    "left",
  );
  const cleanUrl = shareUrl.replace(/^https?:\/\//, "");
  drawFittedText(
    ctx,
    cleanUrl,
    114,
    934,
    620,
    22,
    15,
    "700",
    '"Space Mono", monospace',
    "#000000",
    "left",
  );

  // Bottom Right: Scannable QR Code!
  drawQrCard(ctx, shareUrl, 796, 804, 166, 8);

  triggerDownload(canvas, `tp-note-${poo.id}.png`);
}
