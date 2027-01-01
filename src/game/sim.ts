import { aabb, type Rect } from "./collision.ts";
import { CONFIG, clamp, difficulty } from "./config.ts";

export type Screen = "menu" | "playing" | "paused" | "gameover" | "victory";
export type Phase = "run" | "clear" | "boss" | "fade" | "dying";
export type PickupKind = "star" | "coffee" | "candy";

export interface Gate {
  id: number;
  x: number;
  w: number;
  gapY: number;
  gapH: number;
  kind: number;
  scored: boolean;
  bob: number;
}

export interface Pickup {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  taken: boolean;
  bob: number;
}

export interface Cloud {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  bob: number;
}

export interface Sim {
  screen: Screen;
  phase: Phase;
  y: number;
  vy: number;
  score: number;
  best: number;
  shield: boolean;
  gates: Gate[];
  pickups: Pickup[];
  clouds: Cloud[];
  nextId: number;
  since: number;
  bossTime: number;
  cloudCd: number;
  invuln: number;
  deadT: number;
  time: number;
  flapCd: number;
  lastGapY: number;
  rng: () => number;
  victoryAwarded: boolean;
}

export interface StepEvents {
  flapped: boolean;
  passed: number;
  pickups: PickupKind[];
  shieldBreak: boolean;
  died: boolean;
  bossStart: boolean;
  victory: boolean;
}

export function emptyEvents(): StepEvents {
  return {
    flapped: false,
    passed: 0,
    pickups: [],
    shieldBreak: false,
    died: false,
    bossStart: false,
    victory: false,
  };
}

export function createSim(best = 0, rng: () => number = Math.random): Sim {
  const spacing = difficulty(0).spacing;
  return {
    screen: "menu",
    phase: "run",
    y: CONFIG.worldH * 0.46,
    vy: 0,
    score: 0,
    best,
    shield: false,
    gates: [],
    pickups: [],
    clouds: [],
    nextId: 1,
    since: spacing * 0.42,
    bossTime: 0,
    cloudCd: 0.6,
    invuln: 0,
    deadT: 0,
    time: 0,
    flapCd: 0,
    lastGapY: CONFIG.worldH * 0.46,
    rng,
    victoryAwarded: false,
  };
}

export function resetSim(sim: Sim): void {
  const next = createSim(sim.best, sim.rng);
  next.screen = "playing";
  Object.assign(sim, next);
}

export function playerBox(y: number): Rect {
  return {
    x: CONFIG.playerX - CONFIG.playerW / 2,
    y: y - CONFIG.playerH / 2,
    w: CONFIG.playerW,
    h: CONFIG.playerH,
  };
}

export function hitboxSmallerThanVisual(): boolean {
  return CONFIG.playerW < CONFIG.visualW && CONFIG.playerH < CONFIG.visualH;
}

export function gapBounds(gapH: number): { minY: number; maxY: number } {
  const minY = gapH / 2 + 40;
  const maxY = CONFIG.worldH - CONFIG.groundH - gapH / 2 - 18;
  return { minY, maxY };
}

export function nextGapY(prev: number, gapH: number, rng: () => number): number {
  const { minY, maxY } = gapBounds(gapH);
  const jump = (rng() - 0.5) * 190;
  return clamp(prev + jump, minY, maxY);
}

export function gateRects(gate: Gate): Rect[] {
  const top = gate.gapY - gate.gapH / 2;
  const bot = gate.gapY + gate.gapH / 2;
  return [
    { x: gate.x, y: 0, w: gate.w, h: Math.max(0, top) },
    { x: gate.x, y: bot, w: gate.w, h: Math.max(0, CONFIG.worldH - bot) },
  ];
}

export function pickupInsideGap(pickup: Pickup, gate: Gate): boolean {
  const margin = 18;
  return (
    pickup.y > gate.gapY - gate.gapH / 2 + margin &&
    pickup.y < gate.gapY + gate.gapH / 2 - margin
  );
}

export type HitResult = { shield: boolean; dead: boolean; consumed: boolean };

export function resolveHit(shield: boolean): HitResult {
  if (shield) return { shield: false, dead: false, consumed: true };
  return { shield: false, dead: true, consumed: false };
}

export function applyPickup(
  kind: PickupKind,
  score: number,
  shield: boolean,
): { score: number; shield: boolean; gotShield: boolean } {
  if (kind === "star") return { score: score + CONFIG.starBonus, shield, gotShield: false };
  if (kind === "candy") return { score: score + CONFIG.candyBonus, shield, gotShield: false };
  if (shield) {
    return { score: score + CONFIG.coffeeScoreIfShielded, shield: true, gotShield: false };
  }
  return { score, shield: true, gotShield: true };
}

export type GameEvent =
  | "play"
  | "pause"
  | "resume"
  | "restart"
  | "menu"
  | "die"
  | "win"
  | "retry";

export function transition(screen: Screen, event: GameEvent): Screen {
  switch (screen) {
    case "menu":
      return event === "play" ? "playing" : screen;
    case "playing":
      if (event === "pause") return "paused";
      if (event === "die") return "gameover";
      if (event === "win") return "victory";
      return screen;
    case "paused":
      if (event === "resume" || event === "restart") return "playing";
      if (event === "menu") return "menu";
      return screen;
    case "gameover":
    case "victory":
      if (event === "retry" || event === "restart") return "playing";
      if (event === "menu") return "menu";
      return screen;
    default:
      return screen;
  }
}

function idOf(sim: Sim): number {
  const id = sim.nextId;
  sim.nextId += 1;
  return id;
}

function spawnGate(sim: Sim, x: number): void {
  const diff = difficulty(sim.score);
  const gapH = diff.gap;
  const gapY = nextGapY(sim.lastGapY, gapH, sim.rng);
  sim.lastGapY = gapY;
  const gate: Gate = {
    id: idOf(sim),
    x,
    w: CONFIG.gateW,
    gapY,
    gapH,
    kind: Math.floor(sim.rng() * 5),
    scored: false,
    bob: sim.rng() * Math.PI * 2,
  };
  sim.gates.push(gate);
  const roll = sim.rng();
  if (roll < 0.72) {
    const kind: PickupKind = roll < 0.46 ? "star" : roll < 0.62 ? "candy" : "coffee";
    const room = gate.gapH / 2 - 28;
    const y = gate.gapY + (sim.rng() - 0.5) * room * 1.2;
    sim.pickups.push({
      id: idOf(sim),
      x: gate.x + gate.w * 0.5,
      y: clamp(y, gate.gapY - room, gate.gapY + room),
      kind,
      taken: false,
      bob: sim.rng() * Math.PI * 2,
    });
  }
}

function spawnCloud(sim: Sim, y: number): void {
  sim.clouds.push({
    id: idOf(sim),
    x: CONFIG.worldW + 24,
    y,
    w: CONFIG.cloudW,
    h: CONFIG.cloudH,
    bob: sim.rng() * Math.PI * 2,
  });
}

function spawnBossWave(sim: Sim): void {
  const gap = 210;
  const min = 110;
  const max = CONFIG.worldH - CONFIG.groundH - 110;
  const center = min + sim.rng() * (max - min);
  if (sim.rng() < 0.42) {
    spawnCloud(sim, center);
    return;
  }
  spawnCloud(sim, clamp(center - gap / 2, 70, CONFIG.worldH - 90));
  spawnCloud(sim, clamp(center + gap / 2, 70, CONFIG.worldH - 90));
}

function outOfBounds(y: number): boolean {
  const box = playerBox(y);
  return box.y < CONFIG.ceilH || box.y + box.h > CONFIG.worldH - CONFIG.groundH;
}

function hurt(sim: Sim, events: StepEvents): void {
  const result = resolveHit(sim.shield);
  sim.shield = result.shield;
  if (result.consumed) {
    events.shieldBreak = true;
    sim.invuln = CONFIG.invuln;
    sim.vy = CONFIG.jumpVy * 0.42;
    return;
  }
  if (result.dead) {
    sim.phase = "dying";
    sim.deadT = 0.7;
    sim.vy = 280;
    events.died = true;
  }
}

function scroll(list: { x: number }[], dx: number): void {
  for (const item of list) item.x -= dx;
}

export function skipToBoss(sim: Sim): void {
  sim.screen = "playing";
  sim.phase = "boss";
  sim.score = Math.max(sim.score, CONFIG.bossScore);
  sim.gates = [];
  sim.pickups = [];
  sim.clouds = [];
  sim.bossTime = 0;
  sim.cloudCd = 0.2;
  sim.deadT = 0;
  sim.invuln = 0;
  sim.y = CONFIG.worldH * 0.42;
  sim.vy = 0;
}

export function finishBoss(sim: Sim): void {
  if (sim.phase === "boss" || sim.phase === "fade") {
    sim.bossTime = CONFIG.bossDuration;
    sim.phase = "fade";
  }
}

export function step(sim: Sim, rawDt: number, flap: boolean): StepEvents {
  const events = emptyEvents();
  const dt = clamp(rawDt, 0, CONFIG.dtCap);
  sim.time += dt;
  sim.flapCd = Math.max(0, sim.flapCd - dt);
  sim.invuln = Math.max(0, sim.invuln - dt);

  if (sim.screen === "menu") {
    sim.y = CONFIG.worldH * 0.42 + Math.sin(sim.time * 1.7) * 16;
    sim.vy = Math.cos(sim.time * 1.7) * 40;
    return events;
  }
  if (sim.screen === "paused" || sim.screen === "gameover" || sim.screen === "victory") {
    return events;
  }

  if (sim.phase === "dying") {
    sim.deadT -= dt;
    sim.vy = clamp(sim.vy + CONFIG.gravity * dt, -CONFIG.maxRise, CONFIG.maxFall);
    sim.y += sim.vy * dt;
    if (sim.deadT <= 0) {
      sim.screen = "gameover";
      sim.best = Math.max(sim.best, sim.score);
    }
    return events;
  }

  const diff = difficulty(sim.score);
  const speed = sim.phase === "boss" || sim.phase === "fade" ? diff.speed * 0.72 : diff.speed;

  if (flap && sim.flapCd <= 0) {
    sim.vy = CONFIG.jumpVy;
    sim.flapCd = CONFIG.flapDebounce;
    events.flapped = true;
  } else {
    sim.vy = clamp(sim.vy + CONFIG.gravity * dt, -CONFIG.maxRise, CONFIG.maxFall);
  }
  sim.vy = clamp(sim.vy, -CONFIG.maxRise, CONFIG.maxFall);
  sim.y += sim.vy * dt;

  const dx = speed * dt;
  scroll(sim.gates, dx);
  scroll(sim.pickups, dx);
  scroll(sim.clouds, dx * 1.18);

  if (sim.phase === "run") {
    sim.since += dx;
    const spacing = diff.spacing;
    if (sim.since >= spacing) {
      sim.since -= spacing;
      spawnGate(sim, CONFIG.worldW + 28);
    }
    if (sim.score >= CONFIG.bossScore) sim.phase = "clear";
  } else if (sim.phase === "clear" && sim.gates.length === 0) {
    sim.phase = "boss";
    sim.bossTime = 0;
    sim.cloudCd = 0.35;
    events.bossStart = true;
  } else if (sim.phase === "boss") {
    sim.bossTime += dt;
    sim.cloudCd -= dt;
    if (sim.cloudCd <= 0) {
      spawnBossWave(sim);
      sim.cloudCd = 0.92;
    }
    if (sim.bossTime >= CONFIG.bossDuration) sim.phase = "fade";
  } else if (sim.phase === "fade") {
    sim.bossTime += dt;
    if (sim.bossTime >= CONFIG.bossDuration + CONFIG.fadeDuration && !sim.victoryAwarded) {
      sim.victoryAwarded = true;
      sim.score += CONFIG.victoryBonus;
      sim.best = Math.max(sim.best, sim.score);
      sim.screen = "victory";
      events.victory = true;
      return events;
    }
  }

  const box = playerBox(sim.y);
  for (const pickup of sim.pickups) {
    if (pickup.taken) continue;
    const rect = {
      x: pickup.x - CONFIG.pickup / 2,
      y: pickup.y - CONFIG.pickup / 2,
      w: CONFIG.pickup,
      h: CONFIG.pickup,
    };
    if (aabb(box, rect)) {
      pickup.taken = true;
      const applied = applyPickup(pickup.kind, sim.score, sim.shield);
      sim.score = applied.score;
      sim.shield = applied.shield;
      events.pickups.push(pickup.kind);
    }
  }

  if (sim.invuln <= 0) {
    if (outOfBounds(sim.y)) {
      hurt(sim, events);
    } else if (sim.phase === "run" || sim.phase === "clear" || sim.phase === "boss") {
      let hit = false;
      for (const gate of sim.gates) {
        if (hit) break;
        for (const rect of gateRects(gate)) {
          if (rect.h > 0 && aabb(box, rect)) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const cloud of sim.clouds) {
          const rect = {
            x: cloud.x - cloud.w / 2,
            y: cloud.y - cloud.h / 2,
            w: cloud.w,
            h: cloud.h,
          };
          if (aabb(box, rect)) {
            hit = true;
            break;
          }
        }
      }
      if (hit) hurt(sim, events);
    }
  }

  if (!events.died) {
    for (const gate of sim.gates) {
      if (!gate.scored && gate.x + gate.w < CONFIG.playerX - CONFIG.playerW * 0.2) {
        gate.scored = true;
        sim.score += 1;
        events.passed += 1;
        if (sim.phase === "run" && sim.score >= CONFIG.bossScore) sim.phase = "clear";
      }
    }
  }

  sim.gates = sim.gates.filter((gate) => gate.x + gate.w > -48);
  sim.pickups = sim.pickups.filter((pickup) => !pickup.taken && pickup.x > -40);
  sim.clouds = sim.clouds.filter((cloud) => cloud.x > -60);
  return events;
}

export function integratePreview(y: number, vy: number, dt: number, flap: boolean): { y: number; vy: number } {
  const capped = clamp(dt, 0, CONFIG.dtCap);
  let nextVy = flap ? CONFIG.jumpVy : vy + CONFIG.gravity * capped;
  nextVy = clamp(nextVy, -CONFIG.maxRise, CONFIG.maxFall);
  return { y: y + nextVy * capped, vy: nextVy };
}
