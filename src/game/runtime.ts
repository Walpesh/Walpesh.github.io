import { AudioBus } from "./audio.ts";
import { loadAllSprites, type LoadedSprite } from "./assets.ts";
import { CONFIG } from "./config.ts";
import { burst, makeSnow, renderWorld, updateSnow, updateSparks, type Flake, type Spark } from "./draw.ts";
import {
  createSim,
  finishBoss,
  resetSim,
  skipToBoss,
  step,
  type Screen,
  type Sim,
} from "./sim.ts";
import { browserStorage, loadSave, writeSave, type SaveData } from "./storage.ts";

export interface UiSnapshot {
  screen: Screen;
  score: number;
  best: number;
  shield: boolean;
  muted: boolean;
  boss: boolean;
  bossLeft: number;
  ready: boolean;
  hint: boolean;
}

export interface GameHandle {
  destroy: () => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  menu: () => void;
  toggleMute: () => void;
  snapshot: () => UiSnapshot;
}

export function mountGame(
  canvas: HTMLCanvasElement,
  onUi: (ui: UiSnapshot) => void,
): GameHandle {
  const store = browserStorage();
  let save: SaveData = loadSave(store);
  const audio = new AudioBus();
  audio.muted = save.muted;
  let sim: Sim = createSim(save.best);
  let sprites = new Map<string, LoadedSprite>();
  let flakes: Flake[] = makeSnow();
  let sparks: Spark[] = [];
  let shake = 0;
  let flapQueued = false;
  let acc = 0;
  let last = performance.now();
  let raf = 0;
  let backup = 0;
  let running = true;
  let lastFrameAt = 0;
  let cssW = 1;
  let cssH = 1;
  let paintScale = 1;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("canvas 2d недоступен");

  const snapshot = (): UiSnapshot => ({
    screen: sim.screen,
    score: sim.score,
    best: Math.max(sim.best, save.best),
    shield: sim.shield,
    muted: audio.muted,
    boss: sim.phase === "boss" || sim.phase === "fade",
    bossLeft: Math.max(0, Math.ceil(CONFIG.bossDuration - sim.bossTime)),
    ready: true,
    hint: sim.screen === "playing" && sim.time < 2.6 && sim.score === 0 && sim.phase === "run",
  });

  let lastSnap = "";
  const publish = () => {
    const snap = snapshot();
    const key = JSON.stringify(snap);
    if (key === lastSnap) return;
    lastSnap = key;
    onUi(snap);
  };

  const persist = () => {
    save = {
      version: 1,
      best: Math.max(save.best, sim.best),
      muted: audio.muted,
      runs: save.runs,
    };
    writeSave(store, save);
  };

  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const nextW = Math.max(1, rect.width);
    const nextH = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let bw = Math.max(1, Math.floor(nextW * dpr));
    let bh = Math.max(1, Math.floor(nextH * dpr));
    const cap = 900 * 1600;
    if (bw * bh > cap) {
      const k = Math.sqrt(cap / (bw * bh));
      bw = Math.max(1, Math.floor(bw * k));
      bh = Math.max(1, Math.floor(bh * k));
    }
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    cssW = nextW;
    cssH = nextH;
    paintScale = bw / nextW;
  };

  const fit = () => {
    const scale = Math.min(cssW / CONFIG.worldW, cssH / CONFIG.worldH);
    const viewW = CONFIG.worldW * scale;
    const viewH = CONFIG.worldH * scale;
    ctx.setTransform(paintScale, 0, 0, paintScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#100e22";
    ctx.fillRect(0, 0, cssW + 2, cssH + 2);
    ctx.translate((cssW - viewW) / 2, (cssH - viewH) / 2);
    ctx.scale(scale, scale);
  };

  const playSounds = (events: ReturnType<typeof step>) => {
    if (events.flapped) audio.flap();
    if (events.passed) audio.star();
    for (const kind of events.pickups) {
      if (kind === "coffee") audio.coffee();
      else if (kind === "candy") audio.candy();
      else audio.star();
      burst(sparks, CONFIG.playerX, sim.y, kind === "coffee" ? "#9ee0c8" : "#f0c96a", 12);
    }
    if (events.shieldBreak) {
      audio.shieldBreak();
      shake = 8;
      burst(sparks, CONFIG.playerX, sim.y, "#c9b6f5", 16);
    }
    if (events.died) {
      audio.hit();
      audio.lose();
      shake = 12;
      burst(sparks, CONFIG.playerX, sim.y, "#f3b6d4", 18);
    }
    if (events.bossStart) {
      audio.boss();
      burst(sparks, CONFIG.worldW - 70, 220, "#c9b6f5", 20);
    }
    if (events.victory) {
      audio.win();
      for (let i = 0; i < 4; i += 1) {
        burst(sparks, 40 + i * 80, 80 + (i % 2) * 40, i % 2 ? "#f0c96a" : "#f3b6d4", 12);
      }
    }
  };

  const frame = (now: number) => {
    if (!running) return;
    lastFrameAt = now;
    try {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      let steps = 0;
      let guard = flapQueued;
      flapQueued = false;
      const prevScreen = sim.screen;
      while (acc >= CONFIG.fixedDt && steps < 5) {
        const events = step(sim, CONFIG.fixedDt, guard);
        guard = false;
        playSounds(events);
        acc -= CONFIG.fixedDt;
        steps += 1;
      }
      if (steps === 5) acc = 0;
      if (sim.screen !== prevScreen && (sim.screen === "gameover" || sim.screen === "victory")) {
        persist();
      }
      shake = Math.max(0, shake - dt * 18);
      updateSnow(flakes, dt, sim.screen === "playing" ? 18 : 6);
      updateSparks(sparks, dt);
      if (sim.screen === "victory" && sparks.length < 40 && Math.random() < 0.4) {
        burst(sparks, 40 + Math.random() * (CONFIG.worldW - 80), -4, Math.random() < 0.5 ? "#f0c96a" : "#f3b6d4", 2);
      }
      resize();
      fit();
      renderWorld(ctx, sim, sprites, flakes, sparks, shake);
      publish();
    } catch (error) {
      console.error(error);
    }
    raf = requestAnimationFrame(frame);
  };

  const onPointer = (event: PointerEvent) => {
    if (sim.screen !== "playing" || sim.phase === "dying") return;
    event.preventDefault();
    audio.unlock();
    audio.startMusic();
    flapQueued = true;
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.repeat) return;
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      if (sim.screen === "menu") {
        play();
        return;
      }
      if (sim.screen === "gameover" || sim.screen === "victory") {
        restart();
        return;
      }
      if (sim.screen === "playing" && sim.phase !== "dying") {
        try {
          audio.unlock();
          audio.startMusic();
        } catch {
          /* ignore */
        }
        flapQueued = true;
      }
    } else if (event.code === "Escape" || event.code === "KeyP") {
      if (sim.screen === "playing") pause();
      else if (sim.screen === "paused") resume();
    }
  };

  const onVisibility = () => {
    if (document.hidden) audio.suspend();
    else {
      last = performance.now();
      acc = 0;
      audio.resume();
    }
  };

  const launch = () => {
    resetSim(sim);
    sim.best = Math.max(sim.best, save.best);
    sim.vy = CONFIG.jumpVy;
    sim.flapCd = CONFIG.flapDebounce;
    sparks = [];
    last = performance.now();
    acc = 0;
    flapQueued = false;
  };

  const play = () => {
    if (sim.screen === "playing" && sim.time < 0.45) return;
    try {
      audio.unlock();
      audio.startMusic();
    } catch {
      /* звук не должен блокировать старт */
    }
    save = { ...save, runs: save.runs + 1 };
    launch();
    persist();
    publish();
  };
  const pause = () => {
    if (sim.screen !== "playing" || sim.phase === "dying") return;
    sim.screen = "paused";
    audio.tap();
    publish();
  };
  const resume = () => {
    if (sim.screen !== "paused") return;
    audio.unlock();
    sim.screen = "playing";
    last = performance.now();
    acc = 0;
    audio.startMusic();
    publish();
  };
  const restart = () => {
    try {
      audio.unlock();
      audio.tap();
    } catch {
      /* ignore */
    }
    save = { ...save, runs: save.runs + 1 };
    launch();
    persist();
    publish();
  };
  const menu = () => {
    audio.tap();
    const best = Math.max(save.best, sim.best);
    sim = createSim(best);
    sim.screen = "menu";
    sparks = [];
    persist();
    publish();
  };
  const toggleMute = () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    if (!audio.muted) audio.startMusic();
    audio.tap();
    persist();
    publish();
  };

  void loadAllSprites().then((map) => {
    sprites = map;
  });

  const ro = new ResizeObserver(() => resize());
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();
  canvas.addEventListener("pointerdown", onPointer, { passive: false });
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVisibility);
  publish();
  raf = requestAnimationFrame(frame);
  backup = window.setInterval(() => {
    if (!running || document.hidden) return;
    if (performance.now() - lastFrameAt > 90) frame(performance.now());
  }, 90);

  const api = {
    get screen() {
      return sim.screen;
    },
    get score() {
      return sim.score;
    },
    get best() {
      return Math.max(sim.best, save.best);
    },
    get shield() {
      return sim.shield;
    },
    get phase() {
      return sim.phase;
    },
    get y() {
      return sim.y;
    },
    get vy() {
      return sim.vy;
    },
    get muted() {
      return audio.muted;
    },
    get gates() {
      return sim.gates.length;
    },
    get clouds() {
      return sim.clouds.length;
    },
    flap() {
      flapQueued = true;
    },
    play,
    pause,
    resume,
    restart,
    menu,
    toggleMute,
    skipToBoss() {
      skipToBoss(sim);
      publish();
    },
    finishBoss() {
      finishBoss(sim);
    },
    giveShield() {
      sim.shield = true;
    },
    forceDie() {
      sim.screen = "playing";
      sim.phase = "dying";
      sim.deadT = 0.05;
    },
  };
  window.__tanya = api;

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.clearInterval(backup);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      audio.stopMusic();
      if (window.__tanya === api) delete window.__tanya;
    },
    play,
    pause,
    resume,
    restart,
    menu,
    toggleMute,
    snapshot,
  };
}

declare global {
  interface Window {
    __tanya?: {
      screen: Screen;
      score: number;
      best: number;
      shield: boolean;
      phase: string;
      y: number;
      vy: number;
      muted: boolean;
      gates: number;
      clouds: number;
      flap: () => void;
      play: () => void;
      pause: () => void;
      resume: () => void;
      restart: () => void;
      menu: () => void;
      toggleMute: () => void;
      skipToBoss: () => void;
      finishBoss: () => void;
      giveShield: () => void;
      forceDie: () => void;
    };
  }
}
