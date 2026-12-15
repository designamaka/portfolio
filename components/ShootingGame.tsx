"use client";
import { useEffect, useRef } from "react";

const BEST = "amaka-range-best";
const MUTE = "amaka-range-mute";
const LIVES = 3;

type Runner = { x: number; y: number; dir: 1 | -1; speed: number; phase: number; hop: number; hopT: number; hopWait: number; scale: number };
type Shard = { x: number; y: number; vx: number; vy: number; a: number; len: number; life: number };
type Tracer = { x1: number; y1: number; x2: number; y2: number; life: number };

/**
 * A black and white shooting range across the footer. It waits quietly with just a mono "Start" link. Press it and
 * runners sprint across the screen: click or tap where they are, or use the arrow keys and space. Three escapes and
 * it is game over, then "Start" comes back.
 */
export function ShootingGame() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLParagraphElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuTitle = useRef<HTMLParagraphElement>(null);
  const menuScore = useRef<HTMLParagraphElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const soundButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = box.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, u = 1;
    let fg = "#fff", bg = "#0d0d0d";
    let mode: "idle" | "play" | "over" = "idle";
    let runners: Runner[] = [], shards: Shard[] = [], tracers: Tracer[] = [];
    let score = 0, lives = LIVES, combo = 0, best = 0, t = 0, spawnIn = 0.6, overAt = 0;
    let kick = 0, shake = 0, flash = 0, slow = 1, freeze = 0, spread = 0, hudClock = 0, scroll = 0;
        let marker = { x: 0, y: 0, life: 0, head: false };
    let skyline: { x: number; w: number; h: number; layer: number }[] = [];
    try { best = Number(localStorage.getItem(BEST)) || 0; } catch {}
    const pointer = { x: 0, y: 0, active: false };
    const keys = { left: false, right: false, up: false, down: false };
    let raf = 0, running = false, visible = false, last = 0, cooldown = 0;

    // ---------- sound: a real gunshot recording (CC0, no credit needed) for shots, small synthesised sounds for the rest ----------
    let audio: AudioContext | null = null;
    let noise: AudioBuffer | null = null;
    let out: AudioNode | null = null;
    let echo: AudioNode | null = null; // a send into a short room echo, so a shot rings out
    const shots: AudioBuffer[] = [];
    let soundOn = true;
    try { soundOn = localStorage.getItem(MUTE) !== "1"; } catch {}
    const ac = () => {
      if (!soundOn) return null;
      try {
        if (!audio) {
          audio = new AudioContext();
          // everything goes through a limiter so loud shots do not distort
          const limiter = audio.createDynamicsCompressor(); limiter.threshold.value = -10; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.15;
          const master = audio.createGain(); master.gain.value = 0.9;
          limiter.connect(master).connect(audio.destination); out = limiter;
          noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 1.6), audio.sampleRate);
          const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          // a short, dark room echo made from decaying noise
          const verb = audio.createConvolver(), len = Math.floor(audio.sampleRate * 1.3), ir = audio.createBuffer(2, len, audio.sampleRate);
          for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-4.2 * (i / len)); }
          verb.buffer = ir;
          const dark = audio.createBiquadFilter(); dark.type = "lowpass"; dark.frequency.value = 2600;
          dark.connect(verb).connect(limiter); echo = dark;
          // the gunshot recording loads when Start is pressed, before the first shot
          const ctx = audio;
          fetch("/sounds/shot.wav").then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => shots.push(buf)).catch(() => {});
        }
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    /** A burst of noise through a filter that sweeps from one frequency to another, fading out. */
    const burstOfNoise = (a: AudioContext, at: number, length: number, type: BiquadFilterType, from: number, to: number, volume: number) => {
      const src = a.createBufferSource(); src.buffer = noise;
      const filter = a.createBiquadFilter(); filter.type = type; filter.frequency.setValueAtTime(from, at); filter.frequency.exponentialRampToValueAtTime(to, at + length);
      const gain = a.createGain(); gain.gain.setValueAtTime(0.0001, at); gain.gain.linearRampToValueAtTime(volume, at + 0.002); gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
      src.connect(filter).connect(gain).connect(out!); src.start(at, Math.random() * 0.7); src.stop(at + length + 0.02);
    };
    const tone = (a: AudioContext, at: number, length: number, from: number, to: number, volume: number, type: OscillatorType = "sine") => {
      const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
      const gain = a.createGain(); gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
      o.connect(gain).connect(out!); o.start(at); o.stop(at + length + 0.02);
    };
    /** The real recording in three layers: the shot itself with its top end lifted, a slowed bass copy for the boom, and a
     *  short bright copy for a sharp crack. The shot and the boom also feed the room echo. */
    const soundShot = () => {
      const a = ac(); if (!a) return; const n = a.currentTime;
      if (shots.length) {
        const layer = (rate: number, gain: number, length: number, filter: [BiquadFilterType, number, number?] | null, send: number) => {
          const src = a.createBufferSource(); src.buffer = shots[0]; src.playbackRate.value = rate;
          let node: AudioNode = src;
          if (filter) { const f = a.createBiquadFilter(); f.type = filter[0]; f.frequency.value = filter[1]; if (filter[2]) f.gain.value = filter[2]; node = src.connect(f); }
          const g = a.createGain(); g.gain.setValueAtTime(gain, n); g.gain.setValueAtTime(gain, n + length * 0.5); g.gain.linearRampToValueAtTime(0, n + length);
          node.connect(g).connect(out!);
          if (send && echo) { const s = a.createGain(); s.gain.value = send; g.connect(s).connect(echo); }
          src.start(n, 0, length * rate); src.stop(n + length + 0.02);
        };
        const pitch = 0.97 + Math.random() * 0.06;
        layer(pitch, 0.8, 0.9, ["highshelf", 3000, 9], 0.5);    // the shot, with a clearly brighter top end
        layer(0.5 * pitch, 0.8, 0.9, ["lowpass", 420], 0.3);    // the boom
        layer(pitch, 1.0, 0.1, ["highpass", 3500], 0);          // the crack, louder and shorter
        layer(pitch * 1.5, 0.8, 0.05, ["highpass", 6000], 0);   // a tiny, very bright snap on the very front
        return;
      }
      // a quick built version covers the moment before the recording has loaded
      burstOfNoise(a, n, 0.05, "highpass", 1500, 3500, 1.0);
      burstOfNoise(a, n, 0.22, "lowpass", 5200, 380, 0.9);
      tone(a, n, 0.28, 150, 34, 0.85);
    };
    const soundHit = (headshot: boolean) => {
      const a = ac(); if (!a) return; const n = a.currentTime;
      burstOfNoise(a, n + 0.03, 0.16, "lowpass", 2600, 180, 0.4); tone(a, n + 0.03, 0.12, 260, 70, 0.4, "triangle");
      if (headshot) { tone(a, n + 0.07, 0.3, 1480, 1980, 0.16); tone(a, n + 0.07, 0.3, 740, 990, 0.1, "triangle"); }
    };
    const soundEscape = () => { const a = ac(); if (!a) return; const n = a.currentTime; tone(a, n, 0.3, 150, 70, 0.3, "sawtooth"); };
    const soundOver = () => { const a = ac(); if (!a) return; const n = a.currentTime; tone(a, n, 0.22, 392, 330, 0.2, "triangle"); tone(a, n + 0.2, 0.22, 330, 247, 0.2, "triangle"); tone(a, n + 0.4, 0.5, 247, 123, 0.22, "triangle"); };
    const setSound = (on: boolean) => {
      soundOn = on; try { localStorage.setItem(MUTE, on ? "0" : "1"); } catch {}
      if (soundButton.current) { soundButton.current.textContent = on ? "Sound on" : "Sound off"; soundButton.current.setAttribute("aria-pressed", String(on)); }
    };

    const readColours = () => {
      const s = getComputedStyle(document.documentElement);
      fg = s.getPropertyValue("--fg").trim() || "#fff";
      bg = s.getPropertyValue("--bg").trim() || "#0d0d0d";
    };
    const ground = () => H * 0.9;
    const lane = (y: number) => 0.85 + 1.0 * Math.min(1, Math.max(0, (y - H * 0.55) / (H * 0.3)));
    const gun = () => ({ x: W / 2, y: H + 10 });

    const size = () => {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      u = Math.min(1.5, Math.max(0.65, Math.min(W, H) / 440));
      // a skyline made once, in two layers
      skyline = []; let x = -20, seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      while (x < W + 40) { const layer = rnd() < 0.55 ? 0 : 1; const w = (34 + rnd() * 70) * u; skyline.push({ x, w, h: (0.26 + rnd() * 0.36) * H * (layer ? 0.85 : 1), layer }); x += w * 0.8; }
      if (!pointer.x) { pointer.x = W / 2; pointer.y = H * 0.55; }
      return true;
    };

    const showHud = () => {
      if (!hud.current) return;
      const pips = "●".repeat(Math.max(0, lives)) + "○".repeat(Math.max(0, LIVES - lives));
      hud.current.textContent = mode === "play" ? `${score}   ${pips}${combo > 1 ? `   x${combo}` : ""}` : "";
    };
    /** The quiet screens: only the mono "Start" link, plus the result after a game. */
    let enableTimer = 0;
    const showMenu = (after: boolean) => {
      if (menuTitle.current) menuTitle.current.textContent = after ? "Game over" : "";
      if (menuScore.current) menuScore.current.textContent = after ? `${score} ${score === 1 ? "runner" : "runners"} down${best ? `   Best ${best}` : ""}` : "";
      menu.current?.removeAttribute("hidden");
      if (soundButton.current) soundButton.current.hidden = !after;
      // right after a game the link ignores clicks for a moment so a fast shooter does not restart by accident
      const b = startButton.current;
      if (b && after) { b.style.pointerEvents = "none"; window.clearTimeout(enableTimer); enableTimer = window.setTimeout(() => { b.style.pointerEvents = ""; }, 700); }
    };

    // lag pushes a runner further off screen so a pack arrives one after another instead of in a clump
    const spawn = (dirIn?: 1 | -1, lag = 0) => {
      const dir: 1 | -1 = dirIn ?? (Math.random() < 0.5 ? 1 : -1);
      const y = H * (0.56 + Math.random() * 0.3);
      const s = lane(y) * u;
      runners.push({ x: dir === 1 ? -40 * s - lag * s : W + 40 * s + lag * s, y, dir, speed: (180 + Math.random() * 100 + Math.min(t, 50) * 2.6) * s, phase: Math.random() * 6, hop: 0, hopT: 0, hopWait: 0.5 + Math.random() * 1.2, scale: s });
    };

    const body = (r: Runner) => ({ x: r.x, y: r.y - r.hop - 26 * r.scale });
    const head = (r: Runner) => ({ x: r.x + r.dir * 1.5 * r.scale, y: r.y - r.hop - 52 * r.scale });

    const burst = (r: Runner, headshot: boolean) => {
      const b = body(r);
      const n = headshot ? 34 : 24;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (60 + Math.random() * 320) * u;
        shards.push({ x: b.x, y: b.y + (Math.random() - 0.5) * 30 * r.scale, vx: Math.cos(a) * sp + r.dir * 80, vy: Math.sin(a) * sp - 120, a, len: (4 + Math.random() * 12) * r.scale, life: 0.7 + Math.random() * 0.6 });
      }
    };

    const fire = (x: number, y: number) => {
      if (cooldown > 0) return;
      cooldown = 0.16; spread = 1;
      const g = gun();
      tracers.push({ x1: g.x, y1: g.y, x2: x, y2: y, life: 0.12 });
      soundShot();
      if (!reduced) { kick = 1; shake = Math.max(shake, 0.25); }
      // the front-most runner under the shot takes it
      let hitIdx = -1, headshot = false;
      for (let i = runners.length - 1; i >= 0; i--) {
        const r = runners[i], h = head(r), b = body(r);
        const slack = 8 * u;
        if (Math.hypot(x - h.x, y - h.y) < 9 * r.scale + slack) { hitIdx = i; headshot = true; break; }
        if (Math.abs(x - b.x) < 12 * r.scale + slack && Math.abs(y - b.y) < 28 * r.scale + slack) { hitIdx = i; break; }
      }
      if (hitIdx < 0) { combo = 0; showHud(); return; }
      const r = runners[hitIdx]; runners.splice(hitIdx, 1);
      combo += 1;
      if (mode === "play") score += (headshot ? 2 : 1) * Math.max(1, combo);
      burst(r, headshot); soundHit(headshot);
      marker = { x, y, life: 0.35, head: headshot };
      if (!reduced) { freeze = 0.045; slow = 0.3; shake = Math.max(shake, headshot ? 0.7 : 0.45); }
      showHud();
    };

    const reset = () => { runners = []; shards = []; tracers = []; score = 0; lives = LIVES; combo = 0; t = 0; spawnIn = 0.2; };
    const start = () => {
      reset(); mode = "play"; el.style.touchAction = "none"; el.style.cursor = "none";
      menu.current?.setAttribute("hidden", ""); if (soundButton.current) soundButton.current.hidden = false;
      if (status.current) status.current.textContent = "";
      ac(); // wakes the audio and loads the gunshot recording
      showHud(); startLoop();
      el.focus({ preventScroll: true });
    };
    const over = () => {
      mode = "over"; overAt = performance.now();
      el.style.touchAction = "pan-y"; el.style.cursor = "";
      if (score > best) { best = score; try { localStorage.setItem(BEST, String(score)); } catch {} }
      showHud(); showMenu(true); soundOver();
      if (status.current) status.current.textContent = `Game over. ${score} ${score === 1 ? "runner" : "runners"} down. Press Start to play again`;
      startButton.current?.focus({ preventScroll: true });
    };
    const tryStart = () => { if (mode === "idle" || (mode === "over" && performance.now() - overAt > 700)) start(); };

    const update = (rawDt: number) => {
      if (freeze > 0) { freeze -= rawDt; return; }
      slow += (1 - slow) * Math.min(1, rawDt * 4);
      const dt = rawDt * slow;
      t += dt; if (mode !== "play") t = 0; cooldown -= rawDt; scroll += dt * 40;
      kick = Math.max(0, kick - rawDt * 8); shake = Math.max(0, shake - rawDt * 3); flash = Math.max(0, flash - rawDt * 3); spread = Math.max(0, spread - rawDt * 5);
      marker.life -= rawDt;

      spawnIn -= dt;
      if (spawnIn <= 0) {
        // they keep coming, and the longer you last the bigger the packs: a few runners from the same side, one behind another
        const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
        const extra = Math.random() < Math.min(0.6, 0.25 + t * 0.01) ? 1 + Math.floor(Math.random() * Math.min(3, 1 + t / 15)) : 0;
        spawn(dir);
        for (let k = 1; k <= extra; k++) spawn(Math.random() < 0.7 ? dir : (dir === 1 ? -1 : 1), k * (55 + Math.random() * 50));
        spawnIn = Math.max(0.55, 1.0 - t * 0.012) * (0.75 + Math.random() * 0.5);
      }

      for (let i = runners.length - 1; i >= 0; i--) {
        const r = runners[i];
        r.x += r.dir * r.speed * dt; r.phase += dt * r.speed * 0.045 / r.scale;
        // some runners hop to dodge
        r.hopWait -= dt;
        if (r.hopWait <= 0 && r.hopT === 0 && t > 5) { r.hopT = 0.0001; r.hopWait = 1 + Math.random() * 1.8; }
        if (r.hopT > 0) { r.hopT += dt * 9; if (r.hopT > Math.PI) r.hopT = 0; }
        r.hop = r.hopT > 0 ? Math.sin(r.hopT) * 34 * r.scale : 0;
        if ((r.dir === 1 && r.x > W + 50 * r.scale) || (r.dir === -1 && r.x < -50 * r.scale)) {
          runners.splice(i, 1);
          if (mode === "play") { lives -= 1; combo = 0; if (!reduced) flash = 0.35; showHud(); if (lives <= 0) over(); else soundEscape(); }
        }
      }

      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i]; s.life -= dt; if (s.life <= 0) { shards.splice(i, 1); continue; }
        s.vy += 520 * u * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt * 6;
        if (s.y > ground() + 8) { s.y = ground() + 8; s.vy *= -0.3; s.vx *= 0.7; }
      }
      for (let i = tracers.length - 1; i >= 0; i--) { tracers[i].life -= rawDt; if (tracers[i].life <= 0) tracers.splice(i, 1); }

      // aiming: the player in play, a bot otherwise
      if (mode === "play") {
        const k = 520 * rawDt;
        if (keys.left) pointer.x -= k; if (keys.right) pointer.x += k; if (keys.up) pointer.y -= k; if (keys.down) pointer.y += k;
        pointer.x = Math.max(0, Math.min(W, pointer.x)); pointer.y = Math.max(0, Math.min(H, pointer.y));
      }
      hudClock += rawDt;
    };

    // ---------- drawing ----------
    const figure = (r: Runner, dim: number) => {
      const s = r.scale, x = r.x, y = r.y - r.hop;
      ctx.globalAlpha = dim;
      ctx.strokeStyle = fg; ctx.fillStyle = fg; ctx.lineCap = "round"; ctx.lineWidth = 5 * s;
      const swing = Math.sin(r.phase) * 0.9, d = r.dir;
      const hipY = y - 22 * s, shY = y - 44 * s;
      // legs
      ctx.beginPath();
      ctx.moveTo(x, hipY); ctx.lineTo(x + Math.sin(swing) * 16 * s * d, y - Math.max(0, Math.cos(swing)) * 4 * s);
      ctx.moveTo(x, hipY); ctx.lineTo(x - Math.sin(swing) * 16 * s * d, y - Math.max(0, Math.cos(-swing)) * 4 * s);
      ctx.stroke();
      // body leaning into the run
      ctx.lineWidth = 8 * s;
      ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + d * 4 * s, shY); ctx.stroke();
      // arms
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(x + d * 3 * s, shY + 2 * s); ctx.lineTo(x + d * 3 * s - Math.sin(swing) * 14 * s * d, shY + 14 * s);
      ctx.moveTo(x + d * 3 * s, shY + 2 * s); ctx.lineTo(x + d * 3 * s + Math.sin(swing) * 14 * s * d, shY + 14 * s);
      ctx.stroke();
      // head
      const h = head(r);
      ctx.beginPath(); ctx.arc(h.x, h.y, 8 * s, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    };

    function draw() {
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (shake > 0 && !reduced) ctx.translate((Math.random() - 0.5) * 12 * shake * u, (Math.random() - 0.5) * 12 * shake * u);
      const gy = ground();

      // skyline, two layers
      ctx.fillStyle = fg;
      for (const b of skyline) {
        ctx.globalAlpha = b.layer ? 0.08 : 0.15;
        const x = b.x - (scroll * (b.layer ? 0.1 : 0.25)) % (W + 120) ;
        ctx.fillRect(x, gy - b.h, b.w, b.h);
        if (x < 0) ctx.fillRect(x + W + 120, gy - b.h, b.w, b.h);
      }
      ctx.globalAlpha = 1;

      // ground and a little perspective
      ctx.strokeStyle = fg; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      ctx.globalAlpha = 0.08; ctx.fillStyle = fg; ctx.fillRect(0, gy, W, H - gy);
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 9; i++) { const y = gy + Math.pow(i / 9, 1.7) * (H - gy); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.globalAlpha = 1;

      // runners, farthest first, far ones a little dimmer
      for (const r of [...runners].sort((a, b) => a.y - b.y)) {
        // a soft shadow on the ground
        ctx.globalAlpha = 0.18; ctx.fillStyle = fg;
        ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, 16 * r.scale, 4 * r.scale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        figure(r, 0.55 + 0.45 * Math.min(1, r.scale / 1.2));
      }

      // shards of runners that were hit
      ctx.strokeStyle = fg; ctx.lineCap = "round"; ctx.lineWidth = 2.2 * u;
      for (const s of shards) {
        ctx.globalAlpha = Math.min(1, s.life * 2);
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // tracers from the gun and a muzzle flash
      for (const tr of tracers) {
        ctx.globalAlpha = tr.life / 0.12; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x2, tr.y2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (kick > 0.4) { ctx.globalAlpha = kick; ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(W / 2 - 18 * u, H); ctx.lineTo(W / 2, H - 46 * u * kick); ctx.lineTo(W / 2 + 18 * u, H); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }

      // hit marker
      if (marker.life > 0) {
        ctx.globalAlpha = Math.min(1, marker.life * 4); ctx.lineWidth = 2.5 * u;
        const m = marker, g = (marker.head ? 16 : 11) * u, g2 = g + 9 * u;
        ctx.beginPath();
        ctx.moveTo(m.x - g, m.y - g); ctx.lineTo(m.x - g2, m.y - g2); ctx.moveTo(m.x + g, m.y - g); ctx.lineTo(m.x + g2, m.y - g2);
        ctx.moveTo(m.x - g, m.y + g); ctx.lineTo(m.x - g2, m.y + g2); ctx.moveTo(m.x + g, m.y + g); ctx.lineTo(m.x + g2, m.y + g2);
        ctx.stroke(); ctx.globalAlpha = 1;
      }

      // the crosshair: yours, or the bot's while nobody is playing
      const cx = pointer.x, cy = pointer.y;
      if (mode === "play") {
        const gap = (7 + spread * 10) * u, arm = 12 * u;
        ctx.globalAlpha = 1; ctx.strokeStyle = fg; ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(cx - gap - arm, cy); ctx.lineTo(cx - gap, cy); ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + gap + arm, cy);
        ctx.moveTo(cx, cy - gap - arm); ctx.lineTo(cx, cy - gap); ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + gap + arm);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, 1.6 * u, 0, Math.PI * 2); ctx.fillStyle = fg; ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // the flash for an escape
      if (flash > 0) { ctx.globalAlpha = flash * 0.5; ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }

    const frame = (time: number) => {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (time - (last || time)) / 1000);
      last = time;
      update(dt);
      if (mode !== "play") { // game over: everything stops, only the buildings and the ground stay
        running = false; runners = []; shards = []; tracers = []; marker.life = 0; flash = 0; shake = 0; kick = 0;
        draw(); return;
      }
      draw();
      raf = requestAnimationFrame(frame);
    };
    function startLoop() { if (running || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stopLoop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    const ensure = () => { if (visible && mode === "play") startLoop(); };

    const place = (e: PointerEvent) => { const r = el.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true; };
    const onMove = (e: PointerEvent) => place(e);
    const onDown = (e: PointerEvent) => {
      if (mode !== "play") return; // the Start link handles its own click
      place(e); fire(pointer.x, pointer.y);
      try { el.setPointerCapture(e.pointerId); } catch {}
    };
    const onLeave = (e: PointerEvent) => { if (e.pointerType === "mouse") pointer.active = false; };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && e.target instanceof HTMLButtonElement) return; // buttons keep their own behaviour
      if (e.key === "ArrowLeft") keys.left = true; else if (e.key === "ArrowRight") keys.right = true;
      else if (e.key === "ArrowUp") keys.up = true; else if (e.key === "ArrowDown") keys.down = true;
      else if (e.key === "m" || e.key === "M") setSound(!soundOn);
      else if (e.key === " " || e.key === "Enter") { if (mode === "play") { if (!e.repeat) fire(pointer.x, pointer.y); } else if (!e.repeat) tryStart(); }
      else return;
      e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") keys.left = false; if (e.key === "ArrowRight") keys.right = false;
      if (e.key === "ArrowUp") keys.up = false; if (e.key === "ArrowDown") keys.down = false;
    };
    const onMute = (e: Event) => { e.stopPropagation(); setSound(!soundOn); };
    const onBlur = () => { keys.left = keys.right = keys.up = keys.down = false; };

    const boot = () => {
      setSound(soundOn);
      readColours();
      if (!size()) return;
      reset(); showHud(); showMenu(false);
      el.style.touchAction = "pan-y";
      draw(); // the buildings are there from the start, standing still
    };
    boot();

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) ensure(); else stopLoop(); }, { threshold: 0.05 });
    io.observe(el);
    const ro = new ResizeObserver(() => { if (size()) draw(); });
    ro.observe(el);
    const mo = new MutationObserver(() => { readColours(); draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onVisibility = () => (document.hidden ? stopLoop() : ensure());
    document.addEventListener("visibilitychange", onVisibility);
    el.addEventListener("pointermove", onMove); el.addEventListener("pointerdown", onDown); el.addEventListener("pointerleave", onLeave);
    const onStart = () => { if (mode !== "play") start(); };
    const startEl = startButton.current; // kept here: React clears the ref before cleanup runs, which used to leave a ghost game listening
    startEl?.addEventListener("click", onStart);
    const stop = (e: Event) => e.stopPropagation();
    const sb = soundButton.current; sb?.addEventListener("click", onMute); sb?.addEventListener("pointerdown", stop);
    el.addEventListener("keydown", onKeyDown); el.addEventListener("keyup", onKeyUp); el.addEventListener("blur", onBlur);

    return () => {
      stopLoop(); window.clearTimeout(enableTimer); startEl?.removeEventListener("click", onStart); sb?.removeEventListener("click", onMute); sb?.removeEventListener("pointerdown", stop); io.disconnect(); ro.disconnect(); mo.disconnect(); void audio?.close();
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("keydown", onKeyDown); el.removeEventListener("keyup", onKeyUp); el.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <div ref={box} tabIndex={0} role="group"
      aria-label="A small shooting game. Press Start, then shoot the runners before they get away. Move the crosshair with the arrow keys, shoot with space and press M to turn the sound on or off"
      className="relative h-[clamp(220px,27vw,320px)] w-full overflow-hidden select-none">
      <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden="true" />
      <p ref={hud} className="label pointer-events-none absolute top-0 left-0 !text-white mix-blend-difference" aria-hidden="true" />
      <p className="label pointer-events-none absolute bottom-0 left-0 max-w-[85%] !text-white mix-blend-difference" aria-hidden="true">Click or tap to shoot the runners before they escape</p>
      <div ref={menu} className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center font-mono text-sm">
        <p ref={menuTitle} className="text-fg" />
        <p ref={menuScore} className="mb-2 whitespace-pre text-muted" />
        <button ref={startButton} type="button" className="pointer-events-auto cursor-pointer font-mono text-base text-fg underline underline-offset-4 hover:no-underline">Start</button>
      </div>
      <button ref={soundButton} type="button" hidden aria-pressed="true" className="label absolute top-0 right-0 cursor-pointer !text-white mix-blend-difference hover:underline">Sound on</button>
      <p ref={status} role="status" className="sr-only" />
    </div>
  );
}
