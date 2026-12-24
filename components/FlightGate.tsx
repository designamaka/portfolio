"use client";

import { Pacifico } from "next/font/google";
import { useEffect, useRef } from "react";

const BULBS = ["#ffc65c", "#ff5a48", "#5fd39a"]; // one for each snowball
const script = Pacifico({ weight: "400", subsets: ["latin"], variable: "--font-fly", preload: false });

// The Christmas greeting on top of the home page until the end of the year: three snowballs light the tree, Santa lands and
// takes you flying, and the town spells Merry Christmas. The two halves have a canvas each and share one band, so the song
// that starts at the tree plays to the end. The flight is built while you play in the snow.
// The inline script in the layout switches it on (html[data-xmas]) before the first paint, so there is no flash. It is a
// native dialog, so the page behind it is inert, Escape works and focus stays inside.
export function FlightGate() {
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dlg.current, html = document.documentElement;
    if (!d || !html.dataset.xmas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches, q = <T extends HTMLElement>(s: string) => d.querySelector<T>(s)!, btn = q<HTMLButtonElement>(".fly-enter");
    type Scene = { leave(): number; stop(): void; readonly arrived: boolean };
    let scene: Scene | undefined, town: Scene | undefined, yard: Scene | undefined, band: { dispose(): void } | undefined, dead = false, leaving = false, done = false, watch = 0;
    if (!d.open) d.showModal();
    btn.focus({ preventScroll: true });

    const ui = { root: d, hint: q(".fly-hint"), step: q(".fly-step"), status: q(".fly-status"), sound: q<HTMLButtonElement>(".fly-sound"), reduced };
    const quit = () => { town?.stop(); yard?.stop(); band?.dispose(); };
    const fail = () => { if (!scene) d.dataset.plain = "1"; }; // no WebGL: a written greeting instead
    (async () => {
      const [{ startChristmas }, { makeSound }] = await Promise.all([import("@/lib/christmas"), import("@/lib/flight/sound")]); if (dead) return;
      const music = makeSound(true); band = music; let sky: (Scene & { begin(): void }) | undefined, state: "wait" | "ready" | "none" = "wait";
      /** the cloud is at its thickest: swap the clearing for the sky */
      const go = () => { if (!sky || dead) return; const keys = document.activeElement === q(".fly-yard"); scene = sky; d.dataset.town = "1"; delete d.dataset.trip; sky.begin(); if (keys) q(".fly-town").focus({ preventScroll: true }); };
      // the slow start of the flight is done first, out of sight; the rest of it is built while you play in the snow
      let shown = () => {}; const show = new Promise<void>((r) => { shown = r; });
      await new Promise<void>((warmed) => {
        import("@/lib/flight").then(({ startFlight }) => startFlight({ ...ui, canvas: q<HTMLCanvasElement>(".fly-town"), count: q(".fly-three"), music, warm: () => { warmed(); return show; } }))
          .then((s) => { if (dead) s.stop(); else { town = sky = s; state = "ready"; } }).catch(() => { state = "none"; warmed(); }); // no flight: the cabin door opens instead
      });
      if (dead) { shown(); return; }
      const y = await startChristmas({ ...ui, canvas: q<HTMLCanvasElement>(".fly-yard"), splats: q(".xmas-splats"), bulbs: q(".fly-bulbs"), next: { music, state: () => state, go } });
      if (dead) { y.stop(); shown(); return; } scene = yard = y; d.dataset.ready = "1"; shown();
    })().catch(fail);

    const finish = () => {
      if (done) return;
      done = true; window.clearInterval(watch); d.classList.add("fly-gone"); // the dark at the bottom of the chimney fades into the real page
      window.setTimeout(() => { d.close(); html.removeAttribute("data-xmas"); quit(); scene = undefined; dead = true; }, reduced ? 0 : 420);
    };
    const enter = () => {
      if (leaving) { finish(); return; } // asked twice: no need to watch the whole way down
      leaving = true; try { sessionStorage.setItem("amaka-xmas-seen", "1"); } catch {}
      const ms = scene?.leave() ?? 0, start = performance.now(); d.classList.add("fly-leaving");
      watch = window.setInterval(() => { if (scene?.arrived || !scene || performance.now() - start > ms + 500) finish(); }, 40);
      if (!ms) finish();
    };
    const onCancel = (e: Event) => { e.preventDefault(); enter(); }, onKeys = () => { d.dataset.keys = "1"; }; // the focus ring is for people using the keyboard
    d.addEventListener("keydown", onKeys); btn.addEventListener("click", enter); d.addEventListener("cancel", onCancel);
    if (html.dataset.xmas === "go") enter(); // pressed before this code had arrived
    return () => { dead = true; window.clearInterval(watch); quit(); btn.removeEventListener("click", enter); d.removeEventListener("keydown", onKeys); d.removeEventListener("cancel", onCancel); };
  }, []);

  return (
    <dialog ref={dlg} className={`fly ${script.variable}`} aria-label="Merry Christmas">
      <canvas className="fly-scene fly-town" tabIndex={0} aria-label="Santa's sleigh flying over a dark, snowy town at night. The arrow keys steer. Press Enter or space to drop a present on the nearest house. Each present lights part of the town, and when it is all lit the windows spell Merry Christmas." />
      <canvas className="fly-scene fly-yard" tabIndex={0} aria-label="A snowy clearing with a dark Christmas tree, a cabin and a snowman. Press Enter or space to throw a snowball at the tree. Three snowballs light it, then Santa takes you flying. The arrow keys roll the snowball through the snow to make it bigger." />
      <div className="xmas-splats" aria-hidden="true" />
      <p className="fly-bye">Merry Christmas</p>
      <div className="fly-ui">
        <svg className="fly-count fly-three" viewBox="0 0 126 50" aria-hidden="true">
          {Array.from({ length: 3 }, (_, i) => <g key={i} data-b="" transform={`translate(${21 + i * 42} 47)`}><path className="wall" d={i % 3 === 1 ? "M-12 0V-23L0-36 12-23V0Z" : "M-14 0V-16L0-29 14-16V0Z"} /><path className="roof" d={i % 3 === 1 ? "M-16-19.500 0-37 16-19.500" : "M-18-12.500 0-30 18-12.500"} /><rect className="pane" x="-5" y={i % 3 === 1 ? -19 : -14} width="10" height="10" rx="1" /></g>)}
        </svg>
        <svg className="fly-bulbs" viewBox="0 0 168 62" aria-hidden="true">
          <path d="M0 5Q84 36 168 5" />
          {BULBS.map((c, i) => <g key={i} data-b="" style={{ "--c": c } as React.CSSProperties} transform={`translate(${28 + i * 56} ${[13, 20, 13][i]}) rotate(${[7, 0, -7][i]})`}><rect x="-4" y="-2" width="8" height="8" rx="1.5" /><path className="glass" d="M-4 6h8c.4 4 6 7 6 14.500a10 10 0 0 1-20 0C-10 13-4.400 10-4 6Z" /><path className="shine" d="M-5 20a5.500 5.500 0 0 1 3-5" /></g>)}
        </svg>
        <p className="fly-hint">Light up the town</p>
        <p className="fly-step">Click the stars to drop presents</p>
      </div>
      <button type="button" className="fly-enter">
        <span className="fly-mail"><span className="fly-small">Enter</span> <span className="fly-big">portfolio</span></span>
        <span className="fly-stamp" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h15M13 5.500 19.500 12 13 18.500" /></svg></span>
      </button>
      <button type="button" className="fly-sound" aria-pressed="true">Sound on</button>
      <p className="fly-status sr-only" role="status" />
    </dialog>
  );
}
