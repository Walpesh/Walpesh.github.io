import { useEffect, useRef, useState } from "react";
import { Coffee, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { messages } from "@/game/messages";
import { mountGame, type UiSnapshot } from "@/game/runtime";

const INITIAL: UiSnapshot = {
  screen: "menu",
  score: 0,
  best: 0,
  shield: false,
  muted: false,
  boss: false,
  bossLeft: 0,
  ready: false,
};

export function TanyaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof mountGame> | null>(null);
  const [ui, setUi] = useState<UiSnapshot>(INITIAL);
  const [sideways, setSideways] = useState(false);

  useEffect(() => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const game = mountGame(canvas, setUi);
      gameRef.current = game;
      // static hosting (GitHub Pages) has no Vite env vars, use true instead of import.meta.env.PROD
      if (true && "serviceWorker" in navigator) {
        void navigator.serviceWorker.register("/service-worker.js").catch(() => undefined);
      }
    } catch (err) {
      // console.error(err); // debug: log error to see source location
      // gracefully fail — game won't start but SPA still hydrates
    }
    return () => gameRef.current?.destroy();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(orientation: landscape) and (max-height: 520px)");
    const sync = () => setSideways(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const best = Math.max(ui.best, ui.score && ui.screen !== "playing" ? ui.score : ui.best);

  return (
    <main className="stage">
      <canvas ref={canvasRef} aria-label="TANYA: WAKE UP!" />
      {ui.screen === "playing" ? (
        <div className="hud">
          <div>
            <div className="hud-top">
              <div className="score-block">
                <span className="score-label">{messages.score}</span>
                <span className="score-value">{ui.score}</span>
                <span className="score-label">
                  {messages.best} {ui.best}
                </span>
              </div>
              <div className="hud-actions">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={messages.pause}
                  onClick={() => gameRef.current?.pause()}
                >
                  <Pause size={20} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  data-on={ui.muted ? "false" : "true"}
                  aria-label={ui.muted ? messages.soundOff : messages.soundOn}
                  onClick={() => gameRef.current?.toggleMute()}
                >
                  {ui.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
              </div>
            </div>
            <div className="chips">
              {ui.shield ? (
                <div className="chip">
                  <Coffee size={16} />
                  {messages.shield}
                </div>
              ) : null}
              {ui.boss ? (
                <div className="chip boss-chip">
                  {messages.boss} · {Math.ceil(ui.bossLeft)}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {ui.screen === "menu" ? (
        <div className="screen screen-menu">
          <section className="screen-card">
            <p className="eyebrow">{messages.eyebrow}</p>
            <h1 className="title">
              {messages.titleLead}
              <br />
              <span>{messages.titleRest}</span>
            </h1>
            <p className="lede">{messages.tagline}</p>
            <p className="best-line">
              {messages.best}: {ui.best}
            </p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => gameRef.current?.play()}>
                {messages.play}
              </button>
              <button
                type="button"
                className="icon-btn"
                data-on={ui.muted ? "false" : "true"}
                aria-label={ui.muted ? messages.soundOff : messages.soundOn}
                onClick={() => gameRef.current?.toggleMute()}
              >
                {ui.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {ui.screen === "paused" ? (
        <div className="screen screen-menu">
          <section className="screen-card">
            <p className="eyebrow">{messages.pause}</p>
            <h2 className="title">{ui.score}</h2>
            <div className="actions">
              <button type="button" className="btn" onClick={() => gameRef.current?.resume()}>
                {messages.resume}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => gameRef.current?.restart()}>
                {messages.restart}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => gameRef.current?.toggleMute()}
              >
                {ui.muted ? messages.soundOff : messages.soundOn}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {ui.screen === "gameover" ? (
        <div className="screen screen-menu">
          <section className="screen-card">
            <p className="eyebrow">{messages.score} {ui.score}</p>
            <h2 className="title">{messages.gameOverTitle}</h2>
            <p className="lede">{messages.gameOverLine}</p>
            <p className="best-line">
              {messages.best}: {best}
            </p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => gameRef.current?.restart()}>
                <span className="inline-flex items-center gap-2">
                  <RotateCcw size={16} />
                  {messages.tryAgain}
                </span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => gameRef.current?.menu()}>
                {messages.menu}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {ui.screen === "victory" ? (
        <div className="screen screen-menu">
          <section className="screen-card">
            <p className="eyebrow">{messages.score} {ui.score}</p>
            <h2 className="title">
              {messages.victoryTitle}
            </h2>
            <p className="lede">{messages.victoryLine}</p>
            {messages.personalNote ? <p className="note">{messages.personalNote}</p> : null}
            <p className="best-line">
              {messages.best}: {best}
            </p>
            <div className="actions">
              <button type="button" className="btn btn-gold" onClick={() => gameRef.current?.menu()}>
                {messages.menu}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => gameRef.current?.restart()}>
                {messages.restart}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {sideways ? (
        <div className="rotate-lock">
          <p>{messages.rotate}</p>
        </div>
      ) : null}
    </main>
  );
}
