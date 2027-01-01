import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aabb } from "./collision.ts";
import { CONFIG } from "./config.ts";
import {
  applyPickup,
  createSim,
  gapBounds,
  hitboxSmallerThanVisual,
  nextGapY,
  pickupInsideGap,
  playerBox,
  resetSim,
  resolveHit,
  skipToBoss,
  step,
  transition,
} from "./sim.ts";
import { defaultSave, loadSave, writeSave, type KeyValueStorage } from "./storage.ts";

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe("collision", () => {
  it("detects overlap and misses a gap", () => {
    assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 5, h: 5 }), true);
    assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 5, h: 5 }), false);
  });

  it("keeps the player hitbox smaller than the sprite", () => {
    assert.equal(hitboxSmallerThanVisual(), true);
    const box = playerBox(200);
    assert.ok(box.w < CONFIG.visualW);
    assert.ok(box.h < CONFIG.visualH);
  });
});

describe("physics", () => {
  it("applies one flap impulse and ignores the next tap inside the debounce", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    step(sim, 1 / 60, true);
    assert.equal(sim.vy, CONFIG.jumpVy);
    sim.vy = 180;
    step(sim, 1 / 60, true);
    assert.ok(sim.vy > 100);
  });

  it("clamps fall speed and large delta time", () => {
    const fast = createSim(0, () => 0.5);
    const capped = createSim(0, () => 0.5);
    fast.screen = "playing";
    capped.screen = "playing";
    fast.vy = 5000;
    step(fast, 1 / 60, false);
    assert.equal(fast.vy, CONFIG.maxFall);
    step(capped, 10, false);
    const twin = createSim(0, () => 0.5);
    twin.screen = "playing";
    step(twin, CONFIG.dtCap, false);
    assert.equal(capped.y, twin.y);
    assert.equal(capped.vy, twin.vy);
  });

  it("kills a player who leaves the playfield", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    sim.y = 4;
    step(sim, 1 / 60, false);
    assert.equal(sim.phase, "dying");
  });

  it("does not move while paused", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    step(sim, 1 / 60, true);
    const y = sim.y;
    sim.screen = "paused";
    step(sim, 1 / 60, true);
    assert.equal(sim.y, y);
    assert.equal(sim.score, 0);
  });
});

describe("score, shield and gates", () => {
  it("scores a gate once", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    sim.since = -10_000;
    sim.gates.push({
      id: 99,
      x: CONFIG.playerX + 8,
      w: CONFIG.gateW,
      gapY: sim.y,
      gapH: 240,
      kind: 0,
      scored: false,
      bob: 0,
    });
    let score = 0;
    for (let i = 0; i < 180; i += 1) {
      step(sim, 1 / 60, sim.y > 280);
      if (sim.score !== score) {
        assert.equal(sim.score, score + 1);
        score = sim.score;
      }
    }
    assert.equal(score, 1);
  });

  it("collects a star only once and keeps a single coffee shield", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    sim.since = -10_000;
    sim.y = 320;
    sim.pickups.push({ id: 5, x: CONFIG.playerX, y: 320, kind: "star", taken: false, bob: 0 });
    step(sim, 1 / 60, false);
    assert.equal(sim.score, 1);
    step(sim, 1 / 60, false);
    assert.equal(sim.score, 1);

    const coffee = createSim(0, () => 0.5);
    coffee.screen = "playing";
    coffee.since = -10_000;
    coffee.y = 320;
    coffee.pickups.push({ id: 1, x: CONFIG.playerX, y: 320, kind: "coffee", taken: false, bob: 0 });
    step(coffee, 1 / 60, false);
    assert.equal(coffee.shield, true);
    assert.equal(coffee.score, 0);
    coffee.pickups.push({ id: 2, x: CONFIG.playerX, y: coffee.y, kind: "coffee", taken: false, bob: 0 });
    step(coffee, 1 / 60, false);
    assert.equal(coffee.shield, true);
    assert.equal(coffee.score, 1);
  });

  it("awards pickups once and does not stack coffee shields", () => {
    const star = applyPickup("star", 3, false);
    assert.equal(star.score, 4);
    const again = applyPickup("star", star.score, false);
    assert.equal(again.score, 5);
    const coffee = applyPickup("coffee", 0, false);
    assert.equal(coffee.shield, true);
    const extra = applyPickup("coffee", 2, true);
    assert.equal(extra.shield, true);
    assert.equal(extra.score, 3);
    assert.equal(applyPickup("candy", 1, false).score, 3);
  });

  it("spends a shield on the first hit and dies on the next", () => {
    const sim = createSim(0, () => 0.5);
    sim.screen = "playing";
    sim.shield = true;
    sim.since = -10_000;
    sim.y = 300;
    sim.gates.push({
      id: 1,
      x: CONFIG.playerX - 10,
      w: CONFIG.gateW,
      gapY: 80,
      gapH: 40,
      kind: 1,
      scored: false,
      bob: 0,
    });
    step(sim, 1 / 60, false);
    assert.equal(sim.shield, false);
    assert.equal(sim.phase, "run");
    assert.ok(sim.invuln > 0);
    step(sim, 1 / 60, false);
    assert.notEqual(sim.phase, "dying");
    sim.invuln = 0;
    sim.gates[0]!.x = CONFIG.playerX - 10;
    step(sim, 1 / 60, false);
    assert.equal(sim.phase, "dying");
    assert.deepEqual(resolveHit(true), { shield: false, dead: false, consumed: true });
    assert.equal(resolveHit(false).dead, true);
  });

  it("keeps gaps reachable and spaced", () => {
    let prev = 320;
    for (let i = 0; i < 40; i += 1) {
      const gapH = CONFIG.minGap;
      const y = nextGapY(prev, gapH, () => (i % 7) / 6);
      const bounds = gapBounds(gapH);
      assert.ok(y >= bounds.minY - 0.001 && y <= bounds.maxY + 0.001);
      prev = y;
    }
    const sim = createSim(0, () => 0.37);
    sim.screen = "playing";
    let tracked: { id: number; x: number } | null = null;
    let spacing: number | null = null;
    for (let i = 0; i < 700 && spacing === null; i += 1) {
      step(sim, 1 / 60, sim.y > 300);
      const newest = sim.gates[sim.gates.length - 1];
      if (!newest) continue;
      if (!tracked) tracked = { id: newest.id, x: newest.x };
      else if (newest.id !== tracked.id) {
        const previous = sim.gates.find((gate) => gate.id === tracked!.id);
        if (previous) spacing = newest.x - previous.x;
      }
      for (const gate of sim.gates) {
        assert.ok(gate.gapH >= CONFIG.minGap - 0.01);
        const bounds = gapBounds(gate.gapH);
        assert.ok(gate.gapY >= bounds.minY - 0.2 && gate.gapY <= bounds.maxY + 0.2);
      }
    }
    assert.ok(spacing !== null && spacing >= CONFIG.minSpacing - 2);
    for (const pickup of sim.pickups) {
      const gate = sim.gates.find((item) => Math.abs(item.x + item.w * 0.5 - pickup.x) < 8);
      if (gate) assert.equal(pickupInsideGap(pickup, gate), true);
    }
  });
});

describe("state and boss", () => {
  it("follows the screen flow", () => {
    assert.equal(transition("menu", "play"), "playing");
    assert.equal(transition("playing", "pause"), "paused");
    assert.equal(transition("paused", "resume"), "playing");
    assert.equal(transition("playing", "die"), "gameover");
    assert.equal(transition("gameover", "retry"), "playing");
    assert.equal(transition("playing", "win"), "victory");
    assert.equal(transition("victory", "menu"), "menu");
    assert.equal(transition("menu", "pause"), "menu");
  });

  it("reaches victory after the boss timer when the player stays in the open lane", () => {
    const sim = createSim(1, () => 0.15);
    resetSim(sim);
    skipToBoss(sim);
    for (let i = 0; i < 60 * 20 && sim.screen === "playing"; i += 1) {
      step(sim, 1 / 60, sim.y > 470);
    }
    assert.equal(sim.screen, "victory");
    assert.ok(sim.score >= CONFIG.bossScore + CONFIG.victoryBonus);
  });
});

describe("storage", () => {
  it("ignores broken saves and round-trips a good one", () => {
    assert.deepEqual(loadSave(null), defaultSave());
    const broken = memory();
    broken.setItem("tanya-wake-up-v1", "{nope");
    assert.deepEqual(loadSave(broken), defaultSave());
    const store = memory();
    writeSave(store, { version: 1, best: 7, muted: true, runs: 2 });
    assert.deepEqual(loadSave(store), { version: 1, best: 7, muted: true, runs: 2 });
    store.setItem("tanya-wake-up-v1", JSON.stringify({ best: -4, muted: 0, runs: "x" }));
    const healed = loadSave(store);
    assert.equal(healed.best, 0);
    assert.equal(healed.muted, false);
    assert.equal(healed.runs, 0);
  });
});
