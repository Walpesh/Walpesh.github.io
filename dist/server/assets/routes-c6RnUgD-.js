import { useEffect, useRef, useState } from "react";
import { Coffee, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/game/messages.ts
/**
* Все тексты игры. Личное поздравление — только `personalNote`.
* Пустая строка скрывает блок на экране победы.
*/
var messages = {
	titleLead: "TANYA:",
	titleRest: "WAKE UP!",
	eyebrow: "НОВОГОДНЯЯ НОЧЬ",
	tagline: "Сонливость хочет усыпить Таню. Подлетай, собирай бодрость и доживи до утра.",
	play: "ИГРАТЬ",
	best: "РЕКОРД",
	score: "СЧЁТ",
	pause: "Пауза",
	resume: "ДАЛЬШЕ",
	restart: "ЗАНОВО",
	menu: "МЕНЮ",
	tryAgain: "ЕЩЁ РАЗ",
	soundOn: "Выключить звук",
	soundOff: "Включить звук",
	gameOverTitle: "Таня уснула",
	gameOverLine: "Сонливость победила. Пока что.",
	victoryTitle: "Доброе утро!",
	victoryLine: "Таня не уснула. Сонливость сдалась первой.",
	personalNote: "",
	shield: "КОФЕ",
	boss: "СОНЛИВОСТЬ",
	rotate: "Поверни телефон вертикально",
	bossLeft: "держись",
	hint: "ТАПАЙ"
};
// src/game/audio.ts
var MELODY = [
	523.25,
	659.25,
	783.99,
	659.25,
	880,
	783.99,
	659.25,
	587.33
];
var AudioBus = class {
	ctx = null;
	master = null;
	music = null;
	sfx = null;
	muted = false;
	unlocked = false;
	note = 0;
	timer = null;
	musicOn = false;
	unlock() {
		try {
			const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : void 0;
			if (!AC) return;
			if (!this.ctx) {
				const ctx = new AC();
				const master = ctx.createGain();
				const music = ctx.createGain();
				const sfx = ctx.createGain();
				music.gain.value = .9;
				sfx.gain.value = 1;
				master.gain.value = this.muted ? 0 : 1;
				music.connect(master);
				sfx.connect(master);
				master.connect(ctx.destination);
				this.ctx = ctx;
				this.master = master;
				this.music = music;
				this.sfx = sfx;
			}
			if (this.ctx.state === "suspended") this.ctx.resume();
			this.unlocked = true;
		} catch {
			this.unlocked = false;
		}
	}
	setMuted(muted) {
		this.muted = muted;
		if (!this.master || !this.ctx) return;
		this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, .02);
		if (muted) this.stopMusic();
		else if (this.unlocked) this.startMusic();
	}
	suspend() {
		this.stopMusic();
		if (this.ctx && this.ctx.state === "running") this.ctx.suspend();
	}
	resume() {
		if (!this.ctx || !this.unlocked) return;
		if (this.ctx.state === "suspended") this.ctx.resume();
		if (!this.muted) this.startMusic();
	}
	startMusic() {
		if (!this.unlocked || this.muted || this.musicOn) return;
		this.musicOn = true;
		this.loop();
	}
	stopMusic() {
		this.musicOn = false;
		if (this.timer) clearTimeout(this.timer);
		this.timer = null;
	}
	loop() {
		if (!this.musicOn || this.muted) return;
		const freq = MELODY[this.note % MELODY.length] ?? 523;
		this.note += 1;
		this.tone({
			freq,
			dur: .28,
			type: "triangle",
			gain: .035
		}, true);
		this.timer = setTimeout(() => this.loop(), 420);
	}
	tap() {
		this.tone({
			freq: 740,
			dur: .05,
			type: "square",
			gain: .04
		});
	}
	flap() {
		this.tone({
			freq: 620,
			dur: .09,
			type: "square",
			gain: .045,
			slide: 880
		});
	}
	star() {
		this.tone({
			freq: 880,
			dur: .08,
			type: "triangle",
			gain: .05
		});
		this.tone({
			freq: 1320,
			dur: .12,
			type: "triangle",
			gain: .04
		});
	}
	candy() {
		this.tone({
			freq: 520,
			dur: .07,
			type: "triangle",
			gain: .05
		});
		this.tone({
			freq: 780,
			dur: .1,
			type: "triangle",
			gain: .04
		});
	}
	coffee() {
		this.tone({
			freq: 392,
			dur: .12,
			type: "triangle",
			gain: .05
		});
		this.tone({
			freq: 523,
			dur: .16,
			type: "triangle",
			gain: .045
		});
	}
	shieldBreak() {
		this.tone({
			freq: 300,
			dur: .16,
			type: "sawtooth",
			gain: .04,
			slide: 140
		});
	}
	hit() {
		this.tone({
			freq: 180,
			dur: .2,
			type: "triangle",
			gain: .06,
			slide: 70
		});
	}
	boss() {
		this.tone({
			freq: 196,
			dur: .28,
			type: "triangle",
			gain: .05,
			slide: 140
		});
		this.tone({
			freq: 392,
			dur: .22,
			type: "square",
			gain: .03
		});
	}
	win() {
		[
			523,
			659,
			784,
			1046
		].forEach((freq, i) => {
			window.setTimeout(() => {
				this.tone({
					freq,
					dur: .16,
					type: "triangle",
					gain: .05
				});
			}, i * 120);
		});
	}
	lose() {
		this.tone({
			freq: 392,
			dur: .16,
			type: "triangle",
			gain: .05,
			slide: 240
		});
		this.tone({
			freq: 220,
			dur: .28,
			type: "triangle",
			gain: .04
		});
	}
	tone(tone, music = false) {
		try {
			if (!this.ctx || !this.unlocked || this.muted) return;
			const bus = music ? this.music : this.sfx;
			if (!bus) return;
			const osc = this.ctx.createOscillator();
			const gain = this.ctx.createGain();
			osc.type = tone.type;
			osc.frequency.setValueAtTime(tone.freq, this.ctx.currentTime);
			if (tone.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, tone.slide), this.ctx.currentTime + tone.dur);
			gain.gain.setValueAtTime(1e-4, this.ctx.currentTime);
			gain.gain.exponentialRampToValueAtTime(Math.max(2e-4, tone.gain), this.ctx.currentTime + .02);
			gain.gain.exponentialRampToValueAtTime(1e-4, this.ctx.currentTime + Math.max(.03, tone.dur));
			osc.connect(gain);
			gain.connect(bus);
			osc.start();
			osc.stop(this.ctx.currentTime + tone.dur + .02);
			osc.onended = () => {
				osc.disconnect();
				gain.disconnect();
			};
		} catch {}
	}
};
// src/game/assets.ts
var SPRITES = [
	{
		id: "tanya",
		src: "/assets/characters/tanya.png",
		frames: 4,
		columns: 2,
		fps: 8
	},
	{
		id: "ghost",
		src: "/assets/characters/sleepy-ghost.png",
		frames: 4,
		columns: 2,
		fps: 6
	},
	{
		id: "boss",
		src: "/assets/characters/boss.png",
		frames: 4,
		columns: 2,
		fps: 4
	},
	{
		id: "props",
		src: "/assets/obstacles/props.png",
		frames: 4,
		columns: 2,
		fps: 1
	},
	{
		id: "pickups",
		src: "/assets/collectibles/pickups.png",
		frames: 4,
		columns: 2,
		fps: 1
	},
	{
		id: "cloud",
		src: "/assets/obstacles/dream-cloud.png",
		frames: 4,
		columns: 2,
		fps: 8
	}
];
async function loadSprite(def) {
	if (typeof Image === "undefined") return {
		def,
		image: null
	};
	try {
		const image = new Image();
		image.decoding = "async";
		const loaded = await new Promise((resolve, reject) => {
			image.onload = () => resolve(image);
			image.onerror = () => reject(new Error(def.src));
			image.src = def.src;
		});
		if (!loaded.naturalWidth) return {
			def,
			image: null
		};
		return {
			def,
			image: loaded
		};
	} catch {
		return {
			def,
			image: null
		};
	}
}
async function loadAllSprites() {
	const pairs = await Promise.all(SPRITES.map(async (def) => [def.id, await loadSprite(def)]));
	return new Map(pairs);
}
function drawFrame(ctx, sprite, frame, dx, dy, dw, dh) {
	const image = sprite?.image;
	if (!image || !image.naturalWidth || !sprite) return false;
	const cols = sprite.def.columns;
	const rows = Math.ceil(sprite.def.frames / cols);
	const fw = image.naturalWidth / cols;
	const fh = image.naturalHeight / rows;
	const index = (frame % sprite.def.frames + sprite.def.frames) % sprite.def.frames;
	const col = index % cols;
	const row = Math.floor(index / cols);
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(image, col * fw, row * fh, fw, fh, dx, dy, dw, dh);
	return true;
}
// src/game/config.ts
var CONFIG = {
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
	dtCap: .05,
	fixedDt: 1 / 60,
	starBonus: 1,
	candyBonus: 2,
	coffeeScoreIfShielded: 1,
	invuln: .9,
	flapDebounce: .07,
	victoryBonus: 5,
	pickup: 22,
	cloudW: 46,
	cloudH: 34
};
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}
function difficulty(score) {
	const t = clamp(score / 18, 0, 1);
	return {
		speed: CONFIG.baseSpeed + (CONFIG.maxSpeed - CONFIG.baseSpeed) * t,
		gap: CONFIG.baseGap + (CONFIG.minGap - CONFIG.baseGap) * t,
		spacing: CONFIG.baseSpacing + (CONFIG.minSpacing - CONFIG.baseSpacing) * t
	};
}
// src/game/draw.ts
var SKY = [
	"#14132b",
	"#1a1d45",
	"#24315f",
	"#2c3d72",
	"#3a4d86"
];
var INK = "#1a1630";
var CREAM = "#fff4e4";
var BLUSH = "#f3b6d4";
var LILAC = "#c9b6f5";
var GOLD = "#f0c96a";
var MINT = "#9ee0c8";
function makeSnow(count = 42) {
	const flakes = [];
	for (let i = 0; i < count; i += 1) flakes.push({
		x: Math.random() * CONFIG.worldW,
		y: Math.random() * CONFIG.worldH,
		s: 1 + Math.floor(Math.random() * 3),
		v: 18 + Math.random() * 36,
		drift: Math.random() * Math.PI * 2
	});
	return flakes;
}
function updateSnow(flakes, dt, wind) {
	for (const flake of flakes) {
		flake.y += flake.v * dt;
		flake.x += Math.sin(flake.drift + flake.y * .02) * 10 * dt + wind * dt;
		flake.drift += dt;
		if (flake.y > CONFIG.worldH + 4) {
			flake.y = -6;
			flake.x = Math.random() * CONFIG.worldW;
		}
		if (flake.x < -8) flake.x = CONFIG.worldW + 4;
		if (flake.x > CONFIG.worldW + 8) flake.x = -4;
	}
}
function burst(sparks, x, y, color, n = 10) {
	for (let i = 0; i < n; i += 1) {
		if (sparks.length >= 80) sparks.shift();
		const a = Math.PI * 2 * i / n + Math.random() * .4;
		const sp = 30 + Math.random() * 90;
		sparks.push({
			x,
			y,
			vx: Math.cos(a) * sp,
			vy: Math.sin(a) * sp - 20,
			life: .45 + Math.random() * .35,
			max: .8,
			color,
			size: 2 + Math.floor(Math.random() * 3)
		});
	}
}
function updateSparks(sparks, dt) {
	for (const spark of sparks) {
		spark.life -= dt;
		spark.x += spark.vx * dt;
		spark.y += spark.vy * dt;
		spark.vy += 80 * dt;
	}
	for (let i = sparks.length - 1; i >= 0; i -= 1) if (sparks[i].life <= 0) sparks.splice(i, 1);
}
function px(ctx, x, y, w, h, color) {
	ctx.fillStyle = color;
	ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function drawTanyaFallback(ctx, x, y, frame) {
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
function drawGhostFallback(ctx, x, y, s, frame) {
	ctx.fillStyle = "#8d74d6";
	ctx.beginPath();
	ctx.arc(x, y, s * .42, Math.PI, 0);
	ctx.lineTo(x + s * .42, y + s * .28);
	ctx.lineTo(x + s * .2, y + s * .16);
	ctx.lineTo(x, y + s * .32);
	ctx.lineTo(x - s * .2, y + s * .16);
	ctx.lineTo(x - s * .42, y + s * .28);
	ctx.fill();
	ctx.fillStyle = "#d7ccf6";
	ctx.beginPath();
	ctx.ellipse(x, y + s * .05, s * .18, s * .14, 0, 0, Math.PI * 2);
	ctx.fill();
	const shut = frame % 4 === 1;
	ctx.fillStyle = INK;
	if (shut) {
		px(ctx, x - s * .16, y - s * .02, s * .1, 2, INK);
		px(ctx, x + s * .06, y - s * .02, s * .1, 2, INK);
	} else {
		px(ctx, x - s * .16, y - s * .06, s * .1, s * .1, INK);
		px(ctx, x + s * .06, y - s * .06, s * .1, s * .1, INK);
	}
	px(ctx, x - s * .08, y + s * .08, s * .16, 2, "#5d4a96");
}
function renderWorld(ctx, sim, sprites, flakes, sparks, shake) {
	const w = CONFIG.worldW;
	const h = CONFIG.worldH;
	ctx.save();
	ctx.imageSmoothingEnabled = false;
	if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
	const band = Math.ceil(h / SKY.length);
	for (let i = 0; i < SKY.length; i += 1) {
		ctx.fillStyle = SKY[i];
		ctx.fillRect(0, i * band, w, band + 1);
	}
	if (sim.phase === "boss" || sim.phase === "fade") {
		ctx.fillStyle = "rgba(90, 60, 140, 0.18)";
		ctx.fillRect(0, 0, w, h);
	}
	const t = sim.time;
	for (let i = 0; i < 28; i += 1) {
		const sx = (i * 97 + t * (4 + i % 3)) % (w + 20) - 10;
		const sy = i * 53 % (h * .62);
		ctx.globalAlpha = .35 + (.45 + .55 * Math.abs(Math.sin(t * 1.4 + i))) * .65;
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
	ctx.arc(moonX + 8, 80, 6, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = SKY[2];
	ctx.beginPath();
	ctx.arc(moonX + 14, 82, 22, 0, Math.PI * 2);
	ctx.fill();
	const mountainShift = t * 16 % w;
	ctx.fillStyle = "#2a3568";
	for (let i = -1; i < 4; i += 1) {
		const x = i * 160 - mountainShift;
		ctx.beginPath();
		ctx.moveTo(x, h * .62);
		ctx.lineTo(x + 70, h * .4);
		ctx.lineTo(x + 150, h * .62);
		ctx.fill();
	}
	ctx.fillStyle = "#3c4c86";
	const treeShift = t * 36 % 90;
	for (let i = -1; i < 8; i += 1) {
		const x = i * 90 - treeShift;
		ctx.fillRect(x + 18, h * .58, 8, 46);
		ctx.beginPath();
		ctx.moveTo(x, h * .6);
		ctx.lineTo(x + 22, h * .46);
		ctx.lineTo(x + 44, h * .6);
		ctx.fill();
	}
	ctx.fillStyle = "#d5def7";
	for (const flake of flakes.filter((flake) => flake.s < 3)) ctx.fillRect(flake.x, flake.y, flake.s, flake.s);
	for (const gate of sim.gates) drawGate(ctx, sprites, gate.kind, gate.x, gate.w, gate.gapY, gate.gapH, t + gate.bob);
	for (const pickup of sim.pickups) {
		const bob = Math.sin(t * 3 + pickup.bob) * 4;
		drawPickup(ctx, sprites, pickup.kind, pickup.x, pickup.y + bob, t);
	}
	for (const cloud of sim.clouds) {
		const bob = Math.sin(t * 4 + cloud.bob) * 3;
		const frame = Math.floor(t * 8 + cloud.bob) % 4;
		if (!drawFrame(ctx, sprites.get("cloud"), frame, cloud.x - 28, cloud.y + bob - 24, 56, 48)) {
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
	if (sim.phase === "boss" || sim.phase === "fade" || sim.screen === "victory") drawBoss(ctx, sprites, t, sim.phase === "fade" || sim.screen === "victory");
	const sleepy = sim.screen === "gameover" || sim.phase === "dying";
	const drawY = sim.screen === "gameover" ? CONFIG.worldH * .34 : sim.y;
	const frame = Math.floor(t * 8) % 4;
	const rot = sleepy ? 1.15 : clampRot(sim.vy);
	ctx.save();
	ctx.translate(CONFIG.playerX, drawY);
	ctx.rotate(rot);
	if (!drawFrame(ctx, sprites.get("tanya"), sleepy ? 0 : frame, -29, -32, 58, 64)) drawTanyaFallback(ctx, 0, 0, frame);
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
		ctx.globalAlpha = .9;
		ctx.fillRect(flake.x, flake.y, flake.s, flake.s);
	}
	ctx.globalAlpha = 1;
	ctx.fillStyle = "#f4f7ff";
	ctx.fillRect(0, h - CONFIG.groundH, w, CONFIG.groundH);
	ctx.fillStyle = "#d5def5";
	for (let x = 0; x < w; x += 14) {
		const n = 6 + x / 14 % 3 * 3;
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
function clampRot(vy) {
	return Math.max(-1, Math.min(1, vy / CONFIG.maxFall)) * .55;
}
function drawGate(ctx, sprites, kind, x, w, gapY, gapH, time) {
	const topH = gapY - gapH / 2;
	const bot = gapY + gapH / 2;
	const spriteId = kind === 4 ? "ghost" : "props";
	const frame = kind === 4 ? Math.floor(time * 6) % 4 : kind % 4;
	const sway = Math.sin(time * 2) * 2;
	tileObstacle(ctx, sprites, spriteId, frame, x + sway, 0, w, topH, true);
	tileObstacle(ctx, sprites, spriteId, frame, x - sway, bot, w, CONFIG.worldH - bot, false);
}
function tileObstacle(ctx, sprites, id, frame, x, y, w, h, capAtBottom) {
	if (h <= 4) return;
	ctx.fillStyle = id === "ghost" ? "#7d68cc" : frame === 0 ? "#e7a0c4" : frame === 1 ? "#b7a4ea" : frame === 2 ? "#9eb4ea" : "#e3c16a";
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
function drawPickup(ctx, sprites, kind, x, y, time) {
	const frame = kind === "star" ? 0 : kind === "coffee" ? 1 : 2;
	const pulse = 32 + Math.sin(time * 5) * 2;
	if (drawFrame(ctx, sprites.get("pickups"), frame, x - pulse / 2, y - pulse / 2, pulse, pulse)) return;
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
function drawZzz(ctx, x, y, time) {
	ctx.fillStyle = CREAM;
	for (let i = 0; i < 3; i += 1) {
		const s = 5 + i * 2;
		const yy = y - 36 - i * 16 - (time * 22 + i * 8) % 14;
		const xx = x + 18 + i * 10;
		ctx.fillRect(xx, yy, s, 2);
		ctx.fillRect(xx + s - 2, yy, 2, s);
		ctx.fillRect(xx, yy + s - 2, s, 2);
	}
}
function drawBoss(ctx, sprites, time, asleep) {
	const frame = asleep ? 2 : Math.floor(time * 4) % 4;
	const y = (asleep ? 168 : 78) + Math.sin(time * 1.4) * 5;
	const size = asleep ? 140 : 92;
	const x = CONFIG.worldW - (asleep ? 148 : 96);
	ctx.save();
	if (asleep) ctx.globalAlpha = .72;
	if (!drawFrame(ctx, sprites.get("boss"), frame, x, y, size, size)) drawGhostFallback(ctx, x + size / 2, y + size * .55, size, frame);
	ctx.restore();
}
// src/game/collision.ts
function aabb(a, b) {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
// src/game/sim.ts
function emptyEvents() {
	return {
		flapped: false,
		passed: 0,
		pickups: [],
		shieldBreak: false,
		died: false,
		bossStart: false,
		victory: false
	};
}
function createSim(best = 0, rng = Math.random) {
	const spacing = difficulty(0).spacing;
	return {
		screen: "menu",
		phase: "run",
		y: CONFIG.worldH * .46,
		vy: 0,
		score: 0,
		best,
		shield: false,
		gates: [],
		pickups: [],
		clouds: [],
		nextId: 1,
		since: spacing * .42,
		bossTime: 0,
		cloudCd: .6,
		invuln: 0,
		deadT: 0,
		time: 0,
		flapCd: 0,
		lastGapY: CONFIG.worldH * .46,
		rng,
		victoryAwarded: false
	};
}
function resetSim(sim) {
	const next = createSim(sim.best, sim.rng);
	next.screen = "playing";
	Object.assign(sim, next);
}
function playerBox(y) {
	return {
		x: CONFIG.playerX - CONFIG.playerW / 2,
		y: y - CONFIG.playerH / 2,
		w: CONFIG.playerW,
		h: CONFIG.playerH
	};
}
function gapBounds(gapH) {
	return {
		minY: gapH / 2 + 40,
		maxY: CONFIG.worldH - CONFIG.groundH - gapH / 2 - 18
	};
}
function nextGapY(prev, gapH, rng) {
	const { minY, maxY } = gapBounds(gapH);
	return clamp(prev + (rng() - .5) * 190, minY, maxY);
}
function gateRects(gate) {
	const top = gate.gapY - gate.gapH / 2;
	const bot = gate.gapY + gate.gapH / 2;
	return [{
		x: gate.x,
		y: 0,
		w: gate.w,
		h: Math.max(0, top)
	}, {
		x: gate.x,
		y: bot,
		w: gate.w,
		h: Math.max(0, CONFIG.worldH - bot)
	}];
}
function resolveHit(shield) {
	if (shield) return {
		shield: false,
		dead: false,
		consumed: true
	};
	return {
		shield: false,
		dead: true,
		consumed: false
	};
}
function applyPickup(kind, score, shield) {
	if (kind === "star") return {
		score: score + CONFIG.starBonus,
		shield,
		gotShield: false
	};
	if (kind === "candy") return {
		score: score + CONFIG.candyBonus,
		shield,
		gotShield: false
	};
	if (shield) return {
		score: score + CONFIG.coffeeScoreIfShielded,
		shield: true,
		gotShield: false
	};
	return {
		score,
		shield: true,
		gotShield: true
	};
}
function idOf(sim) {
	const id = sim.nextId;
	sim.nextId += 1;
	return id;
}
function spawnGate(sim, x) {
	const gapH = difficulty(sim.score).gap;
	const gapY = nextGapY(sim.lastGapY, gapH, sim.rng);
	sim.lastGapY = gapY;
	const gate = {
		id: idOf(sim),
		x,
		w: CONFIG.gateW,
		gapY,
		gapH,
		kind: Math.floor(sim.rng() * 5),
		scored: false,
		bob: sim.rng() * Math.PI * 2
	};
	sim.gates.push(gate);
	const roll = sim.rng();
	if (roll < .72) {
		const kind = roll < .46 ? "star" : roll < .62 ? "candy" : "coffee";
		const room = gate.gapH / 2 - 28;
		const y = gate.gapY + (sim.rng() - .5) * room * 1.2;
		sim.pickups.push({
			id: idOf(sim),
			x: gate.x + gate.w * .5,
			y: clamp(y, gate.gapY - room, gate.gapY + room),
			kind,
			taken: false,
			bob: sim.rng() * Math.PI * 2
		});
	}
}
function spawnCloud(sim, y) {
	sim.clouds.push({
		id: idOf(sim),
		x: CONFIG.worldW + 24,
		y,
		w: CONFIG.cloudW,
		h: CONFIG.cloudH,
		bob: sim.rng() * Math.PI * 2
	});
}
function spawnBossWave(sim) {
	const gap = 210;
	const min = 110;
	const max = CONFIG.worldH - CONFIG.groundH - 110;
	const center = min + sim.rng() * (max - min);
	if (sim.rng() < .42) {
		spawnCloud(sim, center);
		return;
	}
	spawnCloud(sim, clamp(center - gap / 2, 70, CONFIG.worldH - 90));
	spawnCloud(sim, clamp(center + gap / 2, 70, CONFIG.worldH - 90));
}
function outOfBounds(y) {
	const box = playerBox(y);
	return box.y < CONFIG.ceilH || box.y + box.h > CONFIG.worldH - CONFIG.groundH;
}
function hurt(sim, events) {
	const result = resolveHit(sim.shield);
	sim.shield = result.shield;
	if (result.consumed) {
		events.shieldBreak = true;
		sim.invuln = CONFIG.invuln;
		sim.vy = CONFIG.jumpVy * .42;
		return;
	}
	if (result.dead) {
		sim.phase = "dying";
		sim.deadT = .7;
		sim.vy = 280;
		events.died = true;
	}
}
function scroll(list, dx) {
	for (const item of list) item.x -= dx;
}
function skipToBoss(sim) {
	sim.screen = "playing";
	sim.phase = "boss";
	sim.score = Math.max(sim.score, CONFIG.bossScore);
	sim.gates = [];
	sim.pickups = [];
	sim.clouds = [];
	sim.bossTime = 0;
	sim.cloudCd = .2;
	sim.deadT = 0;
	sim.invuln = 0;
	sim.y = CONFIG.worldH * .42;
	sim.vy = 0;
}
function finishBoss(sim) {
	if (sim.phase === "boss" || sim.phase === "fade") {
		sim.bossTime = CONFIG.bossDuration;
		sim.phase = "fade";
	}
}
function step(sim, rawDt, flap) {
	const events = emptyEvents();
	const dt = clamp(rawDt, 0, CONFIG.dtCap);
	sim.time += dt;
	sim.flapCd = Math.max(0, sim.flapCd - dt);
	sim.invuln = Math.max(0, sim.invuln - dt);
	if (sim.screen === "menu") {
		sim.y = CONFIG.worldH * .42 + Math.sin(sim.time * 1.7) * 16;
		sim.vy = Math.cos(sim.time * 1.7) * 40;
		return events;
	}
	if (sim.screen === "paused" || sim.screen === "gameover" || sim.screen === "victory") return events;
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
	const speed = sim.phase === "boss" || sim.phase === "fade" ? diff.speed * .72 : diff.speed;
	if (flap && sim.flapCd <= 0) {
		sim.vy = CONFIG.jumpVy;
		sim.flapCd = CONFIG.flapDebounce;
		events.flapped = true;
	} else sim.vy = clamp(sim.vy + CONFIG.gravity * dt, -CONFIG.maxRise, CONFIG.maxFall);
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
		sim.cloudCd = .35;
		events.bossStart = true;
	} else if (sim.phase === "boss") {
		sim.bossTime += dt;
		sim.cloudCd -= dt;
		if (sim.cloudCd <= 0) {
			spawnBossWave(sim);
			sim.cloudCd = .92;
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
		if (aabb(box, {
			x: pickup.x - CONFIG.pickup / 2,
			y: pickup.y - CONFIG.pickup / 2,
			w: CONFIG.pickup,
			h: CONFIG.pickup
		})) {
			pickup.taken = true;
			const applied = applyPickup(pickup.kind, sim.score, sim.shield);
			sim.score = applied.score;
			sim.shield = applied.shield;
			events.pickups.push(pickup.kind);
		}
	}
	if (sim.invuln <= 0) {
		if (outOfBounds(sim.y)) hurt(sim, events);
		else if (sim.phase === "run" || sim.phase === "clear" || sim.phase === "boss") {
			let hit = false;
			for (const gate of sim.gates) {
				if (hit) break;
				for (const rect of gateRects(gate)) if (rect.h > 0 && aabb(box, rect)) {
					hit = true;
					break;
				}
			}
			if (!hit) {
				for (const cloud of sim.clouds) if (aabb(box, {
					x: cloud.x - cloud.w / 2,
					y: cloud.y - cloud.h / 2,
					w: cloud.w,
					h: cloud.h
				})) {
					hit = true;
					break;
				}
			}
			if (hit) hurt(sim, events);
		}
	}
	if (!events.died) {
		for (const gate of sim.gates) if (!gate.scored && gate.x + gate.w < CONFIG.playerX - CONFIG.playerW * .2) {
			gate.scored = true;
			sim.score += 1;
			events.passed += 1;
			if (sim.phase === "run" && sim.score >= CONFIG.bossScore) sim.phase = "clear";
		}
	}
	sim.gates = sim.gates.filter((gate) => gate.x + gate.w > -48);
	sim.pickups = sim.pickups.filter((pickup) => !pickup.taken && pickup.x > -40);
	sim.clouds = sim.clouds.filter((cloud) => cloud.x > -60);
	return events;
}
// src/game/storage.ts
var SAVE_KEY = "tanya-wake-up-v1";
function defaultSave() {
	return {
		version: 1,
		best: 0,
		muted: false,
		runs: 0
	};
}
function whole(value) {
	const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
	if (!Number.isFinite(n) || n < 0) return null;
	return Math.floor(n);
}
function loadSave(storage) {
	if (!storage) return defaultSave();
	try {
		const raw = storage.getItem(SAVE_KEY);
		if (!raw) return defaultSave();
		const data = JSON.parse(raw);
		if (!data || typeof data !== "object") return defaultSave();
		return {
			version: 1,
			best: whole(data.best) ?? 0,
			muted: Boolean(data.muted),
			runs: whole(data.runs) ?? 0
		};
	} catch {
		return defaultSave();
	}
}
function writeSave(storage, data) {
	if (!storage) return;
	try {
		storage.setItem(SAVE_KEY, JSON.stringify({
			...data,
			version: 1
		}));
	} catch {}
}
function browserStorage() {
	try {
		if (typeof localStorage === "undefined") return null;
		const probe = "__tanya_probe__";
		localStorage.setItem(probe, "1");
		localStorage.removeItem(probe);
		return localStorage;
	} catch {
		return null;
	}
}
// src/game/runtime.ts
function mountGame(canvas, onUi) {
	const store = browserStorage();
	let save = loadSave(store);
	const audio = new AudioBus();
	audio.muted = save.muted;
	let sim = createSim(save.best);
	let sprites = /* @__PURE__ */ new Map();
	let flakes = makeSnow();
	let sparks = [];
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
	const snapshot = () => ({
		screen: sim.screen,
		score: sim.score,
		best: Math.max(sim.best, save.best),
		shield: sim.shield,
		muted: audio.muted,
		boss: sim.phase === "boss" || sim.phase === "fade",
		bossLeft: Math.max(0, Math.ceil(CONFIG.bossDuration - sim.bossTime)),
		ready: true,
		hint: sim.screen === "playing" && sim.time < 2.6 && sim.score === 0 && sim.phase === "run"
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
			runs: save.runs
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
		const cap = 144e4;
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
	const playSounds = (events) => {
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
			for (let i = 0; i < 4; i += 1) burst(sparks, 40 + i * 80, 80 + i % 2 * 40, i % 2 ? "#f0c96a" : "#f3b6d4", 12);
		}
	};
	const frame = (now) => {
		if (!running) return;
		lastFrameAt = now;
		try {
			const dt = Math.min(.05, (now - last) / 1e3);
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
			if (sim.screen !== prevScreen && (sim.screen === "gameover" || sim.screen === "victory")) persist();
			shake = Math.max(0, shake - dt * 18);
			updateSnow(flakes, dt, sim.screen === "playing" ? 18 : 6);
			updateSparks(sparks, dt);
			if (sim.screen === "victory" && sparks.length < 40 && Math.random() < .4) burst(sparks, 40 + Math.random() * (CONFIG.worldW - 80), -4, Math.random() < .5 ? "#f0c96a" : "#f3b6d4", 2);
			resize();
			fit();
			renderWorld(ctx, sim, sprites, flakes, sparks, shake);
			publish();
		} catch (error) {
			console.error(error);
		}
		raf = requestAnimationFrame(frame);
	};
	const onPointer = (event) => {
		if (sim.screen !== "playing" || sim.phase === "dying") return;
		event.preventDefault();
		audio.unlock();
		audio.startMusic();
		flapQueued = true;
	};
	const onKey = (event) => {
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
				} catch {}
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
		if (sim.screen === "playing" && sim.time < .45) return;
		try {
			audio.unlock();
			audio.startMusic();
		} catch {}
		save = {
			...save,
			runs: save.runs + 1
		};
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
		} catch {}
		save = {
			...save,
			runs: save.runs + 1
		};
		launch();
		persist();
		publish();
	};
	const menu = () => {
		audio.tap();
		sim = createSim(Math.max(save.best, sim.best));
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
	loadAllSprites().then((map) => {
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
			sim.deadT = .05;
		}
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
		snapshot
	};
}
// src/components/TanyaGame.tsx
var INITIAL = {
	screen: "menu",
	score: 0,
	best: 0,
	shield: false,
	muted: false,
	boss: false,
	bossLeft: 0,
	ready: false,
	hint: false
};
function TanyaGame() {
	const canvasRef = useRef(null);
	const gameRef = useRef(null);
	const [ui, setUi] = useState(INITIAL);
	const [sideways, setSideways] = useState(false);
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const game = mountGame(canvas, setUi);
		gameRef.current = game;
		if ("serviceWorker" in navigator) navigator.serviceWorker.register("/service-worker.js").catch(() => void 0);
		return () => game.destroy();
	}, []);
	useEffect(() => {
		const query = window.matchMedia("(orientation: landscape) and (max-height: 520px)");
		const sync = () => setSideways(query.matches);
		sync();
		query.addEventListener("change", sync);
		return () => query.removeEventListener("change", sync);
	}, []);
	const press = (run) => (event) => {
		event.preventDefault();
		event.stopPropagation();
		run();
	};
	const best = Math.max(ui.best, ui.score && ui.screen !== "playing" ? ui.score : ui.best);
	return /* @__PURE__ */ jsxs("main", {
		className: "stage",
		children: [
			/* @__PURE__ */ jsx("canvas", {
				ref: canvasRef,
				"aria-label": "TANYA: WAKE UP!"
			}),
			ui.screen === "playing" ? /* @__PURE__ */ jsxs("div", {
				className: "hud",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
					className: "hud-top",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "score-block",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "score-label",
								children: messages.score
							}),
							/* @__PURE__ */ jsx("span", {
								className: "score-value",
								children: ui.score
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "score-label",
								children: [
									messages.best,
									" ",
									ui.best
								]
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "hud-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "icon-btn",
							"aria-label": messages.pause,
							onPointerDown: press(() => gameRef.current?.pause()),
							children: /* @__PURE__ */ jsx(Pause, { size: 20 })
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "icon-btn",
							"data-on": ui.muted ? "false" : "true",
							"aria-label": ui.muted ? messages.soundOff : messages.soundOn,
							onPointerDown: press(() => gameRef.current?.toggleMute()),
							children: ui.muted ? /* @__PURE__ */ jsx(VolumeX, { size: 20 }) : /* @__PURE__ */ jsx(Volume2, { size: 20 })
						})]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "chips",
					children: [ui.shield ? /* @__PURE__ */ jsxs("div", {
						className: "chip",
						children: [/* @__PURE__ */ jsx(Coffee, { size: 16 }), messages.shield]
					}) : null, ui.boss ? /* @__PURE__ */ jsxs("div", {
						className: "chip boss-chip",
						children: [
							messages.boss,
							" · ",
							Math.ceil(ui.bossLeft)
						]
					}) : null]
				})] }), ui.hint ? /* @__PURE__ */ jsx("p", {
					className: "tap-hint",
					children: messages.hint
				}) : null]
			}) : null,
			ui.screen === "menu" ? /* @__PURE__ */ jsx("div", {
				className: "screen screen-menu",
				onPointerDown: (event) => {
					if (event.target.closest("[data-sound]")) return;
					event.preventDefault();
					gameRef.current?.play();
				},
				children: /* @__PURE__ */ jsxs("section", {
					className: "screen-card",
					children: [
						/* @__PURE__ */ jsx("p", {
							className: "eyebrow",
							children: messages.eyebrow
						}),
						/* @__PURE__ */ jsxs("h1", {
							className: "title",
							children: [
								messages.titleLead,
								/* @__PURE__ */ jsx("br", {}),
								/* @__PURE__ */ jsx("span", { children: messages.titleRest })
							]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "lede",
							children: messages.tagline
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "best-line",
							children: [
								messages.best,
								": ",
								ui.best
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn",
								children: messages.play
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "icon-btn",
								"data-sound": "1",
								"data-on": ui.muted ? "false" : "true",
								"aria-label": ui.muted ? messages.soundOff : messages.soundOn,
								onPointerDown: press(() => gameRef.current?.toggleMute()),
								children: ui.muted ? /* @__PURE__ */ jsx(VolumeX, { size: 20 }) : /* @__PURE__ */ jsx(Volume2, { size: 20 })
							})]
						})
					]
				})
			}) : null,
			ui.screen === "paused" ? /* @__PURE__ */ jsx("div", {
				className: "screen screen-menu",
				children: /* @__PURE__ */ jsxs("section", {
					className: "screen-card",
					children: [
						/* @__PURE__ */ jsx("p", {
							className: "eyebrow",
							children: messages.pause
						}),
						/* @__PURE__ */ jsx("h2", {
							className: "title",
							children: ui.score
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "actions",
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "btn",
									onPointerDown: press(() => gameRef.current?.resume()),
									children: messages.resume
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "btn btn-ghost",
									onPointerDown: press(() => gameRef.current?.restart()),
									children: messages.restart
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "btn btn-ghost",
									onPointerDown: press(() => gameRef.current?.toggleMute()),
									children: ui.muted ? messages.soundOff : messages.soundOn
								})
							]
						})
					]
				})
			}) : null,
			ui.screen === "gameover" ? /* @__PURE__ */ jsx("div", {
				className: "screen screen-menu",
				children: /* @__PURE__ */ jsxs("section", {
					className: "screen-card",
					children: [
						/* @__PURE__ */ jsxs("p", {
							className: "eyebrow",
							children: [
								messages.score,
								" ",
								ui.score
							]
						}),
						/* @__PURE__ */ jsx("h2", {
							className: "title",
							children: messages.gameOverTitle
						}),
						/* @__PURE__ */ jsx("p", {
							className: "lede",
							children: messages.gameOverLine
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "best-line",
							children: [
								messages.best,
								": ",
								best
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn",
								onPointerDown: press(() => gameRef.current?.restart()),
								children: /* @__PURE__ */ jsxs("span", {
									className: "inline-flex items-center gap-2",
									children: [/* @__PURE__ */ jsx(RotateCcw, { size: 16 }), messages.tryAgain]
								})
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn btn-ghost",
								onPointerDown: press(() => gameRef.current?.menu()),
								children: messages.menu
							})]
						})
					]
				})
			}) : null,
			ui.screen === "victory" ? /* @__PURE__ */ jsx("div", {
				className: "screen screen-menu",
				children: /* @__PURE__ */ jsxs("section", {
					className: "screen-card",
					children: [
						/* @__PURE__ */ jsxs("p", {
							className: "eyebrow",
							children: [
								messages.score,
								" ",
								ui.score
							]
						}),
						/* @__PURE__ */ jsx("h2", {
							className: "title",
							children: messages.victoryTitle
						}),
						/* @__PURE__ */ jsx("p", {
							className: "lede",
							children: messages.victoryLine
						}),
						messages.personalNote ? /* @__PURE__ */ jsx("p", {
							className: "note",
							children: messages.personalNote
						}) : null,
						/* @__PURE__ */ jsxs("p", {
							className: "best-line",
							children: [
								messages.best,
								": ",
								best
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn btn-gold",
								onPointerDown: press(() => gameRef.current?.menu()),
								children: messages.menu
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn btn-ghost",
								onPointerDown: press(() => gameRef.current?.restart()),
								children: messages.restart
							})]
						})
					]
				})
			}) : null,
			sideways ? /* @__PURE__ */ jsx("div", {
				className: "rotate-lock",
				children: /* @__PURE__ */ jsx("p", { children: messages.rotate })
			}) : null
		]
	});
}
// src/routes/index.tsx?tsr-split=component
function Home() {
	return /* @__PURE__ */ jsx(TanyaGame, {});
}
export { Home as component };
