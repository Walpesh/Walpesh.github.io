import type { LoadedSprite } from "./assets.ts";
import { drawFrame } from "./assets.ts";
import { CONFIG } from "./config.ts";
import type { Sim } from "./sim.ts";

export interface Flake {
  x: number;
  y: number;
  s: number;
  v: number;
  drift: number;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

const SKY = ["#14132b", "#1a1d45", "#24315f", "#2c3d72", "#3a4d86"];
const INK = "#1a1630";
const CREAM = "#fff4e4";
const BLUSH = "#f3b6d4";
const LILAC = "#c9b6f5";
const GOLD = "#f0c96a";
const MINT = "#9ee0c8";

export function makeSnow(count = 42): Flake[] {
  const flakes: Flake[] = [];
  for (let i = 0; i < count; i += 1) {
    flakes.push({
      x: Math.random() * CONFIG.worldW,
      y: Math.random() * CONFIG.worldH,
      s: 1 + Math.floor(Math.random() * 3),
      v: 18 + Math.random() * 36,
      drift: Math.random() * Math.PI * 2,
    });
  }
  return flakes;
}

export function updateSnow(flakes: Flake[], dt: number, wind: number): void {
  for (const flake of flakes) {
    flake.y += flake.v * dt;
    flake.x += Math.sin(flake.drift + flake.y * 0.02) * 10 * dt + wind * dt;
    flake.drift += dt;
    if (flake.y > CONFIG.worldH + 4) {
      flake.y = -6;
      flake.x = Math.random() * CONFIG.worldW;
    }
    if (flake.x < -8) flake.x = CONFIG.worldW + 4;
    if (flake.x > CONFIG.worldW + 8) flake.x = -4;
  }
}

export function burst(sparks: Spark[], x: number, y: number, color: string, n = 10): void {
  for (let i = 0; i < n; i += 1) {
    if (sparks.length >= 80) sparks.shift();
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
    const sp = 30 + Math.random() * 90;
    sparks.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 20,
      life: 0.45 + Math.random() * 0.35,
      max: 0.8,
      color,
      size: 2 + Math.floor(Math.random() * 3),
    });
  }
}

export function updateSparks(sparks: Spark[], dt: number): void {
  for (const spark of sparks) {
    spark.life -= dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 80 * dt;
  }
  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    if (sparks[i]!.life <= 0) sparks.splice(i, 1);
  }
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawTanyaFallback(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  const flap = frame % 2 === 1 ? -4 : 2;
  px(ctx, x - 10, y - 22, 20, 16, "#5a3928");
  px(ctx, x - 6, y - 26, 10, 6, "#5a3928");
  px(ctx, x + 4, y - 24, 3, 3, BLUSH);
  px(ctx, x - 8, y - 18, 16, 12, "#f3c7b0");
  px(ctx, x - 5, y - 15, 3, 3, INK);
  px(ctx, x + 2, y - 15, 3, 3, INK);
  px(ctx, x - 1, y - 10, 3, 2, "#e08b98");
  px(ctx, x - 12, y - 6, 24, 18, BLUSH);
  px(ctx, x - 14, y - 4, 6, 5, LILAC);
  px(ctx, x + 8, y - 2, 8, 4, LILAC);
  px(ctx, x - 16, y - 8 + flap, 6, 6, "#fff4e4");
  px(ctx, x + 10, y - 8 + flap, 6, 6, "#fff4e4");
  px(ctx, x - 8, y + 12, 6, 6, "#6b4632");
  px(ctx, x + 2, y + 12, 6, 6, "#6b4632");
}

function drawGhostFallback(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number) {
  ctx.fillStyle = "#8d74d6";
  ctx.beginPath();
  ctx.arc(x, y, s * 0.42, Math.PI, 0);
  ctx.lineTo(x + s * 0.42, y + s * 0.28);
  ctx.lineTo(x + s * 0.2, y + s * 0.16);
  ctx.lineTo(x, y + s * 0.32);
  ctx.lineTo(x - s * 0.2, y + s * 0.16);
  ctx.lineTo(x - s * 0.42, y + s * 0.28);
  ctx.fill();
  ctx.fillStyle = "#d7ccf6";
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.05, s * 0.18, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  const shut = frame % 4 === 1;
  ctx.fillStyle = INK;
  if (shut) {
    px(ctx, x - s * 0.16, y - s * 0.02, s * 0.1, 2, INK);
    px(ctx, x + s * 0.06, y - s * 0.02, s * 0.1, 2, INK);
  } else {
    px(ctx, x - s * 0.16, y - s * 0.06, s * 0.1, s * 0.1, INK);
    px(ctx, x + s * 0.06, y - s * 0.06, s * 0.1, s * 0.1, INK);
  }
  px(ctx, x - s * 0.08, y + s * 0.08, s * 0.16, 2, "#5d4a96");
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  sim: Sim,
  sprites: Map<string, LoadedSprite>,
  flakes: Flake[],
  sparks: Spark[],
  shake: number,
): void {
  const w = CONFIG.worldW;
  const h = CONFIG.worldH;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  const band = Math.ceil(h / SKY.length);
  for (let i = 0; i < SKY.length; i += 1) {
    ctx.fillStyle = SKY[i]!;
    ctx.fillRect(0, i * band, w, band + 1);
  }
  if (sim.phase === "boss" || sim.phase === "fade") {
    ctx.fillStyle = "rgba(90, 60, 140, 0.18)";
    ctx.fillRect(0, 0, w, h);
  }

  const t = sim.time;
  for (let i = 0; i < 28; i += 1) {
    const sx = (i * 97 + t * (4 + (i % 3))) % (w + 20) - 10;
    const sy = (i * 53) % (h * 0.62);
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.globalAlpha = 0.35 + tw * 0.65;
    ctx.fillStyle = CREAM;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;

  const moonX = w - 78;
  const moonY = 86;
  ctx.fillStyle = "#f6e7bf";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e7d39a";
  ctx.beginPath();
  ctx.arc(moonX + 8, moonY - 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SKY[2]!;
  ctx.beginPath();
  ctx.arc(moonX + 14, moonY - 4, 22, 0, Math.PI * 2);
  ctx.fill();

  const mountainShift = (t * 16) % w;
  ctx.fillStyle = "#2a3568";
  for (let i = -1; i < 4; i += 1) {
    const x = i * 160 - mountainShift;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.62);
    ctx.lineTo(x + 70, h * 0.4);
    ctx.lineTo(x + 150, h * 0.62);
    ctx.fill();
  }
  ctx.fillStyle = "#3c4c86";
  const treeShift = (t * 36) % 90;
  for (let i = -1; i < 8; i += 1) {
    const x = i * 90 - treeShift;
    ctx.fillRect(x + 18, h * 0.58, 8, 46);
    ctx.beginPath();
    ctx.moveTo(x, h * 0.6);
    ctx.lineTo(x + 22, h * 0.46);
    ctx.lineTo(x + 44, h * 0.6);
    ctx.fill();
  }

  ctx.fillStyle = "#d5def7";
  for (const flake of flakes.filter((flake) => flake.s < 3)) {
    ctx.fillRect(flake.x, flake.y, flake.s, flake.s);
  }

  for (const gate of sim.gates) {
    drawGate(ctx, sprites, gate.kind, gate.x, gate.w, gate.gapY, gate.gapH, t + gate.bob);
  }
  for (const pickup of sim.pickups) {
    const bob = Math.sin(t * 3 + pickup.bob) * 4;
    drawPickup(ctx, sprites, pickup.kind, pickup.x, pickup.y + bob, t);
  }
  for (const cloud of sim.clouds) {
    const bob = Math.sin(t * 4 + cloud.bob) * 3;
    const frame = Math.floor(t * 8 + cloud.bob) % 4;
    const drawn = drawFrame(
      ctx,
      sprites.get("cloud"),
      frame,
      cloud.x - 28,
      cloud.y + bob - 24,
      56,
      48,
    );
    if (!drawn) {
      ctx.fillStyle = "#b7c6f2";
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y + bob, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(cloud.x - 4, cloud.y + bob - 2, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sim.phase === "boss" || sim.phase === "fade" || sim.screen === "victory") {
    drawBoss(ctx, sprites, t, sim.phase === "fade" || sim.screen === "victory");
  }

  const sleepy = sim.screen === "gameover" || sim.phase === "dying";
  const drawY = sim.screen === "gameover" ? CONFIG.worldH * 0.34 : sim.y;
  const frame = Math.floor(t * 8) % 4;
  const rot = sleepy ? 1.15 : clampRot(sim.vy);
  ctx.save();
  ctx.translate(CONFIG.playerX, drawY);
  ctx.rotate(rot);
  const drawnPlayer = drawFrame(ctx, sprites.get("tanya"), sleepy ? 0 : frame, -29, -32, 58, 64);
  if (!drawnPlayer) drawTanyaFallback(ctx, 0, 0, frame);
  ctx.restore();
  if (sleepy) drawZzz(ctx, CONFIG.playerX, drawY, t);

  if (sim.shield) {
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CONFIG.playerX, sim.y, 30, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = CREAM;
  for (const flake of flakes.filter((flake) => flake.s >= 3)) {
    ctx.globalAlpha = 0.9;
    ctx.fillRect(flake.x, flake.y, flake.s, flake.s);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#f4f7ff";
  ctx.fillRect(0, h - CONFIG.groundH, w, CONFIG.groundH);
  ctx.fillStyle = "#d5def5";
  for (let x = 0; x < w; x += 14) {
    const n = 6 + ((x / 14) % 3) * 3;
    ctx.fillRect(x, h - CONFIG.groundH - n, 10, n);
  }
  ctx.fillStyle = "#e7edff";
  ctx.fillRect(0, h - CONFIG.groundH, w, 6);

  for (const spark of sparks) {
    ctx.globalAlpha = Math.max(0, spark.life / spark.max);
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x, spark.y, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function clampRot(vy: number): number {
  const n = Math.max(-1, Math.min(1, vy / CONFIG.maxFall));
  return n * 0.55;
}

function drawGate(
  ctx: CanvasRenderingContext2D,
  sprites: Map<string, LoadedSprite>,
  kind: number,
  x: number,
  w: number,
  gapY: number,
  gapH: number,
  time: number,
) {
  const topH = gapY - gapH / 2;
  const bot = gapY + gapH / 2;
  const spriteId = kind === 4 ? "ghost" : "props";
  const frame = kind === 4 ? Math.floor(time * 6) % 4 : kind % 4;
  const sway = Math.sin(time * 2) * 2;
  tileObstacle(ctx, sprites, spriteId, frame, x + sway, 0, w, topH, true);
  tileObstacle(ctx, sprites, spriteId, frame, x - sway, bot, w, CONFIG.worldH - bot, false);
}

function tileObstacle(
  ctx: CanvasRenderingContext2D,
  sprites: Map<string, LoadedSprite>,
  id: string,
  frame: number,
  x: number,
  y: number,
  w: number,
  h: number,
  capAtBottom: boolean,
) {
  if (h <= 4) return;
  const color =
    id === "ghost"
      ? "#7d68cc"
      : frame === 0
        ? "#e7a0c4"
        : frame === 1
          ? "#b7a4ea"
          : frame === 2
            ? "#9eb4ea"
            : "#e3c16a";
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,244,228,0.35)";
  ctx.fillRect(x + 4, y, 6, h);
  const capY = capAtBottom ? y + h - 14 : y;
  ctx.fillStyle = CREAM;
  ctx.fillRect(x - 6, capY, w + 12, 14);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 6, capAtBottom ? capY + 12 : capY, w + 12, 3);
  const sy = capAtBottom ? y + h - 50 : y - 6;
  drawFrame(ctx, sprites.get(id), frame, x + (w - 48) / 2, sy, 48, 48);
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  sprites: Map<string, LoadedSprite>,
  kind: "star" | "coffee" | "candy",
  x: number,
  y: number,
  time: number,
) {
  const frame = kind === "star" ? 0 : kind === "coffee" ? 1 : 2;
  const pulse = 32 + Math.sin(time * 5) * 2;
  const drawn = drawFrame(ctx, sprites.get("pickups"), frame, x - pulse / 2, y - pulse / 2, pulse, pulse);
  if (drawn) return;
  if (kind === "star") {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 4, y - 3);
    ctx.lineTo(x + 12, y - 2);
    ctx.lineTo(x + 6, y + 4);
    ctx.lineTo(x + 8, y + 13);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x - 8, y + 13);
    ctx.lineTo(x - 6, y + 4);
    ctx.lineTo(x - 12, y - 2);
    ctx.lineTo(x - 4, y - 3);
    ctx.fill();
  } else if (kind === "coffee") {
    px(ctx, x - 8, y - 6, 16, 14, CREAM);
    px(ctx, x - 6, y - 4, 12, 6, "#6b4632");
    px(ctx, x + 8, y - 2, 5, 6, CREAM);
  } else {
    px(ctx, x - 10, y - 5, 20, 10, BLUSH);
    px(ctx, x - 4, y - 5, 4, 10, MINT);
  }
}

function drawZzz(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  ctx.fillStyle = CREAM;
  for (let i = 0; i < 3; i += 1) {
    const s = 5 + i * 2;
    const yy = y - 36 - i * 16 - ((time * 22 + i * 8) % 14);
    const xx = x + 18 + i * 10;
    ctx.fillRect(xx, yy, s, 2);
    ctx.fillRect(xx + s - 2, yy, 2, s);
    ctx.fillRect(xx, yy + s - 2, s, 2);
  }
}

function drawBoss(ctx: CanvasRenderingContext2D, sprites: Map<string, LoadedSprite>, time: number, asleep: boolean) {
  const frame = asleep ? 2 : Math.floor(time * 4) % 4;
  const y = (asleep ? 168 : 78) + Math.sin(time * 1.4) * 5;
  const size = asleep ? 140 : 92;
  const x = CONFIG.worldW - (asleep ? 148 : 96);
  ctx.save();
  if (asleep) ctx.globalAlpha = 0.72;
  const drawn = drawFrame(ctx, sprites.get("boss"), frame, x, y, size, size);
  if (!drawn) drawGhostFallback(ctx, x + size / 2, y + size * 0.55, size, frame);
  ctx.restore();
}

export { drawGhostFallback };
