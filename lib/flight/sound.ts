// All the sound is made on the spot, nothing to download.
// In the air: Jingle Bells (1857), one more player joining with every house you light.
// Above the town: We Wish You a Merry Christmas (traditional), with everyone.
// With `carol` there is only the one song: a few quiet notes lead into it, it begins when the tree is lit, and it goes
// round without a gap from the snow, through the flight, to the end. Players come and go; the tune never stops.
import { clamp, rand } from "./util";

const MUTE = "amaka-xmas-mute", hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
type Tune = [number, number][];
const A: Tune = [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4], [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5]];
const JINGLE: Tune = [...A, [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2], ...A, [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]];
const TRIAD = { C: [48, 55, 60, 64], F: [53, 57, 60, 65], D: [50, 57, 60, 66], G: [43, 55, 59, 65] }, BARS = ["C", "C", "C", "C", "F", "C", "D", "G", "C", "C", "C", "C", "F", "C", "G", "C"] as (keyof typeof TRIAD)[];
const WISH: Tune = [[67, 1], [72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [69, 1], [69, 1], [74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 1], [67, 1], [67, 1], [76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [72, 1], [69, 1], [67, 0.5], [67, 0.5], [69, 1], [74, 1], [71, 1], [72, 2]];
const WISH_CHORDS: [number[], number][] = [[[55, 60, 64], 3], [[57, 60, 65], 3], [[54, 57, 62], 3], [[55, 59, 62], 3], [[56, 59, 64], 3], [[57, 60, 64], 3], [[57, 60, 65], 1], [[55, 59, 65], 2], [[55, 60, 64], 2]];

export type Band = ReturnType<typeof makeSound>;
export const makeSound = (carol = false) => {
  let ctx: AudioContext | null = null, out: GainNode, wet: GainNode, band: GainNode, buf: AudioBuffer, air: GainNode, airTone: BiquadFilterNode, muted = false, timer = 0, beat = 0, nextAt = 0, level = 0, begun = false, playing = true;
  try { muted = localStorage.getItem(MUTE) === "1"; } catch {}
  const wake = () => {
    if (muted) return null;
    if (!ctx) {
      const W = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!W) return null;
      const c = ctx = new W(), comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2; out = c.createGain(); out.gain.value = 0.82; out.connect(comp); comp.connect(c.destination);
      const n = c.sampleRate * 2; buf = c.createBuffer(1, n, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const len = Math.floor(c.sampleRate * 2.9), ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += (Math.random() * 2 - 1 - low) * (0.75 * Math.pow(1 - k, 2) + 0.05); a[i] = low * Math.pow(1 - k, 2.7) * Math.min(1, i / 500); } }
      const hall = c.createConvolver(); hall.buffer = ir; wet = c.createGain(); wet.gain.value = 0.85; wet.connect(hall); hall.connect(out); band = c.createGain(); band.connect(out); const send = c.createGain(); send.gain.value = 0.34; band.connect(send); send.connect(wet);
      const s = c.createBufferSource(); airTone = c.createBiquadFilter(); air = c.createGain(); s.buffer = buf; s.loop = true; airTone.type = "bandpass"; airTone.frequency.value = 420; airTone.Q.value = 0.5; air.gain.value = 0; s.connect(airTone); airTone.connect(air); air.connect(out); s.start();
      nextAt = c.currentTime + 0.12; timer = window.setInterval(plan, 60);
    }
    if (ctx.state === "suspended") void ctx.resume(); return ctx;
  };
  const awake = () => (ctx && ctx.state === "running" ? wake() : null); // sound may not start before the first click

  const hiss = (dur: number, type: BiquadFilterType, f0: number, f1: number, gain: number, at = 0, echo = 0, attack = 0.012, dest?: AudioNode) => {
    const c = wake(); if (!c) return; const t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rand(0.8, 1.2); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.95)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest ?? out); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(wet); } s.start(t, Math.random()); s.stop(t + dur + 0.03);
  };
  const tone = (f: number, dur: number, gain: number, at = 0, type: OscillatorType = "sine", end = 1, pan = 0, attack = 0.004, dest?: AudioNode) => {
    const c = wake(); if (!c) return; const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); if (end !== 1) o.frequency.exponentialRampToValueAtTime(f * end, t + dur * 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(dest ?? band); o.start(t); o.stop(t + dur + 0.03);
  };
  // ---------- the players
  const ring = (n: number, t: number, v: number, pan = 0, dur = 1.5) => { const f = hz(n); tone(f, dur, v, t, "sine", 1, pan); tone(f * 2.01, dur * 0.55, v * 0.3, t, "sine", 1, pan); tone(f * 3.98, dur * 0.27, v * 0.16, t, "sine", 1, pan); };
  const pluck = (n: number, t: number, v: number, pan = 0) => { tone(hz(n), 0.34, v, t, "triangle", 1, pan); tone(hz(n) * 2, 0.14, v * 0.3, t, "sine", 1, pan); };
  const sleigh = (t: number, v: number) => { for (let i = 0; i < 3; i++) tone(rand(5200, 8800), 0.09 + i * 0.03, 0.0075 * v, t + i * 0.012, "triangle", 1, rand(-0.5, 0.5)); hiss(0.1, "highpass", 6800, 8200, 0.028 * v, t, 0.2, 0.004, band); };
  const drum = (t: number, v: number, f = 66) => { tone(f, 0.55, v, t, "sine", 0.72, 0, 0.004); hiss(0.09, "lowpass", 900, 200, v * 0.35, t, 0.3, 0.003, band); };
  /** strings and voices: detuned saws through soft filters */
  const sing = (notes: number[], t: number, dur: number, v: number, ah = true, rise = 0.16) => {
    const c = wake(); if (!c) return; const g = c.createGain(), mix = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.setValueAtTime(v, t + Math.max(rise, dur * 0.8)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.25); g.connect(band);
    for (const [fr, q, a] of ah ? [[620, 5, 1], [1080, 7, 0.55], [2600, 8, 0.16]] : [[900, 0.5, 0.5], [2100, 0.8, 0.22]]) { const f = c.createBiquadFilter(), k = c.createGain(); f.type = "bandpass"; f.frequency.value = fr; f.Q.value = q; k.gain.value = a * 2.1; mix.connect(f); f.connect(k); k.connect(g); }
    notes.forEach((n, i) => { for (const cents of [-7, 6]) { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = cents + rand(-2, 2); p.pan.value = clamp((i / notes.length - 0.35) * 1.1, -1, 1); o.connect(p); p.connect(mix); o.start(t); o.stop(t + dur + 0.35); } });
  };

  // ---------- Jingle Bells, planned a moment ahead, half a beat at a time
  const Q = 0.3, starts = new Map<number, [number, number]>(); { let b = 0; for (const [n, d] of JINGLE) { starts.set(b, [n, d]); b += d; } }
  // ---------- or the one long carol, in three: the tune picks up on the beat before the bar
  const q3 = 0.37, tune = new Map<number, [number, number]>(), under = new Map<number, [number[], number, number]>(); { let b = 0; for (const [n, d] of WISH) { tune.set(b, [n, d]); b += d; } b = 1; WISH_CHORDS.forEach(([n, d], i) => { under.set(b, [n, d, n[i === 7 ? 0 : 1] - 24]); b += d; }); }
  let singing = false, cue = false, hello = false, rounds = -1, chord = [55, 60, 64];
  const step = (t: number) => {
    const k = (beat + 2) % 3, half = beat % 1;
    if (cue && !half && k === 2) { cue = false; singing = true; beat = 0; }
    if (!singing) {
// before the song: sleigh bells and slow chimes, high enough for a phone or laptop to play, and never a tune of its own
      const home = beat >= 1 && beat < 4; if (!hello) { hello = true; [67, 72, 76, 79, 84, 88, 91].forEach((n, i) => ring(n, t + i * 0.09, 0.1, i * 0.22 - 0.66, 2.4)); for (let i = 0; i < 14; i++) sleigh(t + i * 0.09, 1.7 - i * 0.07); }
      sleigh(t, half ? 0.6 : k ? 1 : 1.5); if (!half) ring((home ? [72, 76, 79] : [71, 74, 79])[k], t, k ? 0.05 : 0.075, k * 0.4 - 0.4, 2);
      if (k === 0 && !half) { pluck(home ? 48 : 43, t, 0.16); sing(home ? [60, 64, 67] : [59, 62, 67], t, q3 * 2.9, 0.034 + level * 0.008, false); }
      if (level >= 1 && !half && k) for (const n of home ? [64, 67] : [62, 65]) pluck(n, t, 0.05, rand(-0.5, 0.5)); beat = (beat + 0.5) % 6; return;
    }
    if (beat === 0 && rounds >= 0 && ++rounds > 3) { rounds = -1; level = 3; } // the grand ending settles down after a few times round
    const v = Math.min(1, 0.62 + level * 0.055), i = beat * 2, m = tune.get(beat), u = under.get(beat); sleigh(t, (i % 6 === 2 ? 1 : i % 2 ? 0.35 : 0.6) * v);
    if (m) { const [n, b] = m; ring(n + 12, t, 0.118 * v, 0.15); if (level >= 5) ring(n + 24, t, 0.028, -0.35, 0.9); if (level >= 6) sing([n, n - 12], t, b * q3 * 0.9, 0.045, false, 0.05); if (b >= 1) tone(hz(n - 12), 0.9, 0.045 * v, t, "triangle", 1, -0.15); }
    if (u) { chord = u[0]; sing(u[0], t, u[1] * q3, level >= 6 ? 0.06 : level >= 4 ? 0.042 : 0.028); tone(hz(u[2]), u[1] * q3 * 1.2, 0.14 * v, t, "sine", 1, 0, 0.02); if (level >= 4) drum(t, level >= 6 ? 0.24 : 0.15, hz(u[2])); }
    if (!half && k && !u) for (const n of chord) pluck(n + 12, t, 0.03, rand(-0.5, 0.5));
    beat = (beat + 0.5) % 24;
  };
  const plan = () => {
    const c = ctx; if (!c || muted || c.state !== "running" || !playing || document.hidden) return; if (nextAt < c.currentTime - 0.3) nextAt = c.currentTime + 0.05;
    if (carol) { while (nextAt < c.currentTime + 0.22) { step(nextAt); nextAt += q3 / 2; } return; }
    while (nextAt < c.currentTime + 0.22) {
      const t = nextAt, on = beat % 1 === 0, k = beat % 4, bar = Math.floor(beat / 4) % 16, ch = TRIAD[BARS[bar]]; sleigh(t, on ? (k % 2 ? 0.7 : 1) : 0.4);
      if (!begun) { if (k === 0) pluck(36, t, 0.09); if (k === 2) pluck(43, t, 0.06); beat = (beat + 0.5) % 4; nextAt += Q / 2; continue; }
      const m = starts.get(beat); if (m) { ring(m[0] + 12, t, 0.105, 0.1, 1.2); if (level >= 4) ring(m[0] + 24, t, 0.03, -0.4, 0.8); if (level >= 6) sing([m[0]], t, m[1] * Q * 0.9, 0.05, false, 0.05); }
      if (k === 0) pluck(ch[0] - 12, t, 0.2); if (k === 2) pluck(ch[1] - 12, t, 0.15);
      if (level >= 2 && (k === 1 || k === 3)) for (const [i, n] of ch.slice(1).entries()) pluck(n + 12, t, 0.045, i * 0.4 - 0.4);
      if (level >= 3 && k === 0) sing(ch.slice(1), t, Q * 3.8, 0.028, false);
      if (level >= 5) pluck(ch[1 + ((beat * 2) % 3)] + 24, t, 0.028, beat % 1 ? 0.6 : -0.6);
      if (level >= 7 && k === 0) sing(ch.slice(1).map((n) => n + (n < 58 ? 12 : 0)), t, Q * 3.9, 0.04);
      if (level >= 8) { if (k === 0) drum(t, 0.2); if (k === 1 || k === 3) hiss(0.12, "highpass", 2400, 4200, 0.05, t, 0.3, 0.004, band); }
      beat = (beat + 0.5) % 64; nextAt += Q / 2;
    }
  };

  return {
    wake,
    /** the rush of air, 0 to 1 */
    air(k: number) { if (!ctx || muted) return; const t = ctx.currentTime; air.gain.setTargetAtTime(0.018 + k * 0.1, t, 0.2); airTone.frequency.setTargetAtTime(300 + k * 700, t, 0.25); },
    toss: () => { hiss(0.32, "bandpass", 500, 2100, 0.16, 0, 0.1, 0.09); tone(880, 0.22, 0.035, 0, "triangle", 0.5, 0.2, 0.01, out); },
    /** a present lands and the house wakes up; the band gains a player */
    hit(n: number) {
      if (carol) level = 3 + n; const c = wake(); if (!c) return; const t = c.currentTime; if (!carol) { if (!begun) { begun = true; beat = 0; nextAt = t + 0.1; } level = n; }
      hiss(0.3, "lowpass", 1300, 160, 0.42, t, 0.3); tone(92, 0.4, 0.42, t, "sine", 0.5, 0, 0.004, out); hiss(1.1, "highpass", 3000, 8000, 0.05, t + 0.04, 0.6, 0.25);
      const s = carol && singing ? [...chord.map((x) => x + 12), ...chord.map((x) => x + 24), chord[0] + 36] : [72, 76, 79, 84, 88, 91, 96]; // always in tune with what is being sung
      for (let i = 0; i < 7; i++) ring(s[i] + (n > 5 && i > 3 ? 12 : 0), t + 0.05 + i * 0.045, 0.06 - i * 0.005, rand(-0.7, 0.7), 1.1);
    },
    miss: () => { hiss(0.2, "lowpass", 1500, 180, 0.32, 0, 0.2); tone(110, 0.18, 0.18, 0, "sine", 0.55, 0, 0.004, out); },
    /** up through the cloud: everything swells, then holds its breath */
    climb() { const c = wake(); if (!c) return; const t = c.currentTime; if (carol) { hiss(3.6, "bandpass", 300, 4200, 0.2, t, 0.5, 3.1); for (let i = 0; i < 16; i++) sleigh(t + i * 0.19 - i * i * 0.0035, 0.5 + i * 0.07); return; } playing = false; sing([43, 55, 59, 62, 65, 67], t + 0.15, 3.1, 0.075, true, 2.6); hiss(3.6, "bandpass", 300, 4200, 0.2, t, 0.5, 3.1); for (let i = 0; i < 16; i++) { sleigh(t + i * 0.19 - i * i * 0.0035, 0.5 + i * 0.07); ring([67, 71, 74, 77, 79, 83, 86, 89][i % 8] + (i > 7 ? 12 : 0), t + 0.4 + i * 0.17, 0.02 + i * 0.0022, i % 2 ? 0.5 : -0.5, 0.7); } },
    /** the letters come on: the whole band */
    song(times = 2) {
      if (carol) { level = 7; rounds = 0; cue ||= !singing; return; } // already singing: now everyone joins in
      const c = wake(); if (!c) return; const q = 0.37, start = c.currentTime + 0.05;
      for (let pass = 0; pass < times; pass++) {
        const t0 = start + pass * 24 * q; let t = t0;
        for (const [n, b] of WISH) { ring(n + 12, t, 0.115, 0.15); ring(n + 24, t, 0.026, -0.35, 0.9); if (pass) sing([n, n - 12], t, b * q * 0.9, 0.05, false, 0.05); if (b >= 1) tone(hz(n - 12), 0.9, 0.045, t, "triangle", 1, -0.15); t += b * q; }
        for (let i = 0; i < 48; i++) sleigh(t0 + (i * q) / 2, i % 6 === 2 ? 1 : i % 2 ? 0.35 : 0.6);
        let at = t0 + q; WISH_CHORDS.forEach(([notes, b], i) => { sing(notes, at, b * q, pass ? 0.06 : 0.04); drum(at, pass ? 0.24 : 0.17, hz(notes[i === 7 ? 0 : 1] - 24)); tone(hz(notes[i === 7 ? 0 : 1] - 24), b * q * 1.2, 0.14, at, "sine", 1, 0, 0.02); if (b === 3) for (const k of [1, 2]) for (const n of notes) pluck(n + 12, at + k * q, 0.03, rand(-0.5, 0.5)); at += b * q; });
      }
      const end = start + 24 * times * q; sing([48, 55, 60, 64, 67, 72], end, 2.6, 0.075); drum(end, 0.3, 65); for (const [i, n] of [72, 76, 79, 84, 88, 91].entries()) ring(n + 12, end + i * 0.07, 0.07, i * 0.2 - 0.5, 2.4);
    },
    pass: () => { const c = wake(); if (!c) return; hiss(2.2, "bandpass", 700, 2600, 0.07, 0, 0.5, 1); for (let i = 0; i < 14; i++) sleigh(c.currentTime + i * 0.15, 0.7 + 1.2 * Math.sin((i / 14) * Math.PI)); },
    boom: () => { const c = wake(); if (!c) return; hiss(0.8, "lowpass", 380, 55, 0.2, 0, 0.8); hiss(1, "highpass", 5200, 7800, 0.018, c.currentTime + 0.2, 0.6, 0.15); },
    /** down the chimney */
    leave() { const c = awake(); if (!c) return; playing = false; const t = c.currentTime; band.gain.setTargetAtTime(0.0001, t + 0.5, 0.5); hiss(2.3, "bandpass", 360, 2300, 0.26, t, 0.2, 1.7); tone(420, 1.5, 0.05, t + 0.7, "sine", 0.3, 0, 0.3, out); hiss(0.6, "lowpass", 900, 90, 0.4, t + 2.05, 0.5); },
    /** the tree so far: a player joins the lead-in for each bulb */
    bulb(n: number) { if (!singing) level = n; },
    /** the tree is lit: the tune comes in on the next bar, and from here on it does not stop */
    sing() { cue = true; level = 6; },
    /** taking off with Santa */
    rush(dur: number) { level = 4; const c = awake(); if (!c) return; const t = c.currentTime; hiss(dur + 1, "bandpass", 320, 2300, 0.2, t, 0.25, dur); for (let i = 0; i < 14; i++) sleigh(t + i * 0.2, 0.6 + i * 0.05); },
    /** the music stays outside when the door closes */
    out() { const c = ctx; if (!c) return; band.gain.setTargetAtTime(0.0001, c.currentTime + 0.4, 0.6); window.setTimeout(() => { playing = false; }, 2400); },
    get muted() { return muted; },
    /** false while the browser is still holding the sound back */
    get live() { return !!ctx && ctx.state === "running"; },
    toggle() { muted = !muted; try { localStorage.setItem(MUTE, muted ? "1" : "0"); } catch {} if (muted) void ctx?.suspend(); else { const c = wake(); if (c) ring(88, c.currentTime, 0.08); } return muted; },
    dispose() { window.clearInterval(timer); void ctx?.close(); ctx = null; },
  };
};
