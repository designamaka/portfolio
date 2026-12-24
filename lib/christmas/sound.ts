// All the sound is made on the spot, nothing to download: snow, wind, bells and a small choir.
// The song is We Wish You a Merry Christmas (traditional). It starts when the fifth bulb lights.
import { clamp, rand } from "./world";

const MUTE = "amaka-xmas-mute";
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export const makeSound = () => {
  let ctx: AudioContext | null = null, out: GainNode, wet: GainNode, band: GainNode, buf: AudioBuffer, rollGain: GainNode, rollTone: BiquadFilterNode, muted = false;
  let grain = 0;
  try { muted = localStorage.getItem(MUTE) === "1"; } catch {}

  const wake = () => {
    if (muted) return null;
    if (!ctx) {
      const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return null;
      const c = ctx = new A(), comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22;
      out = c.createGain(); out.gain.value = 0.8; out.connect(comp); comp.connect(c.destination);
      const n = c.sampleRate * 2; buf = c.createBuffer(1, n, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      // a big, soft hall: the echo gets darker as it fades, the way real rooms do
      const len = Math.floor(c.sampleRate * 3.4), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += ((Math.random() * 2 - 1) - low) * (0.75 * Math.pow(1 - k, 2) + 0.05); a[i] = low * Math.pow(1 - k, 2.6) * Math.min(1, i / 500); } }
      const hall = c.createConvolver(); hall.buffer = ir; wet = c.createGain(); wet.gain.value = 0.9; wet.connect(hall); hall.connect(out);
      band = c.createGain(); band.gain.value = 1; band.connect(out); const send = c.createGain(); send.gain.value = 0.42; band.connect(send); send.connect(wet);
      const loop = (type: BiquadFilterType, f: number, q: number) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { b, g }; };
      const wind = loop("bandpass", 340, 0.6); wind.g.gain.linearRampToValueAtTime(0.035, c.currentTime + 3); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 170; lfo.connect(lg); lg.connect(wind.b.frequency); lfo.start();
      const r = loop("bandpass", 900, 0.8); rollGain = r.g; rollTone = r.b;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  };

  /** for sounds that can come before the first click, when the browser does not allow sound yet */
  const wake0 = () => (ctx && ctx.state === "running" ? wake() : null);

  // ---------- building blocks
  const hiss = (dur: number, type: BiquadFilterType, f0: number, f1: number, gain: number, at = 0, echo = 0, attack = 0.012, dest?: AudioNode) => {
    const c = wake(); if (!c) return; const t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rand(0.8, 1.2);
    f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur / 2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest ?? out); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(wet); } s.start(t, Math.random()); s.stop(t + dur + 0.03);
  };
  const tone = (f: number, dur: number, gain: number, at = 0, type: OscillatorType = "sine", end = 1, pan = 0, attack = 0.004, dest?: AudioNode) => {
    const c = wake(); if (!c) return; const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); if (end !== 1) o.frequency.exponentialRampToValueAtTime(f * end, t + dur * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(dest ?? band); o.start(t); o.stop(t + dur + 0.03);
  };

  // ---------- the players
  const tine = (n: number, t: number, v: number, pan = 0) => { const f = hz(n); tone(f, 1.5, 0.085 * v, t, "sine", 1, pan); tone(f * 3.01, 0.55, 0.024 * v, t, "sine", 1, pan); tone(f * 6.27, 0.16, 0.017 * v, t, "sine", 1, pan); };
  const bell = (n: number, t: number, v: number, pan = 0) => { const f = hz(n); for (const [r, d, g] of [[0.5, 3, 0.03], [1, 2.6, 0.06], [1.19, 1.8, 0.022], [2, 1.4, 0.03], [2.76, 0.9, 0.018], [5.4, 0.3, 0.012]]) tone(f * r, d, g * v, t, "sine", 1, pan); };
  const sleigh = (t: number, v: number) => { for (let i = 0; i < 3; i++) tone(rand(5200, 8800), 0.09 + i * 0.03, 0.007 * v, t + i * 0.012, "triangle", 1, rand(-0.5, 0.5)); hiss(0.1, "highpass", 6800, 8200, 0.03 * v, t, 0.2, 0.004, band); };
  /** a held chord, sung on ah: detuned saws through the shapes of a vowel */
  const choir = (notes: number[], t: number, dur: number, v: number) => {
    const c = wake(); if (!c) return; const g = c.createGain(), mix = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.22); g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3); g.connect(band);
    for (const [fr, q, a] of [[620, 5, 1], [1080, 7, 0.55], [2600, 8, 0.16]]) { const f = c.createBiquadFilter(), k = c.createGain(); f.type = "bandpass"; f.frequency.value = fr; f.Q.value = q; k.gain.value = a * 2.1; mix.connect(f); f.connect(k); k.connect(g); }
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.1; vg.gain.value = 5; vib.connect(vg); vib.start(t); vib.stop(t + dur + 0.4);
    notes.forEach((n, i) => { for (const cents of [-7, 6]) { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = cents + rand(-2, 2); vg.connect(o.detune); p.pan.value = (i / notes.length - 0.35) * 0.9; o.connect(p); p.connect(mix); o.start(t); o.stop(t + dur + 0.4); } });
  };

  // ---------- the song: note and length in beats, three beats to a bar, after one beat of pickup
  const WISH: [number, number][] = [[67, 1], [72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [69, 1], [69, 1], [74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 1], [67, 1], [67, 1], [76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [72, 1], [69, 1], [67, 0.5], [67, 0.5], [69, 1], [74, 1], [71, 1], [72, 2]];
  const CHORDS: [number[], number][] = [[[55, 60, 64], 3], [[57, 60, 65], 3], [[54, 57, 62], 3], [[55, 59, 62], 3], [[56, 59, 64], 3], [[57, 60, 64], 3], [[57, 60, 65], 1], [[55, 59, 65], 2], [[55, 60, 64], 2]];
  const ring = (n: number, t: number, v: number, pan = 0) => { const f = hz(n); tone(f, 1.7, v, t, "sine", 1, pan); tone(f * 2.01, 0.9, v * 0.3, t, "sine", 1, pan); tone(f * 3.98, 0.45, v * 0.16, t, "sine", 1, pan); };

  return {
    wake,
    /** sung through twice: first the bells on their own with sleigh bells under them, then with the choir */
    song() {
      const c = wake(); if (!c) return; const q = 0.37, start = c.currentTime + 0.55;
      for (let pass = 0; pass < 2; pass++) {
        const t0 = start + pass * 24 * q; let t = t0;
        for (const [n, b] of WISH) { ring(n + 12, t, 0.12, 0.15); if (pass) ring(n + 24, t, 0.03, -0.35); if (b >= 1) tone(hz(n - 12), 0.9, 0.05, t, "triangle", 1, -0.15); t += b * q; }
        for (let i = 0; i < 46; i++) sleigh(t0 + (i * q) / 2, i % 6 === 2 ? 1 : i % 2 ? 0.35 : 0.6);
        let at = t0 + q; CHORDS.forEach(([notes, b], i) => { if (pass) choir(notes, at, b * q, 0.05); tone(hz(notes[i === 7 ? 0 : 1] - 24), b * q * 1.2, 0.14, at, "sine", 1, 0, 0.02); at += b * q; });
      }
      const end = start + 48 * q; for (const [i, n] of [72, 76, 79, 84, 88].entries()) ring(n + 12, end + i * 0.07, 0.07, i * 0.2 - 0.4);
    },
    /** snow packing under a rolling ball */
    roll(speed: number, size: number) {
      if (!ctx || muted) return; const k = clamp(speed / 7, 0, 1), t = ctx.currentTime; rollGain.gain.setTargetAtTime(k * (0.1 + size * 0.22), t, 0.05); rollTone.frequency.setTargetAtTime(1500 - size * 1500 + k * 500, t, 0.08);
      if (k > 0.04 && t > grain) { grain = t + rand(0.025, 0.09) / (0.4 + k); hiss(rand(0.03, 0.07), "bandpass", rand(1200, 3400) * (1 - size * 0.6), 700, 0.05 + 0.13 * k); }
    },
    scoop: () => { hiss(0.16, "bandpass", 1900, 600, 0.22); hiss(0.07, "bandpass", 2900, 1500, 0.1); },
    whoosh: (p: number) => hiss(0.34, "bandpass", 360, 2100 - p * 700, 0.13 + 0.16 * p, 0, 0, 0.1),
    thump: (p: number, near = 1) => { hiss(0.2, "lowpass", 1700, 180, (0.3 + 0.35 * p) * near, 0, 0.3); tone(105 - 35 * p, 0.22 + 0.2 * p, (0.24 + 0.34 * p) * near, 0, "sine", 0.45, 0, 0.004, out); },
    /** the tree: a deep hit, snow sliding off the branches, then glass lighting up from bottom to top */
    tree(p: number) {
      const c = wake(); if (!c) return; const t = c.currentTime; band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(0.55, t, 0.02); band.gain.setTargetAtTime(1, t + 0.3, 0.35);
      tone(64, 0.9, 0.3 + 0.3 * p, t, "sine", 0.6, 0, 0.004, out); hiss(1.3, "highpass", 2600, 5200, 0.05 + 0.05 * p, t + 0.05, 0.6, 0.18); hiss(0.8, "bandpass", 900, 340, 0.12, t + 0.03, 0.3, 0.09);
      const n = 6 + Math.round(p * 8), scale = [67, 72, 76, 79, 84, 88, 91, 96, 100, 103, 108, 112, 115, 120]; for (let i = 0; i < n; i++) tine(scale[i], t + 0.1 + i * 0.05, 0.85 - i * 0.035, rand(-0.7, 0.7));
    },
    chime: () => { const c = wake(); if (!c) return; const s = [79, 84, 88, 91, 96][Math.floor(rand(0, 5))]; tine(s, c.currentTime, 0.9, rand(-0.5, 0.5)); tine(s + 7, c.currentTime + 0.08, 0.5, rand(-0.5, 0.5)); },
    /** a bulb comes on, each one a step higher, up to where the song begins */
    bulb: (n: number) => { const c = wake(); if (!c) return; const s = [72, 76, 79, 84, 88][n - 1]; ring(s, c.currentTime + 0.02, 0.17); ring(s + 12, c.currentTime + 0.07, 0.05, 0.3); },
    /** thousands of grains scattering */
    scatter: () => { hiss(0.9, "highpass", 3200, 7000, 0.09, 0, 0.5, 0.02); const c = wake(); if (c) for (let i = 0; i < 9; i++) tine(98 - i * 2 + Math.floor(rand(0, 3)), c.currentTime + i * 0.035, 0.28, rand(-0.8, 0.8)); },
    star: () => { const c = wake(); if (!c) return; for (const [i, n] of [72, 79, 84, 88, 91].entries()) bell(n, c.currentTime + i * 0.09, 0.8, i * 0.2 - 0.4); },
    pop: () => tone(300, 0.13, 0.12, 0, "triangle", 2.5, 0.4, 0.004, out),
    grin: () => { const c = wake(); if (!c) return; tone(520, 0.1, 0.07, 0, "triangle", 1.35, 0.4, 0.004, out); tone(690, 0.13, 0.07, c.currentTime + 0.11, "triangle", 1.3, 0.4, 0.004, out); },
    splat: () => { hiss(0.34, "lowpass", 2400, 160, 0.8, 0, 0.2); tone(82, 0.24, 0.5, 0, "sine", 0.45, 0, 0.004, out); },
    boom: () => { const c = wake(); if (!c) return; hiss(0.8, "lowpass", 380, 55, 0.24, 0, 0.8); hiss(1, "highpass", 5200, 7800, 0.02, c.currentTime + 0.2, 0.6, 0.15); },
    /** Santa: a rush of air and a full set of sleigh bells, passing from left to right */
    santa: () => { const c = wake(); if (!c) return; hiss(4, "bandpass", 700, 2600, 0.06, 0, 0.5, 1.8); for (let i = 0; i < 26; i++) sleigh(c.currentTime + i * 0.155, 1.1 + 1.7 * Math.sin((i / 26) * Math.PI)); },
    /** the cabin door: a latch, a creak and warm air */
    door: () => { const c = wake0(); if (!c) return; const t = c.currentTime; hiss(0.04, "bandpass", 2600, 1500, 0.2, t, 0.3); tone(170, 0.07, 0.16, t + 0.01, "triangle", 0.7, -0.3, 0.004, out); for (let i = 0; i < 7; i++) tone(230 + i * 16 + rand(-8, 8), 0.1, 0.012, t + 0.12 + i * 0.07, "sawtooth", 1.12, -0.3); hiss(1.2, "lowpass", 300, 700, 0.09, t + 0.15, 0.3, 0.4); },
    /** walking in: a few steps in the snow while the music stays outside */
    leave: () => { const c = wake0(); if (!c) return; const t = c.currentTime; band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(0.0001, t + 0.5, 0.6); for (let i = 0; i < 5; i++) hiss(0.13, "bandpass", 1700, 700, 0.2, t + 0.25 + i * 0.36); },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem(MUTE, muted ? "1" : "0"); } catch {} if (muted) void ctx?.suspend(); else { const c = wake(); if (c) tine(86, c.currentTime, 1); } return muted; },
    dispose() { void ctx?.close(); ctx = null; },
  };
};
