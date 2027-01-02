export const CONFIG = {
  worldW: 360,
  worldH: 640,
  playerX: 98,
  playerW: 28,
  playerH: 32,
  visualW: 58,
  visualH: 58,
  gravity: 1120,
  jumpVy: -500,
  maxFall: 580,
  maxRise: 540,
  baseSpeed: 126,
  maxSpeed: 206,
  baseGap: 232,
  minGap: 178,
  baseSpacing: 300,
  minSpacing: 214,
  gateW: 62,
  bossScore: 12,
  bossDuration: 14,
  fadeDuration: 1.7,
  groundH: 46,
  ceilH: 18,
  dtCap: 0.05,
  fixedDt: 1 / 60,
  starBonus: 1,
  candyBonus: 2,
  coffeeScoreIfShielded: 1,
  invuln: 0.9,
  flapDebounce: 0.07,
  victoryBonus: 5,
  pickup: 22,
  cloudW: 46,
  cloudH: 34,
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function difficulty(score: number): { speed: number; gap: number; spacing: number } {
  const t = clamp(score / 18, 0, 1);
  return {
    speed: CONFIG.baseSpeed + (CONFIG.maxSpeed - CONFIG.baseSpeed) * t,
    gap: CONFIG.baseGap + (CONFIG.minGap - CONFIG.baseGap) * t,
    spacing: CONFIG.baseSpacing + (CONFIG.minSpacing - CONFIG.baseSpacing) * t,
  };
}
