import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
  hint: false,
};

export function TanyaGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof mountGame> | null>(null);
  const [ui, setUi] = useState<UiSnapshot>(INITIAL);
  const [sideways, setSideways] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = mountGame(canvas, setUi);
    gameRef.current = game;
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/service-worker.js").catch(() => undefined);
    }
    return () => game.destroy();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(orientation: landscape) and (max-height: 520px)");
    const sync = () => setSideways(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const press =
    (run: () => void) =>
    (event: ReactPointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      run();
    };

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
                  onPointerDown={press(() => gameRef.current?.pause())}
                >
                  <Pause size={20} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  data-on={ui.muted ? "false" : "true"}
                  aria-label={ui.muted ? messages.soundOff : messages.soundOn}
                  onPointerDown={press(() => gameRef.current?.toggleMute())}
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
          {ui.hint ? <p className="tap-hint">{messages.hint}</p> : null}
        </div>
      ) : null}

      {ui.screen === "menu" ? (
        <div
          className="screen screen-menu"
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest("[data-sound]")) return;
            event.preventDefault();
            gameRef.current?.play();
          }}
        >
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
              <button type="button" className="btn">
                {messages.play}
              </button>
              <button
                type="button"
                className="icon-btn"
                data-sound="1"
                data-on={ui.muted ? "false" : "true"}
                aria-label={ui.muted ? messages.soundOff : messages.soundOn}
                onPointerDown={press(() => gameRef.current?.toggleMute())}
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
              <button type="button" className="btn" onPointerDown={press(() => gameRef.current?.resume())}>
                {messages.resume}
              </button>
              <button type="button" className="btn btn-ghost" onPointerDown={press(() => gameRef.current?.restart())}>
                {messages.restart}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onPointerDown={press(() => gameRef.current?.toggleMute())}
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
              <button type="button" className="btn" onPointerDown={press(() => gameRef.current?.restart())}>
                <span className="inline-flex items-center gap-2">
                  <RotateCcw size={16} />
                  {messages.tryAgain}
                </span>
              </button>
              <button type="button" className="btn btn-ghost" onPointerDown={press(() => gameRef.current?.menu())}>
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
              <button type="button" className="btn btn-gold" onPointerDown={press(() => gameRef.current?.menu())}>
                {messages.menu}
              </button>
              <button type="button" className="btn btn-ghost" onPointerDown={press(() => gameRef.current?.restart())}>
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
