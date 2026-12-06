// THE WORLD — Sunday 6 December 2026
// A newspaper front page summing up the day's world news, drawn entirely
// in code. Writes /output/entry.png (1024x1024, deterministic PNG).
// Node 22, standard library only (node:zlib, node:fs).

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: RGB = [246, 241, 229];
const INK: RGB = [20, 20, 20];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [27, 58, 92];
const SKY: RGB = [176, 208, 224];
const SEA: RGB = [46, 111, 142];
const SAND: RGB = [214, 196, 158];
const GREY: RGB = [110, 110, 105];
const WHITE: RGB = [255, 255, 255];
const FLAME: RGB = [214, 92, 32];
const GOLD: RGB = [196, 148, 44];

type RGB = [number, number, number];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) set(i, j, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
}
// Filled triangle (scanline).
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      for (let x = Math.ceil(lo); x <= Math.floor(hi); x++) set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, "#" = on. Uppercase + digits + punctuation.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "\u2022": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale; // 5px glyph + 1px gap, no trailing gap
}
function drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const g = FONT[ch] ?? FONT["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "1") rect(x + col * scale, y + r * scale, scale, scale, c);
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(up[i], x + i * 6 * scale, y, scale, c);
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
// Greedy word wrap; returns lines that fit maxW px at the given scale.
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.toUpperCase().split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, leading: number): number {
  const lines = wrap(s, maxW, scale);
  lines.forEach((ln, i) => drawText(ln, x, y + i * leading, scale, c));
  return y + lines.length * leading;
}

// ---------------------------------------------------------------- illustrations
// Lead art: a jet over the strait at dusk, drone boat below.
function drawLeadArt(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  disc(x + w - 52, y + 42, 26, GOLD); // low sun
  rect(x, y + Math.floor(h * 0.62), w, h - Math.floor(h * 0.62), SEA);
  // waves
  for (let i = 0; i < 5; i++) {
    const wy = y + Math.floor(h * 0.66) + i * 14;
    for (let wx = x + 8 + (i % 2) * 22; wx < x + w - 20; wx += 44)
      hline(wx, wy, 22, WHITE, 2);
  }
  // strait coastline (sand strip, bottom right)
  tri(x + w - 130, y + h, x + w, y + h, x + w, y + Math.floor(h * 0.78), SAND);
  // jet silhouette (side profile, flying left-to-right, nose right)
  const jx = x + 30;
  const jy = y + 78;
  tri(jx, jy + 10, jx + 150, jy + 2, jx + 150, jy + 18, INK); // fuselage
  tri(jx + 150, jy + 2, jx + 196, jy + 8, jx + 150, jy + 18, INK); // nose
  tri(jx + 112, jy + 3, jx + 128, jy - 8, jx + 142, jy + 3, WHITE); // canopy
  tri(jx + 70, jy + 8, jx + 96, jy + 38, jx + 128, jy + 10, INK); // swept main wing
  tri(jx + 24, jy + 6, jx + 40, jy - 16, jx + 54, jy + 8, INK); // tail fin
  tri(jx + 128, jy + 12, jx + 148, jy + 28, jx + 150, jy + 14, INK); // tailplane
  // drone boat on the water
  const bx = x + 96;
  const by = y + Math.floor(h * 0.8);
  tri(bx, by, bx + 96, by, bx + 84, by + 14, INK);
  rect(bx + 34, by - 12, 22, 12, INK);
  rect(bx + 40, by - 20, 4, 8, INK);
  // caption
  drawText("A DRONE BOAT PICKED UP THE PILOT", x + 6, y + h - 24, 1, WHITE);
}

// Flame icon for the tunnel fire panel.
function drawFlame(x: number, y: number, s: number): void {
  tri(x, y + 7 * s, x + 3 * s, y, x + 5 * s, y + 7 * s, FLAME);
  tri(x + s, y + 7 * s, x + 3 * s, y + 3 * s, x + 4 * s, y + 7 * s, GOLD);
  rect(x, y + 7 * s, 5 * s, s, FLAME);
}
// Mountain / mine icon for the Reko Diq panel.
function drawMine(x: number, y: number, s: number): void {
  tri(x, y + 7 * s, x + 3 * s, y, x + 6 * s, y + 7 * s, NAVY);
  tri(x + 2 * s, y + 7 * s, x + 3 * s, y + 4 * s, x + 4 * s, y + 7 * s, WHITE);
  rect(x, y + 7 * s, 6 * s, s, INK);
}
// Scales of justice icon for the execution panel.
function drawScales(x: number, y: number, s: number): void {
  rect(x + 3 * s, y, s, 7 * s, INK);
  rect(x, y, 7 * s, s, INK);
  tri(x, y + 2 * s, x + 2 * s, y + 2 * s, x + s, y + 5 * s, INK);
  tri(x + 5 * s, y + 2 * s, x + 7 * s, y + 2 * s, x + 6 * s, y + 5 * s, INK);
  rect(x, y + 7 * s, 7 * s, s, INK);
}
// Podium / star icon for the politics panel.
function drawStar(x: number, y: number, s: number): void {
  tri(x + 3 * s, y, x + 4 * s, y + 2 * s, x + 2 * s, y + 2 * s, GOLD);
  tri(x + 2 * s, y + 2 * s, x + 6 * s, y + 2 * s, x + 3 * s, y + 4 * s, GOLD);
  tri(x + 3 * s, y + 4 * s, x + 5 * s, y + 7 * s, x + 2 * s, y + 5 * s, GOLD);
  tri(x + 2 * s, y + 5 * s, x, y + 3 * s, x + 2 * s, y + 2 * s, GOLD);
  tri(x + 4 * s, y + 2 * s, x + 7 * s, y + 3 * s, x + 5 * s, y + 5 * s, GOLD);
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- page layout
function drawPage(): void {
  fill(PAPER);
  const MX = 30; // margin
  const CW = W - 2 * MX; // content width 964

  // --- top dateline bar
  drawTextCentered("SUNDAY 6 DECEMBER 2026", W / 2, 26, 2, INK);
  hline(MX, 52, CW, INK, 2);

  // --- masthead
  drawTextCentered("THE WORLD", W / 2, 62, 13, INK);
  drawTextCentered("THE DAY'S WORLD NEWS - IN ONE PAGE", W / 2, 168, 2, RED);
  hline(MX, 196, CW, INK, 4);
  hline(MX, 202, CW, INK, 1);

  // --- lead story: text left, art right
  const LY = 218;
  const ART_X = 668;
  const ART_W = W - MX - ART_X; // 326
  const ART_H = 296;
  drawText("LEAD STORY  -  THE GULF", MX, LY, 2, RED);
  drawText("F-16 DOWN OVER", MX, LY + 30, 7, INK);
  drawText("HORMUZ", MX, LY + 30 + 52, 7, INK);
  drawText("PILOT SAVED BY DRONE BOAT", MX, LY + 30 + 52 + 54, 3, RED);
  drawPara(
    "A US F-16 WENT DOWN NEAR THE STRAIT OF HORMUZ ON FRIDAY. THE PILOT EJECTED AND WAS PICKED UP BY AN UNMANNED DRONE BOAT. IRAN SAYS IT WAS FRIENDLY FIRE. THE US SAYS THE CAUSE IS STILL UNDER INVESTIGATION.",
    MX, LY + 178, 610, 2, INK, 19,
  );
  drawLeadArt(ART_X, LY + 4, ART_W, ART_H);
  hline(MX, LY + 312, CW, INK, 2);

  // --- second row: four panels, 2 x 2
  const GY = LY + 330; // 548
  const PW = Math.floor((CW - 24) / 2); // 470
  const PH = 196;
  const GX = MX + PW + 24;

  function panel(x: number, y: number, kicker: string, headline: string, body: string, icon: (ix: number, iy: number, s: number) => void): void {
    rect(x, y, PW, PH, WHITE);
    hline(x, y, PW, INK, 3);
    icon(x + PW - 42, y + 12, 5);
    drawText(kicker, x + 12, y + 12, 2, RED);
    const hl = wrap(headline, PW - 24 - 48, 4);
    hl.forEach((ln, i) => drawText(ln, x + 12, y + 40 + i * 32, 4, INK));
    drawPara(body, x + 12, y + 40 + hl.length * 32 + 6, PW - 24, 2, INK, 19);
  }

  panel(MX, GY, "CHINA", "26 KILLED IN TUNNEL FIRE", "A TRUCK CAUGHT FIRE IN THE JIKENG TUNNEL IN FUJIAN. THICK SMOKE TRAPPED DRIVERS INSIDE. THE DEADLIEST ROAD TUNNEL FIRE IN YEARS.", drawFlame);
  panel(GX, GY, "PAKISTAN", "GUNMEN STORM GOLD MINE", "EIGHT HOSTAGES DIED IN AN ATTACK ON THE REKO DIQ COPPER AND GOLD MINE IN BALOCHISTAN. ABOUT 950 WORKERS WERE RESCUED.", drawMine);
  panel(MX, GY + PH + 16, "UNITED STATES", "FORT HOOD GUNMAN EXECUTED", "NIDAL HASAN, WHO SHOT DEAD 13 PEOPLE AT FORT HOOD IN 2009, WAS PUT TO DEATH BY FIRING SQUAD IN TEXAS.", drawScales);
  panel(GX, GY + PH + 16, "WASHINGTON", "TRUMP DEFENDS HIS RECORD", "AT THE REAGAN LIBRARY THE PRESIDENT DEFENDED HIS FOREIGN POLICY. THE UK SPY CHIEF PUT RUSSIAN DEAD IN UKRAINE AT OVER 600,000.", drawStar);

  // --- footer
  const FY = GY + 2 * PH + 16 + 14; // 986
  hline(MX, FY - 8, CW, INK, 2);
  drawTextCentered("THE WORLD  -  SUNDAY 6 DECEMBER 2026  -  ALL THE DAY'S NEWS IN ONE PAGE", W / 2, FY + 2, 2, GREY);
}

// ---------------------------------------------------------------- main
function main(): void {
  drawPage();
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/entry.png`, encodePNG());
}

main();
