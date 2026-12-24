// The Christmas flight: you steer Santa's sleigh over a dark town and drop presents down the chimneys.
// Each present wakes a house and its neighbours. After ten you climb through the cloud, look down, and the lit
// windows spell Merry Christmas. Entering the portfolio dives down a chimney. Loaded only while it is on screen.
// With `music` it is the second half of a longer greeting: it is built out of sight and waits for begin(), it takes three
// presents, and the song that is already playing goes on to the end.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { makeClouds, makeDust, makeSky, makeSnow } from "./sky";
import { type Band, makeSound } from "./sound";
import { goldRoom, makeTeam } from "./team";
import { type House, makeTown } from "./town";
import { clamp, DARK, glowTexture, landAt, MOON, rand, settled, smooth, world } from "./util";

export type FlightOptions = { root: HTMLElement; canvas: HTMLCanvasElement; hint: HTMLElement; step: HTMLElement; count: HTMLElement; status: HTMLElement; sound: HTMLButtonElement; reduced: boolean; /** a band that is already playing: wait for begin(), and play on */ music?: Band; /** called once the slowest part is done; the rest is built when it resolves */ warm?: () => Promise<void> };
const HIGH = 17, PACE = 17, XE = 95;
type V3 = THREE.Vector3;
const FIRST = ["pointerdown", "touchend", "click", "keydown"] as const;

export async function startFlight(o: FlightOptions) {
  const { root, canvas, reduced: still, music, warm } = o, NEED = music ? 3 : 10, piece = async <T,>(make: () => T) => { const p = make(); if (music) await new Promise((r) => window.setTimeout(r, 45)); return p; }, // in small pieces, so the first half stays smooth
    small = Math.min(window.innerWidth, window.innerHeight) < 620;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const font = getComputedStyle(root).getPropertyValue("--font-fly") || "cursive"; await document.fonts.load(`400 100px ${font}`, "Merry Christmas").catch(() => {});
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(goldRoom(), 0.04).texture; pm.dispose(); // something for the gold to reflect
  const scene = new THREE.Scene(), haze = new THREE.FogExp2(new THREE.Color(0.1, 0.115, 0.235), 0), camera = new THREE.PerspectiveCamera(55, 1, 0.08, 2600); scene.fog = haze; scene.add(camera);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.92);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  const glow = glowTexture(), town = await piece(() => makeTown(font, small)), sky = await piece(makeSky), snow = await piece(() => makeSnow(small ? 700 : 1500)), team = await piece(() => makeTeam(glow)), dust = await piece(() => makeDust(small ? 1600 : 3200)), clouds = await piece(() => makeClouds(small ? 16 : 26, () => [0, -500, 0, 50]));
  if (warm) { renderer.initTexture(world.uBake.value!); await settled(renderer); await warm(); } // those were the slow parts: the rest waits until the snow is on screen
  const moon = new THREE.DirectionalLight("#a9bcff", 1.5), low = new THREE.DirectionalLight("#ff8a78", 0.45), all = new THREE.HemisphereLight("#6f7fd6", "#4a3a62", 0.5); moon.position.copy(MOON); low.position.set(0.4, 0.15, -1); scene.add(moon, low, all, sky, town.root, snow.root, team.root, dust.pts, clouds.root);
  team.metals.forEach((m, i) => { m.envMap = env; m.envMapIntensity = i ? 0.5 : 1; });

  // ---------- state
  let W = 1, H = 1, ratio = 1, quality = 1, tall = false, t = 0, s = 0, pace = PACE, hits = 0, thrown = 0, phase: "fly" | "climb" | "over" = still ? "over" : "fly", since = 0, gone = false, dive = 0, quick = 1, done = false, overFov = 40, turnNow = 0, songOn = false;
  const ptr = { x: 0, y: 0, seen: false, mouse: false }, off = new THREE.Vector2(), offV = new THREE.Vector2(), todo: { at: number; fn: () => void }[] = [], after = (d: number, fn: () => void) => { todo.push({ at: t + d, fn }); };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), sound = music ?? makeSound();

  // ---------- the way round: along Merry, turn, back along Christmas
  const mid = (l: number) => { const h = town.houses.filter((q) => q.line === l); return h.reduce((n, q) => n + q.z, 0) / h.length; }, zA = mid(0), zB = mid(1), R = (zB - zA) / 2, zc = (zA + zB) / 2, LEN = 4 * XE + 2 * Math.PI * R;
  const way = (d: number, p: V3, f: V3) => {
    if (music && d < 0) { p.set(d - XE, 0, zA); f.set(1, 0, 0); return 0; } // out of the cloud and straight ahead
    d = ((d % LEN) + LEN) % LEN; if (d < 2 * XE) { p.set(d - XE, 0, zA); f.set(1, 0, 0); return 0; } d -= 2 * XE; const arc = Math.PI * R;
    if (d < arc) { const u = -Math.PI / 2 + d / R; p.set(XE + R * Math.cos(u), 0, zc + R * Math.sin(u)); f.set(-Math.sin(u), 0, Math.cos(u)); return 1; } d -= arc;
    if (d < 2 * XE) { p.set(XE - d, 0, zB); f.set(-1, 0, 0); return 0; } d -= 2 * XE; const u = Math.PI / 2 + d / R; p.set(-XE + R * Math.cos(u), 0, zc + R * Math.sin(u)); f.set(-Math.sin(u), 0, Math.cos(u)); return 1;
  };
  const along = (h: House) => { const at = h.line ? 2 * XE + Math.PI * R + XE - h.x : h.x + XE; return (((at - s) % LEN) + LEN) % LEN; }, aside = (h: House) => (h.line ? zB - h.z : h.z - zA);
  s = -52;

  // ---------- stars over the houses that are waiting
  const starMap = (() => { const n = 256, k = document.createElement("canvas"); k.width = k.height = n; const g = k.getContext("2d")!, r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,170,60,.75)"); r.addColorStop(0.35, "rgba(255,150,40,.22)"); r.addColorStop(1, "rgba(255,140,30,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); g.beginPath(); for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? 31 : 66; g.lineTo(n / 2 + Math.cos(q) * d, n / 2 + Math.sin(q) * d); } g.closePath(); g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = g.fillStyle = "#fff3cf"; g.stroke(); g.fill(); const x = new THREE.CanvasTexture(k); x.colorSpace = THREE.SRGBColorSpace; return x; })();
  type Wish = { h: House | null; sp: THREE.Sprite; beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; k: number; hot: number; out: boolean };
  const beamG = new THREE.CylinderGeometry(0.1, 0.42, 1, 10, 1, true).translate(0, 0.5, 0), wishes: Wish[] = Array.from({ length: 3 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starMap, color: new THREE.Color(1.9, 1.45, 0.72), transparent: true, depthWrite: false, depthTest: false, fog: false })), beam = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: "varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying float y; uniform float uK; void main(){ gl_FragColor=vec4(vec3(1.3,.75,.25)*uK*(.12+.4*y*y),1.); }" })); sp.renderOrder = 9; sp.visible = beam.visible = false; scene.add(sp, beam); return { h: null, sp, beam, k: 0, hot: 0, out: false }; });
  // with reduced motion there is no flight: you look down on the town and light it a letter or so at a time
  const parts: House[][] = []; for (const [l, n] of music ? [[0, 1], [1, 2]] : [[0, 4], [1, 6]]) { const hs = town.houses.filter((h) => h.line === l), x0 = Math.min(...hs.map((h) => h.x)), x1 = Math.max(...hs.map((h) => h.x)) + 0.01; for (let i = 0; i < n; i++) parts.push(hs.filter((h) => Math.floor(((h.x - x0) / (x1 - x0)) * n) === i)); }
  const partOf = (h: House) => parts.find((p) => p.includes(h))!;
  const choose = () => {
    if (hits >= NEED || phase === "climb" || gone) return null; const taken = wishes.filter((w) => w.h && !w.out).map((w) => w.h!);
    if (still) { const free = parts.filter((p) => p[0].at >= DARK && !taken.some((q) => p.includes(q))); if (!free.length) return null; const p = free[Math.floor(Math.random() * free.length)]; const mx = p.reduce((s, h) => s + h.x, 0) / p.length, mz = p.reduce((s, h) => s + h.z, 0) / p.length, far = (h: House) => (h.x - mx) ** 2 + (h.z - mz) ** 2; return p.reduce((m, h) => (far(h) < far(m) ? h : m)); }
    const lo = tall ? 2 : 6, hi = tall ? 11 : 30, ok = town.houses.filter((h) => { if (h.at < DARK) return false; const d = along(h), l = Math.abs(aside(h)); return d > 46 && d < 118 && l > lo && l < hi && !taken.some((q) => (q.x - h.x) ** 2 + (q.z - h.z) ** 2 < 260); }); return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
  };

  // ---------- presents
  type Drop = { g: THREE.Group; from: V3; to: V3; k: number; T: number; h: House | null; spin: V3; arc: number }; const drops: Drop[] = [];
  const spark = (p: V3, n: number, size: number, speed: number, up = 0) => { for (let i = 0; i < n; i++) { a.set(rand(-1, 1), rand(-0.5, 1) + up, rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.25, 1)); const w = Math.random(); dust.emit(p.x, p.y, p.z, a.x, a.y, a.z, size * rand(0.5, 1.4), rand(0.5, 1.6), 3.2, 1.5 + w, 0.5 + w * 0.9, -1, 2.4, 0.22); } };
  const drop = (h: House | null, to: V3) => {
    if (h && thrown >= NEED) return; if (h) thrown++; sound.toss(); team.throwOne(); const g = team.gift(0.95, Math.floor(rand(0, 6))); team.root.updateMatrixWorld(); const from = team.root.localToWorld(team.hand.clone()); g.position.copy(from); scene.add(g); const d = from.distanceTo(to); drops.push({ g, from, to: to.clone(), k: 0, T: 0.55 + d * 0.0085, h, spin: new THREE.Vector3(rand(4, 9), rand(3, 7), rand(-4, 4)), arc: 2 + d * 0.06 });
  };
  const wake = (h: House) => {
    hits++; sound.hit(hits); const w = wishes.find((q) => q.h === h); if (w) w.out = true; town.top(h, b);
    if (still) for (const q of partOf(h)) town.light(q, t);
    else { town.light(h, t); for (const q of town.houses) { const d = Math.hypot(q.x - h.x, q.z - h.z); if (d < (music ? 30 : 21)) town.light(q, t + 0.1 + d * 0.04); } spark(b, 60, 0.4, 13, 0.6); for (let i = 0; i < 26; i++) { const q = (i / 26) * 6.283; dust.emit(b.x, b.y - 1, b.z, Math.cos(q) * 20, 1, Math.sin(q) * 20, 0.6, 0.8, 1.6, 0.8, 0.25, -0.7, 0, 0.1); } }
    for (const q of wishes) if (q.h && q.h !== h && q.h.at < DARK) q.out = true; // a neighbour of a lit house no longer needs one
    say(); if (hits === NEED) { o.status.textContent = "Every house is lit"; if (still) { done = true; finish(); } else { after(1.1, () => { if (gone) return; phase = "climb"; since = t; sound.climb(); puffs(); }); } } else o.status.textContent = `${hits} of ${NEED} presents delivered`;
  };
  const finish = () => { done = true; root.dataset.open = "1"; say(); o.status.textContent = "You lit the whole town. The windows spell Merry Christmas"; if (still) { songOn = true; sound.song(); } };
  const say = () => {
    const lit = hits >= NEED, far = NEED - hits, hint = done ? "You lit the whole town" : lit ? "" : "Light up the town", step = done ? "Merry Christmas" : lit ? "" : hits ? (far === 1 ? "One more present" : `${far} more presents`) : `${window.matchMedia("(pointer: coarse)").matches ? "Tap" : "Click"} the stars to drop presents`;
    if (o.hint.textContent !== hint) o.hint.textContent = hint; if (o.step.textContent !== step) o.step.textContent = step; o.count.querySelectorAll("[data-b]").forEach((e, i) => { if (i < hits) e.setAttribute("data-on", ""); }); if (lit) root.dataset.party = "1";
  };

  // ---------- input
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), px = (p: V3) => { c.copy(p).project(camera); return c.z > 1 ? 1e9 : Math.hypot((c.x - ptr.x) * W, (c.y - ptr.y) * H) / 2; };
  const aim = (touch: boolean) => {
    let best: House | null = null, d0 = 1e9; for (const w of wishes) if (w.h && !w.out && w.k > 0.15) { const d = Math.min(px(w.sp.position), px(town.top(w.h, b))); if (d < (touch ? 62 : 54) && d < d0) { d0 = d; best = w.h; } } if (best) return best;
    for (const h of town.houses) { if (h.at < DARK || (!still && along(h) > 150)) continue; town.top(h, b); b.y -= 1.6; const far = b.distanceTo(camera.position), r = Math.max(touch ? 26 : 16, ((2.4 / far) * H) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))), d = px(b); if (d < r && d < d0) { d0 = d; best = h; } } return best;
  };
  const onSnow = (out: V3) => { ray.setFromCamera(v2.set(ptr.x, ptr.y), camera); const { origin: O, direction: D } = ray.ray; for (let k = 4; k < 1200; k *= 1.03) { out.copy(O).addScaledVector(D, k); if (out.y < landAt(out.x, out.z)) return true; } return false; };
  const fire = (touch: boolean) => {
    if (done || phase === "climb") { if (phase === "over" && done && !still) { ray.setFromCamera(v2.set(ptr.x, ptr.y), camera); const S = camera.position.length() / 45; shell(a.copy(camera.position).addScaledVector(ray.ray.direction, camera.position.length() * 0.78).clone(), S); sound.boom(); } return; } if (hits >= NEED) return;
    const h = aim(touch); if (still) { if (h && h.at >= DARK) wake(h); return; } if (h) { if (!drops.some((d) => d.h === h)) drop(h, town.top(h, new THREE.Vector3())); } else if (onSnow(b) && b.distanceTo(camera.position) < 170) drop(null, b);
  };
  const place = (e: PointerEvent) => { const r = root.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / W) * 2 - 1; ptr.y = 1 - ((e.clientY - r.top) / H) * 2; ptr.seen = true; ptr.mouse = e.pointerType === "mouse"; };
  const onDown = (e: PointerEvent) => { if (gone) { quick = 3.5; return; } if ((e.pointerType === "mouse" && e.button !== 0) || (e.target as HTMLElement).closest("button")) return; place(e); sound.wake(); fire(e.pointerType !== "mouse"); };
  const onMove = (e: PointerEvent) => { place(e); const ui = !!(e.target as HTMLElement).closest("button"); canvas.style.cursor = !ui && ptr.mouse && !done && aim(false) ? "pointer" : ""; };
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== canvas || gone) return; const k = 0.12; if (e.key === "ArrowLeft") ptr.x -= k; else if (e.key === "ArrowRight") ptr.x += k; else if (e.key === "ArrowUp") ptr.y += k; else if (e.key === "ArrowDown") ptr.y -= k;
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (e.repeat) return; sound.wake(); const w = wishes.filter((q) => q.h && !q.out && !drops.some((d) => d.h === q.h)).sort((p, q) => camera.position.distanceTo(p.sp.position) - camera.position.distanceTo(q.sp.position))[0]; if (w?.h && hits < NEED) { if (still) wake(w.h); else if (phase === "fly") drop(w.h, town.top(w.h, new THREE.Vector3())); } return; } else return;
    ptr.x = clamp(ptr.x, -1, 1); ptr.y = clamp(ptr.y, -1, 1); ptr.seen = true; e.preventDefault();
  };
  const label = () => { o.sound.textContent = sound.muted ? "Sound off" : "Sound on"; o.sound.setAttribute("aria-pressed", String(!sound.muted)); }, onSound = () => { sound.toggle(); label(); };

  // ---------- where the camera is
  const P = new THREE.Vector3(), F = new THREE.Vector3(), Rt = new THREE.Vector3(), posF = new THREE.Vector3(), qF = new THREE.Quaternion(), posO = new THREE.Vector3(), qO = new THREE.Quaternion(), mat = new THREE.Matrix4(), aimAt = new THREE.Vector3(), quat = new THREE.Quaternion(); let farO = 180;
  const lookQ = (from: V3, to: V3, up: V3, out: THREE.Quaternion) => out.setFromRotationMatrix(mat.lookAt(from, to, up));
  /** stand back until both words fit between the edges of the screen */
  const overlook = () => {
    const xs = town.houses.map((h) => h.x), zs = town.houses.map((h) => h.z), x0 = Math.min(...xs) - 3, x1 = Math.max(...xs) + 3, z0 = Math.min(...zs) - 4, z1 = Math.max(...zs) + 4, pitch = tall ? 1.02 : 0.87, cam = new THREE.PerspectiveCamera(overFov, W / H, 1, 5000), low = H < 560, side = tall ? 0.85 : 0.8, yTop = tall ? 0.52 : low ? 0.86 : 0.7, yBot = tall ? -0.4 : low ? -0.5 : -0.52;
    for (let d = 90; d < 1400; d *= 1.02) { let tz = (z0 + z1) / 2; for (let i = 0; i < 14; i++) { cam.position.set(0, Math.sin(pitch) * d, tz + Math.cos(pitch) * d); cam.lookAt(0, 0, tz); cam.updateMatrixWorld(); const top = a.set(0, 0, z0).project(cam).y, bot = b.set(0, 0, z1).project(cam).y, miss = (top + bot) / 2 - (yTop + yBot) / 2; tz -= miss * d * 0.5; if (i === 13) { const wide = Math.max(Math.abs(a.set(x0, 0, z1).project(cam).x), Math.abs(a.set(x1, 0, z1).project(cam).x)); if (wide < side && top - bot < yTop - yBot) { posO.copy(cam.position); qO.copy(cam.quaternion); farO = d; return; } } } }
  };
  const puffs = () => { for (const [i, q] of clouds.root.children.entries()) { way(s + 25 + i * 3.4, a, c); b.crossVectors(c, Y); q.position.copy(a).addScaledVector(b, rand(-26, 26)); q.position.y = 34 + i * 2.1 + rand(-6, 6); q.scale.set(1, 0.72, 1).multiplyScalar(rand(26, 48)); } };

  // ---------- fireworks
  const cols: [number, number, number][] = [[3.4, 1.8, 0.6], [3.2, 0.5, 0.42], [0.7, 1.9, 3.2], [0.6, 2.7, 1.3], [3, 0.9, 2.1], [2.8, 2.6, 2.4]];
  const shell = (p: V3, S: number) => { const k = cols[Math.floor(rand(0, cols.length))], n = small ? 70 : 120; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), q = i * 2.4; dust.emit(p.x, p.y, p.z, Math.cos(q) * r * 9.5 * S * rand(0.85, 1), y * 9.5 * S, Math.sin(q) * r * 9.5 * S, 0.62 * S * rand(0.6, 1.2), rand(1, 1.9), k[0], k[1], k[2], -1, 1.5 * S, 0.2); } dust.emit(p.x, p.y, p.z, 0, 0, 0, 13 * S, 0.3, k[0], k[1], k[2], -0.5, 0, 1); };

  // ---------- down the chimney
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uT: world.uTime }, vertexShader: "varying vec3 v,n; void main(){ v=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec3 v,n; uniform float uT; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){ if(n.y>.5) discard; float d=clamp(.5-v.y,0.,1.); if(n.y<-.5){ float f=1.-length(v.xz)*1.7; gl_FragColor=vec4(vec3(1.5,.52,.12)*max(f,0.)*(.85+.15*sin(uT*9.)),1.); return; } vec2 q=vec2((abs(n.x)>.5?v.z:v.x)*3.,v.y*60.); q.x+=step(.5,fract(q.y*.5))*.5; vec2 b=fract(q); float m=step(.05,b.x)*step(.1,b.y); vec3 a=vec3(.20,.105,.085)*(.35+.65*m)*(.6+.6*h(floor(q))); gl_FragColor=vec4(a*(.012+vec3(.9,.36,.12)*pow(d,6.)+vec3(.12,.16,.36)*pow(1.-d,14.)),1.); }` })); shaft.visible = false; shaft.frustumCulled = false; scene.add(shaft);
  const diveFrom = new THREE.Vector3(), diveQ = new THREE.Quaternion(), mouth = new THREE.Vector3(), flat = new THREE.Vector3(); let diveFov = 50;
  const startDive = () => {
    let h: House | undefined; if (phase === "over") h = [...town.houses].sort((p, q) => Math.hypot(p.x, p.z - zc) - Math.hypot(q.x, q.z - zc))[0]; else h = town.houses.filter((q) => { const d = along(q); return d > 24 && d < 200; }).sort((p, q) => Math.abs(along(p) - 48) + Math.abs(aside(p)) - Math.abs(along(q) - 48) - Math.abs(aside(q)))[0]; h ??= town.houses[0];
    town.top(h, mouth); diveFrom.copy(camera.position); diveQ.copy(camera.quaternion); diveFov = camera.fov; camera.getWorldDirection(flat); flat.y = 0; flat.normalize(); const half = 0.29 * h.size, deep = 13; world.uShaft.value.set(mouth.x, mouth.z, half * 0.99, h.rot); shaft.scale.set(half * 2, deep, half * 2); shaft.position.set(mouth.x, mouth.y + 0.12 - deep / 2, mouth.z); shaft.rotation.y = h.rot; shaft.visible = true; for (const w of wishes) w.out = true;
  };

  // ---------- out of the cloud, when there was something before this
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 1 } }, vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "uniform float uK; void main(){ gl_FragColor=vec4(.17,.2,.41,uK); }" })); veil.frustumCulled = false; veil.renderOrder = 99; veil.visible = !!music && !still; if (music) scene.add(veil);

  // ---------- every frame
  let raf = 0, fresh = false, last = performance.now(), slow = 0, frames = 0, swept = -1, nextBoom = 0; const S0 = new THREE.Vector3(), before = new THREE.Vector3(), vel = new THREE.Vector3();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(0.034, real); last = now; t += dt; world.uTime.value = t; if (fresh) { fresh = false; size(); } before.copy(camera.position);
    for (let i = todo.length - 1; i >= 0; i--) if (todo[i].at <= t) todo.splice(i, 1)[0].fn();
    const intro = still ? 1 : smooth(0.1, 2.6, t), up = phase === "climb" ? t - since : 0, over = phase === "over" ? (still ? 99 : t - since) : 0; let mist = still ? 0 : 1 - smooth(0.15, 1.7, t);

    if (phase !== "over") {
      // steer: the sleigh leans after the pointer
      const wx = ptr.seen ? ptr.x * (tall ? 4 : 8.5) : 0, wy = ptr.seen ? ptr.y * 2.4 : 0; offV.x += ((wx - off.x) * 7 - offV.x * 4.6) * dt; offV.y += ((wy - off.y) * 7 - offV.y * 4.6) * dt; off.x += offV.x * dt; off.y += offV.y * dt;
      const turning = way(s, P, F); turnNow += (turning - turnNow) * (1 - Math.exp(-dt * 1.8)); pace += ((turning ? 33 : PACE + hits * 0.45) + up * 7 - pace) * (1 - Math.exp(-dt * 1.4)); s += pace * dt;
      const rise = up * up * 5.2 + (1 - intro) * 24; way(s, P, F); Rt.crossVectors(F, Y); const lift = HIGH + off.y + rise + Math.sin(t * 0.9) * 0.35; S0.copy(P).addScaledVector(Rt, off.x); S0.y = lift; team.root.position.copy(S0); team.root.rotation.set(-0.02 - offV.y * 0.03 - clamp(up * 0.35, 0, 0.62) + (1 - intro) * 0.3, Math.atan2(F.x, F.z) - offV.x * 0.016, offV.x * 0.045 + turnNow * 0.34, "YXZ");
      const back = tall ? 13.5 : 10.5, hi = tall ? 7.2 : 6.3; way(s - back, posF, b); b.crossVectors(b, Y); posF.addScaledVector(b, off.x * 0.8); posF.y = lift + hi - up * 1.1; way(s + 32, aimAt, b); b.crossVectors(b, Y); aimAt.addScaledVector(b, off.x * 0.42); aimAt.y = HIGH - (tall ? 6.4 : 5.6) + off.y * 0.5 + rise * (1 + up * 0.32); lookQ(posF, aimAt, Y, qF); qF.multiply(quat.setFromAxisAngle(a.set(0, 0, 1), -offV.x * 0.009 - turnNow * 0.13));
      camera.position.copy(posF); camera.quaternion.copy(qF); camera.fov = (tall ? 66 : 54) + (pace - PACE) * 0.42; world.uFog.value = 0.0052; world.uNight.value = 1; team.grow(1);
      if (!gone) for (const h of [0, 1, 2, 3, 4]) if (Math.random() < dt * 34) { a.copy(team.hooves[h]).add(b.set(rand(-0.3, 0.3), rand(-0.1, 0.5), rand(-0.6, 0.3))); team.root.localToWorld(a); dust.emit(a.x, a.y, a.z, rand(-0.6, 0.6), rand(-0.9, 0.2), rand(-0.6, 0.6), rand(0.08, 0.26), rand(0.4, 1.1), 3, 1.7, 0.7, -0.9, 0.3, 0.5); }
      if (!gone) for (const x of [0.66, -0.66]) if (Math.random() < dt * 60) { a.set(x, 0.1, -1.5); team.root.localToWorld(a); dust.emit(a.x, a.y, a.z, F.x * pace * 0.35 + rand(-0.4, 0.4), rand(-0.5, 0.5), F.z * pace * 0.35 + rand(-0.4, 0.4), rand(0.07, 0.2), rand(0.3, 0.8), 2.6, 1.7, 1, -0.8, 0, 0.5); }
      if (phase === "climb") { mist = smooth(1.7, 3.1, up); clouds.opacity(0.5 * smooth(0.3, 1.2, up)); if (up > 3.35 && !gone) { phase = "over"; since = t; swept = -1; for (const w of wishes) w.h = null; for (const [i, q] of clouds.root.children.entries()) { a.set(Math.cos(i * 2.4), Math.sin(i * 2.4) * 0.7, 0).multiplyScalar(farO * (0.04 + 0.15 * Math.sqrt(i / 20))).applyQuaternion(qO); q.userData.v = a.clone(); q.position.copy(posO).addScaledVector(camera.getWorldDirection(b).set(0, 0, -1).applyQuaternion(qO), farO * (0.3 + 0.012 * i)).add(a); q.scale.set(1, 0.72, 1).multiplyScalar(farO * rand(0.2, 0.34)); } } }
      sound.air(clamp((pace - 10) / 34 + up * 0.15, 0, 1));
    }
    if (phase === "over") {
      const k = still ? 1 : 1 - Math.pow(1 - clamp((t - since) / 5.5, 0, 1), 3), drift = still ? 0 : 1; camera.position.copy(posO); a.set(0, 0, -1).applyQuaternion(qO); camera.position.addScaledVector(a, farO * 0.3 * (1 - k)); camera.position.x += Math.sin(t * 0.13) * farO * 0.012 * drift + ptr.x * farO * 0.012 * drift; camera.quaternion.copy(qO); camera.fov = overFov; world.uFog.value = 0.24 / farO; town.lampStrength.value = 0.78; world.uNight.value = 0.4;
      if (!still) {
        const ov = t - since; mist = 1 - smooth(0.05, 1.7, ov); clouds.opacity(0.6 * (1 - smooth(0.5, 2.7, ov))); for (const q of clouds.root.children) q.position.addScaledVector(q.userData.v as V3, dt * 0.75); sound.air(0.12);
        // the sleigh writes the words: one pass over each line, windows catching light behind it
        const S = (farO / 34) * (tall ? 0.46 : 1), w = [0, 1].map((l) => { const x = town.houses.filter((h) => h.line === l).map((h) => h.x); return [Math.min(...x) - 14 * S * 0.35, Math.max(...x)]; }), runs = [[1.5, 2.2], [4.1, 2.9]]; let shown = false;
        runs.forEach(([t0, T], l) => { const q = (ov - t0) / T; if (q < 0 || q > 1.5) return; if (l === 0 && !songOn) { songOn = true; sound.song(); } if (swept < l) { swept = l; sound.pass(); for (const h of town.houses) if (h.line === l) town.light(h, t + clamp((h.x - w[l][0]) / (w[l][1] - w[l][0]), 0, 1) * T + 0.05 + h.seed * 0.12); } shown = true; const x = w[l][0] + (w[l][1] - w[l][0]) * q, z = l ? zB : zA; team.root.position.set(x, 9 + S * 0.8 + Math.max(0, q - 0.75) * 55 * S * 0.4, z + Math.sin(q * 5) * 4 - 2); team.root.rotation.set(-0.08 - Math.max(0, q - 0.75) * 0.7, Math.PI / 2, 0.16 * Math.cos(q * 5), "YXZ"); team.grow(S * 0.62); for (let i = 0; i < 14; i++) dust.emit(x + rand(-1.5, 0) * S, team.root.position.y + rand(0, 1) * S, team.root.position.z + rand(-0.6, 0.6) * S, rand(-4, 1) * S, rand(-1.6, 1.4) * S, rand(-1.4, 1.4) * S, rand(0.12, 0.42) * S, rand(0.6, 1.8), 3.2, 1.9, 0.8, -1, 0.4 * S, 0.35); });
        team.root.visible = shown; if (ov > 7.2 && !done) { finish(); nextBoom = t + 0.2; }
        if (ov > 1.5) for (let i = 0; i < 3; i++) { const h = town.houses[Math.floor(rand(0, town.houses.length))]; if (h.at < t) dust.emit(h.x + rand(-1.5, 1.5), h.y + rand(3, 5), h.z + rand(-1.5, 1.5), 0, rand(0.3, 1.4), 0, (farO / 180) * rand(1, 2.7), rand(0.25, 0.7), 2.6, 1.9, 1.1, -0.9); }
        if (done && !gone && t > nextBoom && ov < 24) { nextBoom = t + rand(0.35, 0.9); shell(a.set(rand(-135, 135), rand(18, 42), rand(zA - 75, zB + 20)).clone(), tall ? 7.5 : 4); sound.boom(); }
      } else team.root.visible = false;
    }

    if (gone && !still) {
      dive = Math.min(1.2, dive + (dt * quick) / 2.35); const k = Math.min(1, dive), xz = smooth(0, 0.7, k), y = mouth.y - 11.2; camera.position.set(diveFrom.x + (mouth.x - diveFrom.x) * xz, diveFrom.y + (y - diveFrom.y) * Math.pow(k, 3.1), diveFrom.z + (mouth.z - diveFrom.z) * xz); aimAt.set(mouth.x, mouth.y - 12, mouth.z); const n = smooth(0.12, 0.62, k); b.copy(Y).multiplyScalar(1 - n).addScaledVector(flat, n).normalize(); lookQ(camera.position, aimAt, b, quat); camera.quaternion.copy(diveQ).slerp(quat, smooth(0, 0.5, k)); camera.fov = diveFov + (tall ? 74 - diveFov : 66 - diveFov) * smooth(0, 0.6, k); snow.u.uA.value = 1 - smooth(0.8, 0.9, k); mist *= 1 - smooth(0, 0.3, k); world.uFog.value = Math.min(0.0052, 0.26 / Math.max(50, camera.position.y * 1.35)); clouds.opacity(0); sound.air(0.3 + k * 0.7);
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); world.uMist.value = mist; haze.density = mist * mist * 0.13; if (dt > 0) vel.copy(camera.position).sub(before).divideScalar(dt); if (vel.length() > 260) vel.setLength(0.01); snow.u.uV.value.lerp(vel, 0.25); snow.root.visible = !still;

    if (veil.visible) { veil.material.uniforms.uK.value = 1 - smooth(0, 0.8, t); if (t > 0.8) veil.visible = false; }

    // presents on their way down
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.k = Math.min(1, d.k + dt / d.T); const q = d.g.position, k = d.k; q.lerpVectors(d.from, d.to, k); q.y += d.arc * 4 * k * (1 - k) * 0.6; d.g.rotation.x += d.spin.x * dt; d.g.rotation.y += d.spin.y * dt; d.g.scale.setScalar((1 + 0.9 * Math.sin(k * Math.PI)) * (d.h ? 1 - smooth(0.94, 1, k) * 0.75 : 1)); for (let j = 0; j < 3; j++) dust.emit(q.x + rand(-0.3, 0.3), q.y + rand(-0.3, 0.3), q.z + rand(-0.3, 0.3), rand(-0.8, 0.8), rand(-0.6, 0.8), rand(-0.8, 0.8), rand(0.14, 0.4), rand(0.4, 1), 3.2, 1.8, 0.75, -1, 0.6, 0.3);
      if (k >= 1) { scene.remove(d.g); d.g.traverse((m) => { const g = (m as THREE.Mesh).material as THREE.Material | undefined; g?.dispose(); }); drops.splice(i, 1); if (d.h && d.h.at >= DARK && hits < NEED) wake(d.h); else if (d.h) thrown--; else { sound.miss(); for (let j = 0; j < 40; j++) { const z = rand(0, 6.283), v = rand(1, 6); dust.emit(d.to.x, d.to.y + 0.3, d.to.z, Math.cos(z) * v, rand(2, 7), Math.sin(z) * v, rand(0.4, 1.3), rand(0.5, 1), 0.62, 0.68, 0.95, 0.75, 9, 0.3); } } }
    }

    // stars
    for (const w of wishes) {
      if (!w.h || w.k <= 0) { if (!w.h || w.out) { w.h = t > (still ? 0.1 : 1.2) ? choose() : null; w.out = false; w.k = w.h ? 0.001 : 0; } }
      if (!w.h) { w.sp.visible = w.beam.visible = false; continue; } if (!still && !w.out && (along(w.h) < 15 || along(w.h) > 150)) w.out = true; w.k = clamp(w.k + (w.out ? -dt * 5 : dt * 2.4), 0, 1); town.top(w.h, b); const d = b.distanceTo(camera.position), hot = ptr.mouse && px(w.sp.position) < 54 ? 1 : 0; w.hot += (hot - w.hot) * (1 - Math.exp(-dt * 14)); const e = w.k < 1 && !w.out ? 1 + 0.5 * Math.sin(w.k * Math.PI) : 1, lift = Math.max(2.6, d * 0.045); w.sp.position.set(b.x, b.y + lift + (still ? 0 : Math.sin(t * 3 + b.x) * 0.25), b.z); w.sp.scale.setScalar((1.3 + d * (tall ? 0.092 : 0.066)) * w.k * e * (1 + w.hot * 0.35)); w.sp.material.rotation = still ? 0 : Math.sin(t * 2 + b.z) * 0.14; w.sp.visible = w.beam.visible = w.k > 0; w.beam.position.copy(b); w.beam.scale.set(1 + d * 0.008, lift, 1 + d * 0.008); w.beam.material.uniforms.uK.value = w.k * (1 + w.hot);
    }

    team.update(t, dt, still); dust.update(dt); town.gather(renderer, t); composer.render(dt);
    frames++; if (frames > 50 && real < 0.2) { slow += (real - slow) * 0.05; if (frames % 60 === 0 && slow > 0.0245 && quality > 0.56) { quality *= 0.84; slow = 0.016; fresh = true; } } // a slower device gets fewer pixels rather than fewer frames
  };
  const size = () => {
    W = root.clientWidth || 1; H = root.clientHeight || 1; tall = W / H < 0.8; overFov = tall ? 46 : 40; camera.aspect = W / H; ratio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75) * quality; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H); overlook(); const f = (H * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(27))); dust.u.uPx.value = snow.u.uPx.value = town.smokeUniforms.uPx.value = f;
  };
  size(); let wait = 0; const ro = new ResizeObserver(() => { window.clearTimeout(wait); wait = window.setTimeout(() => { fresh = true; }, 120); }); ro.observe(root);
  /** start playing: at once, or when the first half hands over */
  const begin = () => { label(); say(); root.addEventListener("pointerdown", onDown); root.addEventListener("pointermove", onMove); root.addEventListener("keydown", onKey); o.sound.addEventListener("click", onSound); sound.wake(); for (const e of FIRST) window.addEventListener(e, sound.wake, true); last = performance.now(); frame(last); }; // sound plays at once where the browser allows it, otherwise from the very first click, tap or key
  shaft.visible = true; if (music) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); shaft.visible = false;
  if (music) composer.render(0); else raf = requestAnimationFrame(begin);

  return {
    begin,
    /** down the nearest chimney. Returns how long it takes, in milliseconds; a click on the way hurries it up */
    leave() { if (still) return 0; if (!gone) { startDive(); gone = true; sound.leave(); } return 2500; },
    get arrived() { return dive >= 1; },
    stop() {
      for (const e of FIRST) window.removeEventListener(e, sound.wake, true);
      cancelAnimationFrame(raf); window.clearTimeout(wait); ro.disconnect(); root.removeEventListener("pointerdown", onDown); root.removeEventListener("pointermove", onMove); root.removeEventListener("keydown", onKey); o.sound.removeEventListener("click", onSound); sound.dispose();
      scene.traverse((m) => { const q = m as THREE.Mesh; q.geometry?.dispose?.(); const z = q.material; if (Array.isArray(z)) z.forEach((x) => x.dispose()); else z?.dispose?.(); }); town.dispose(); clouds.dispose(); starMap.dispose(); glow.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
