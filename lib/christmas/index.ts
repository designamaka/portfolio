// The Christmas greeting: a snowy clearing you stand in. Every snowball that hits the tree lights a
// fifth of it and one bulb on the string; the fifth sets off the song, the sleigh, the words and the fireworks.
// Then the cabin door opens. Entering the portfolio walks you across the snow and in through that door.
// Loaded only while the greeting is on screen.
// With `next` it is the first half of a longer greeting: three snowballs light the tree, the song begins, Santa lands
// beside it and takes you up through the cloud, where the flight carries on with the same song.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { dropBallCache, lensSplat, makeBall, makeSnowman } from "./actors";
import type { Band } from "../flight/sound";
import { makeTeam } from "../flight/team";
import { settled } from "../flight/util";
import { makeSleigh } from "./sleigh";
import { makeSound } from "./sound";
import { makeTree, TREE_H, treeRadius } from "./tree";
import { makeWords } from "./words";
import { cabinFloor, clamp, FOG, glowTexture, groundAt, makeCabin, makeForest, makeGround, makeSky, makeSnowfall, MOON, rand, smooth, snowUniforms } from "./world";

export type ChristmasOptions = {
  root: HTMLElement; canvas: HTMLCanvasElement; splats: HTMLElement;
  hint: HTMLElement; step: HTMLElement; bulbs: HTMLElement; status: HTMLElement; sound: HTMLButtonElement; reduced: boolean;
  next?: { /** one band for both halves, so the song never stops */ music: Band; state(): "wait" | "ready" | "none"; go(): void };
};
const FIRST = ["pointerdown", "touchend", "click", "keydown"] as const;
type Hit = { kind: "tree" | "star" | "words" | "snowman" | "pine" | "cabin" | "ground" | "sky" | "santa"; at: THREE.Vector3; part?: number };
type Flight = { mesh: THREE.Mesh; v: THREE.Vector3; left: number; power: number; hit: Hit | null; spin: THREE.Vector3 };

const G = 8.5, THROWS = 5, SMALL = 0.2, BIG = 0.58;

export async function startChristmas(o: ChristmasOptions) {
  const { root, canvas, reduced: still, next } = o, HITS = next ? 3 : THROWS;
  const small = Math.min(window.innerWidth, window.innerHeight) < 620;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const family = getComputedStyle(document.body).fontFamily;
  const script = getComputedStyle(root).getPropertyValue("--font-xmas") || family;
  await document.fonts.load(`400 100px ${script}`, "Merry Christmas").catch(() => {});

  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(FOG, 0.0215);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 900); scene.add(camera);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.6, 0.95);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  // ---------- light
  const moon = new THREE.DirectionalLight("#a9c4ff", 1.75); moon.position.copy(MOON).multiplyScalar(42); moon.castShadow = true;
  moon.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 15, bottom: -13, near: 4, far: 80 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.05; moon.shadow.radius = 4;
  const air = new THREE.HemisphereLight("#5f83dc", "#22336b", 0.5), front = new THREE.DirectionalLight("#9db4f5", 0.5); front.position.set(-5, 6, 12);
  const lens = new THREE.PointLight("#e4ebff", 3.2, 3.4, 2); lens.position.set(-0.35, 0.45, 0.1); camera.add(lens);
  scene.add(moon, air, front);

  // ---------- the place
  const glow = glowTexture(), sky = makeSky(), ground = makeGround(), forest = makeForest(small, next ? (x, z) => x > 3 && Math.abs(z + 4.4 - (x - 9) * 0.1) < 2.5 : undefined), cabin = makeCabin(glow), fall = makeSnowfall(small ? 1500 : 3400);
  const tree = makeTree(glow, small); tree.group.position.y = groundAt(0, 0) - 0.12; tree.presents.forEach((p) => { p.position.y = groundAt(p.position.x, p.position.z) - tree.group.position.y - 0.05; });
  const snowman = makeSnowman(), sleigh = makeSleigh(glow), held = makeBall(), words = makeWords(next ? 60 : small ? 13000 : 25000), team = next ? makeTeam(glow) : null; words.pts.visible = !next; // with a flight to come, the words are saved for the end of it
  scene.add(held, sleigh.root, sky.mesh, ground.mesh, forest.group, cabin.group, tree.group, snowman.root, words.pts, fall.pts);
  // a soft shadow under the ball in your hands
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: "#02040f", transparent: true, depthWrite: false, opacity: 0, fog: false })); shade.renderOrder = 1; scene.add(shade);

  // something for the baubles to reflect
  const pm = new THREE.PMREMGenerator(renderer), mini = new THREE.Scene(); mini.background = new THREE.Color("#0a1230");
  for (const [x, y, z, s, c, k] of [[4, 5, 3, 2, "#9fc0ff", 9], [-5, 1, 4, 1.4, "#ffb060", 14], [0, -6, 0, 9, "#6f86c8", 0.7], [3, 0, -5, 1, "#ff9a44", 12], [-2, 6, -2, 1.2, "#48e0a0", 4]] as [number, number, number, number, string, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); mini.add(m); }
  const env = pm.fromScene(mini, 0.03).texture; pm.dispose();
  tree.group.traverse((m) => { const s = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (s?.isMeshStandardMaterial && s.metalness > 0.5) s.envMap = env; });

  if (team) { team.metals.forEach((m, i) => { m.envMap = env; m.envMapIntensity = i ? 0.5 : 1; }); scene.add(team.root); cabin.group.traverse((m) => { const s = (m as THREE.Mesh).material as THREE.Material | undefined; if (s?.customProgramCacheKey?.().startsWith("snow-")) m.receiveShadow = false; }); }

  // ---------- loose snow and sparks
  const MAX = small ? 1300 : 2600, pp = new Float32Array(MAX * 3), pc = new Float32Array(MAX * 4), ps = new Float32Array(MAX), pv = new Float32Array(MAX * 3), pl = new Float32Array(MAX), pm2 = new Float32Array(MAX), pg = new Float32Array(MAX), pd = new Float32Array(MAX), base = new Float32Array(MAX * 4);
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute("aC", new THREE.BufferAttribute(pc, 4)); pgeo.setAttribute("aS", new THREE.BufferAttribute(ps, 1));
  const pu = { uPx: { value: 1 } };
  const puffs = new THREE.Points(pgeo, new THREE.ShaderMaterial({
    uniforms: pu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "attribute vec4 aC; attribute float aS; uniform float uPx; varying vec4 vC; void main(){ vC=aC; vec4 m=viewMatrix*vec4(position,1.); gl_PointSize=min(aS*uPx/max(.15,-m.z),uPx*.22); gl_Position=projectionMatrix*m; }",
    // a negative alpha means light rather than snow: it adds to what is behind it
    fragmentShader: "varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,r); a*=a; float k=abs(vC.a)*a; if(k<.004) discard; gl_FragColor=vec4(vC.rgb*k, vC.a<0.?0.:k); }",
  }));
  puffs.frustumCulled = false; puffs.renderOrder = 10; scene.add(puffs);
  let cursor = 0;
  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, r: number, g: number, b: number, a: number, grav = 1, drag = 0.4) => {
    const i = cursor; cursor = (cursor + 1) % MAX; pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z; pv[i * 3] = vx; pv[i * 3 + 1] = vy; pv[i * 3 + 2] = vz; ps[i] = size; pl[i] = 0; pm2[i] = life; pg[i] = grav; pd[i] = drag; base[i * 4] = r; base[i * 4 + 1] = g; base[i * 4 + 2] = b; base[i * 4 + 3] = a;
  };
  const burst = (p: THREE.Vector3, power: number, n = 60) => {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.283), e = rand(-0.4, 1.4), s = rand(0.4, 3.4) * (0.6 + power * 0.7); emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 0.7, Math.sin(a) * Math.cos(e) * s + 0.9, rand(0.03, 0.09), rand(0.5, 1.2), 0.86, 0.92, 1.05, rand(0.75, 1), 0.75, 0.25); }
    for (let i = 0; i < n / 5; i++) emit(p.x + rand(-0.1, 0.1), p.y + rand(-0.1, 0.1), p.z + 0.1, rand(-0.7, 0.7), rand(-0.1, 0.8), rand(0, 0.8), rand(0.5, 1.1) * (0.5 + power * 0.6), rand(0.6, 1.3), 0.6, 0.7, 0.95, 0.3, 0.05, 0.12);
  };
  const sparkle = (p: THREE.Vector3, n: number, s = 1) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), e = rand(-1, 1.5), v = rand(0.3, 2.6) * s; emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 0.5, Math.sin(a) * Math.cos(e) * v, rand(0.05, 0.12), rand(0.6, 1.6), 3, 1.6, 0.55, -1, 0.25, 0.3); } };
  const avalanche = (x: number, y: number, z: number, r: number, h: number, n: number) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), k = Math.random(), q = r * (1 - k * 0.8) * rand(0.6, 1.05); emit(x + Math.cos(a) * q, y + k * h, z + Math.sin(a) * q, Math.cos(a) * rand(0, 0.6), rand(-0.6, 0.3), Math.sin(a) * rand(0, 0.6), i % 5 ? rand(0.04, 0.11) : rand(0.5, 1.1), rand(0.9, 1.9), 0.8, 0.88, 1.05, i % 5 ? 0.95 : 0.22, i % 5 ? 0.62 : 0.2, 0.3); } };
  const shell = (x: number, y: number, z: number, c: [number, number, number]) => { const n = small ? 90 : 190, s = rand(4.4, 6); for (let i = 0; i < n; i++) { const u = rand(-1, 1), a = rand(0, 6.283), q = Math.sqrt(1 - u * u), v = s * rand(0.86, 1.06); emit(x, y, z, Math.cos(a) * q * v, u * v, Math.sin(a) * q * v, rand(0.15, 0.27), rand(1.4, 2.5), c[0], c[1], c[2], -1, 0.13, 0.22); } emit(x, y, z, 0, 0, 0, 7, 0.45, c[0] * 0.14, c[1] * 0.14, c[2] * 0.14, -0.7, 0, 1); };

  // ---------- framing
  const parked = new THREE.Vector3(); let teamScale = 0.5, santa = -1; // seconds since he came in to land
  const eye = new THREE.Vector3(0, groundAt(0, 14.6) + 2.9, 14.6), look = new THREE.Vector3(0, 2.35, 0);
  let W = 1, H = 1, ratio = 1, wide = true, first = true, quality = 1, t = 0;
  const frameUp = () => {
    const r = root.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const aspect = W / H; wide = aspect > 0.95;
    ratio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75) * quality;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H);
    camera.aspect = aspect; camera.fov = wide ? (aspect < 1.35 ? 52 : 46) : 60; camera.updateProjectionMatrix();
    const px = (H * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); words.u.uPx.value = fall.u.uPx.value = pu.uPx.value = forest.lights.uPx.value = px;
    look.y = wide ? (H < 860 ? 2.0 : 2.1) : 1.35;
    // where the words hang in the sky, measured from the resting view
    const cam = camera.clone(); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld();
    const z = -5, yc = wide ? 0.7 : 0.72, d = new THREE.Vector3(0, yc, 0.5).unproject(cam).sub(eye).normalize(), k = (z - eye.z) / d.z, c = d.multiplyScalar(k).add(eye);
    const e = new THREE.Vector3(1, yc, 0.5).unproject(cam).sub(eye).normalize(), half = (e.multiplyScalar((z - eye.z) / e.z).add(eye)).x, tall = (half / aspect) * 2;
    // on a wide screen the gift tag hangs on the right, so the words stop short of it
    const room4 = W >= 768 && H > 560 ? Math.min(0.6, ((W - 228) / W) * 2 - 1 - 0.05) : 0.6;
    words.layout(wide ? ["Merry Christmas"] : ["Merry", "Christmas"], script, wide ? -half * 0.035 : 0, c.y, z, half * 2 * (wide ? room4 : 0.88), tall * (wide ? 0.25 : 0.25), first, t, still);
    const sx = wide ? clamp(half * 0.36, 2.9, 4.3) : 1.72, sz = wide ? 2.9 : 3.3; snowman.root.position.set(sx, groundAt(sx, sz) - 0.1, sz); snowman.root.rotation.y = -Math.atan2(sx, eye.z - sz) * 0.9; snowman.root.scale.setScalar(wide ? 1.02 : 0.82);
    // the moon hangs beside the words on a wide screen and above them on a phone
    (sky.u.uEye.value as THREE.Matrix3).setFromMatrix4(cam.matrixWorldInverse); (sky.u.uMoon.value as THREE.Vector3).set(wide ? -0.84 : -0.64, wide ? 0.72 : 0.9, 0.5).unproject(cam).sub(eye).normalize();
    // on a phone the cabin stands closer in, so its door can be seen
    const cx = wide ? -9.4 : -4.9, cz = wide ? -9.6 : -8.4; cabin.group.position.set(cx, groundAt(cx, cz) - 0.12, cz); cabin.group.rotation.y = wide ? 0.52 : 0.3; cabinFloor.value.set(cx, cz, Math.cos(cabin.group.rotation.y), Math.sin(cabin.group.rotation.y)); cabin.group.updateMatrixWorld();
    if (team) { teamScale = wide ? 0.5 : 0.36; parked.set(wide ? 9.2 : 4.1, 0, wide ? -4.4 : -4); parked.y = groundAt(parked.x, parked.z); if (santa < 0) { team.grow(teamScale); team.root.position.set(0, -400, 0); } }
    renderer.shadowMap.needsUpdate = true; first = false;
  };

  // ---------- where are you pointing?
  const ptr = { x: 0, y: 0, px: 0, py: 0, down: false, seen: false }, ray = new THREE.Raycaster(), p = new THREE.Vector3();
  const target = (nx: number, ny: number): Hit => {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera); const { origin, direction } = ray.ray, men = snowman.parts(), ty = tree.group.position.y, cb = cabin.group.position; let prev = origin.z; 
    for (let s = 1.6; s < 62; s += s < 20 ? 0.09 : 0.22) {
      p.copy(origin).addScaledVector(direction, s);
      for (let i = 0; i < men.length; i++) if (p.distanceTo(men[i].c) < men[i].r) return { kind: "snowman", at: p.clone(), part: i };
      const y = p.y - ty, r = Math.hypot(p.x, p.z);
      if (y > TREE_H - 0.2 && y < TREE_H + 0.75 && r < 0.55) return { kind: "star", at: p.clone() };
      if (y > 0.05 && y < TREE_H && r < treeRadius(Math.max(y, 0.35)) + 0.55) return { kind: "tree", at: p.clone() };
      if (!next && prev > words.z && p.z <= words.z && words.letterAt(p.x, p.y, 0.16) >= 0) return { kind: "words", at: p.clone() };
      prev = p.z;
      if (santa > 2 && Math.abs(p.z - parked.z) < 0.8 && p.x < parked.x + 1.5 * teamScale && p.x > parked.x - 11.5 * teamScale && p.y < parked.y + (p.x > parked.x - 2 * teamScale ? 3.2 : 1.9) * teamScale) return { kind: "santa", at: p.clone() };
      if (Math.abs(p.x - cb.x) < 2.6 && Math.abs(p.z - cb.z) < 2.4 && p.y < cb.y + 3.9 - Math.abs(p.x - cb.x) * 0.5) return { kind: "cabin", at: p.clone() };
      if (r > 9) for (const [x, z, h] of forest.spots) { const q = p.y - groundAt(x, z); if (q > 0 && q < h && Math.hypot(p.x - x, p.z - z) < 0.3 * h * (1 - q / h) + 0.1) return { kind: "pine", at: p.clone(), part: forest.spots.findIndex((f) => f[0] === x && f[1] === z) }; }
      if (p.y < ground.at(p.x, p.z)) return { kind: "ground", at: p.clone() };
    }
    return { kind: "sky", at: origin.clone().addScaledVector(direction, 30) };
  };

  // ---------- throwing
  const flights: Flight[] = [], todo: { at: number; fn: () => void }[] = [], after = (s: number, fn: () => void) => todo.push({ at: t + s, fn });
  let hits = 0, kick = 0, kickV = 0, roll = 0, rollV = 0, party = false, aurora = 1, sweep = { on: false, k: 0 }, gone = false, cross = 0, grown = 1, size = SMALL, onSnow = false, demo = true, open = false, ajar = 0, walk = 0, quick = 1, rolled = false;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const say = () => {
    const left = HITS - hits, act = touch ? "Tap" : "Click";
    const head = party || left <= 0 ? "The tree is lit" : "Light the tree";
    const step = open ? "Come on in" : next && !party && size > 0.3 ? "Now throw it at the tree" : next && hits === 1 && !rolled ? "Roll it through the snow for a bigger one" : party || left <= 0 ? (next ? "Here comes Santa" : "Merry Christmas") : hits === 0 ? `${act} the tree to throw a snowball` : left === 1 ? "One more throw" : `${left} more throws`;
    const swap = (el: HTMLElement, text: string) => { if (el.textContent === text) return; el.textContent = text; if (!still) el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" }); };
    swap(o.hint, head); swap(o.step, step); o.bulbs.querySelectorAll("[data-b]").forEach((b, i) => b.toggleAttribute("data-on", i < hits));
  };
  /** let go of the ball: a new small one takes its place */
  const send = (v: THREE.Vector3, left: number, power: number, hit: Hit | null) => {
    const mesh = makeBall(); mesh.position.copy(held.position); mesh.scale.setScalar(size); mesh.quaternion.copy(held.quaternion); scene.add(mesh);
    flights.push({ mesh, v, left, power, hit, spin: new THREE.Vector3(rand(-7, 7), rand(-7, 7), 0) }); grown = 0; size = SMALL; goals.length = 0;
  };
  /** rolled right up to the tree */
  const bump = () => { const at = new THREE.Vector3(held.position.x * 0.45, tree.group.position.y + 1.5 + size, held.position.z * 0.45), T = 0.3, v = at.clone().sub(held.position).divideScalar(T); v.y += 0.5 * G * T; sound.whoosh(0.5); send(v, T, strength(), { kind: "tree", at }); };
  const strength = () => clamp(0.25 + ((size - SMALL) / (BIG - SMALL)) * 0.75, 0.25, 1);
  const goals: THREE.Vector3[] = []; // where on the snow the ball has been sent, in order
  const throwBall = () => {
    const power = strength(), hit = target(ptr.x, ptr.y), from = held.position.clone();
    const dist = from.distanceTo(hit.at), T = clamp(dist / 21, 0.26, 1.2), v = hit.at.clone().sub(from).divideScalar(T); v.y += 0.5 * G * T;
    send(v, T, power, hit); sound.whoosh(power); rollV += rand(-0.06, 0.06); kickV -= 0.05 + power * 0.1;
  };
  const strikeBack = () => { if (cross > 0) return; cross = 1; sound.grin(); after(0.55, () => snowman.windUp()); };
  const land = (f: Flight) => {
    const { hit, power } = f, at = f.mesh.position; if (!hit) return trip ? undefined : inYourFace();
    if (hit.kind === "sky") return;
    burst(at, power, hit.kind === "words" ? 24 : small ? 40 : 64); const near = clamp(1.25 - at.distanceTo(camera.position) / 34, 0.3, 1); sound.thump(power, near);
    if (hit.kind === "tree" || hit.kind === "star") {
      const l = at.clone().sub(tree.group.position); tree.shake((at.x > 0 ? -1 : 1) * (0.35 + power * 0.5)); avalanche(0, tree.group.position.y + 0.8, 0, 1.9, 4, small ? 70 : 130); sparkle(at, 20 + Math.round(power * 40), 1 + power * 0.6); sound.tree(power); kickV += power * 0.35;
      if (hits < HITS) {
        hits += 1; tree.ignite(l, 1 / HITS + 0.001, t); sound.bulb(hits); say(); next?.music.bulb(hits); // one rising bell for each bulb; the song waits for the last
        if (hits === HITS) finale(); else o.status.textContent = `${hits} of ${HITS} bulbs lit`;
      }
    } else if (hit.kind === "words") { words.blast(at.x, at.y, 1.0 + 1.25 * power, 3.6 + 4.4 * power, t); sound.scatter(); sparkle(at, 12, 1.4); }
    else if (hit.kind === "snowman") { snowman.hit(hit.part ?? 1, Math.sign(at.x - snowman.root.position.x), power); if (hit.part === 0) sound.pop(); strikeBack(); }
    else if (hit.kind === "santa") { team?.throwOne(); sound.santa(); sparkle(at, 26, 1.6); }
    else if (hit.kind === "pine") { const s = forest.spots[hit.part ?? 0]; if (s) avalanche(s[0], groundAt(s[0], s[1]) + 0.5, s[1], s[2] * 0.3, s[2] * 0.75, 90); sound.chime(); }
    else if (hit.kind === "cabin") { avalanche(cabin.group.position.x, cabin.group.position.y + 2.4, cabin.group.position.z + 1.6, 1.9, 1.2, 60); sound.chime(); }
    else ground.dent(at.x, at.z, 0.2 + power * 0.26, 0.13 + power * 0.17);
  };
  const inYourFace = () => { cross = 0; const s = Math.min(W, H) * rand(0.72, 0.92); lensSplat(o.splats, W * rand(0.4, 0.6), H * rand(0.36, 0.52), s, still); sound.splat(); if (!still) { kickV += 1.5; rollV += rand(-1, 1) * 0.9; } o.status.textContent = "The snowman got you back"; };

  /** the tree is lit: the song begins, Santa comes down for you, and off you go */
  const ride = () => {
    o.status.textContent = "You lit the tree. Here comes Santa"; next!.music.sing();
    after(0.25, () => { tree.lightStar(); sound.star(); sparkle(tree.starPos.clone().add(tree.group.position), 90, 1.7); });
    const cols: [number, number, number][] = [[3.2, 1.7, 0.6], [3, 0.5, 0.4], [0.7, 1.9, 3.1], [0.6, 2.7, 1.3], [2.8, 2.6, 2.4]], half = wide ? 7 : 2.6;
    if (!still) for (let i = 0; i < 8; i++) after(0.8 + i * 0.5 + rand(0, 0.25), () => { if (trip) return; shell(rand(-half, half), rand(7, 12), rand(-15, -9), cols[i % cols.length]); sound.boom(); });
    after(still ? 0.1 : 1.1, () => { santa = 0; sound.santa(); });
    const off = () => {
      if (gone) return; const s = next!.state(); if (s === "wait") { after(0.2, off); return; }
      if (s === "none") { open = true; root.dataset.open = "1"; sound.door(); say(); return; } // no flight to be had: the cabin is open
      trip = still ? "" : "up"; quick = 1; if (still) { away(); return; } ptr.down = byHand = false; root.dataset.trip = "1"; sound.santa(); next!.music.rush(UP);
    };
    after(still ? 3 : 4.3, off);
  };
  /** the cloud is at its thickest: over to the flight */
  const away = () => { cancelAnimationFrame(raf); unlisten(); next!.go(); composer.dispose(); window.setTimeout(() => sound.dispose(), 1200); };

  const finale = () => {
    party = true; if (next) { ride(); return; } o.status.textContent = "You lit the tree. Merry Christmas!"; root.dataset.party = "1";
    after(0.25, () => { tree.lightStar(); sound.star(); sparkle(tree.starPos.clone().add(tree.group.position), 90, 1.7); });
    after(0.6, () => { if (!still) words.pop(t); for (const b of words.boxes) sparkle(tmp.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, words.z + 1), 9, 2.2); sound.scatter(); });
    after(1.7, () => { sweep = { on: true, k: 0 }; sleigh.root.visible = !still; sound.santa(); });
    sound.song(); after(still ? 1.5 : 10.4, () => { if (gone) return; open = true; root.dataset.open = "1"; sound.door(); say(); o.status.textContent = "The cabin door is open, come on in"; });
    const cols: [number, number, number][] = [[3.2, 1.7, 0.6], [3, 0.5, 0.4], [0.7, 1.9, 3.1], [0.6, 2.7, 1.3], [2.8, 2.6, 2.4]];
    const half = Math.abs(words.boxes[0]?.x0 ?? 6) * 1.25;
    if (!still) for (let i = 0; i < 13; i++) after(2.2 + i * 0.58 + rand(0, 0.3), () => { shell(rand(-half, half), rand(6.5, 12), rand(-15, -9), cols[i % cols.length]); sound.boom(); });
  };

  // ---------- input
  const place = (e: PointerEvent) => { const r = root.getBoundingClientRect(); ptr.px = e.clientX - r.left; ptr.py = e.clientY - r.top; ptr.x = (ptr.px / W) * 2 - 1; ptr.y = 1 - (ptr.py / H) * 2; ptr.seen = true; };
  const grab = () => { ptr.down = true; demo = false; sound.wake(); };
  const letGo = () => { if (!ptr.down) return; ptr.down = false;
    // on the snow, a click sends the ball rolling there; anywhere else, it throws
    const hit = target(ptr.x, ptr.y);
    if (nearSnow(hit)) { if (tapped < 0.3) goals.push(hit.at.clone()); } else throwBall(); };
  const nearSnow = (h: Hit) => h.kind === "ground" && h.at.z > 1.4;
  let byHand = false, overUi = false, keys = false, tapped = 0;
  const onDown = (e: PointerEvent) => { if (gone || trip) { quick = gone ? 4 : 2.5; return; } if ((e.pointerType === "mouse" && e.button !== 0) || (e.target as HTMLElement).closest("button")) return; place(e); byHand = true; keys = false; tapped = 0; grab(); try { root.setPointerCapture(e.pointerId); } catch {} };
  const onMove = (e: PointerEvent) => { place(e); overUi = !ptr.down && !!(e.target as HTMLElement).closest("button"); canvas.style.cursor = !ptr.down && ["tree", "star"].includes(target(ptr.x, ptr.y).kind) ? "pointer" : ""; };
  const onUp = (e: PointerEvent) => { if (!byHand) return; byHand = false; place(e); letGo(); };
  const onCancel = () => { byHand = false; ptr.down = false; };
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== canvas || gone || trip) return; const s = 0.05, from = (v: THREE.Vector3) => { v.project(camera); ptr.x = v.x; ptr.y = v.y; };
    // the arrows push the ball from where it lies, and space or Enter throws it at the tree
    if (!e.repeat && e.key.startsWith("Arrow") && !keys) from(p.copy(held.position));
    if (e.key === "ArrowLeft") ptr.x -= s; else if (e.key === "ArrowRight") ptr.x += s; else if (e.key === "ArrowUp") ptr.y += s; else if (e.key === "ArrowDown") ptr.y -= s; else if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (e.repeat) return; grab(); ptr.down = keys = false; from(p.copy(tree.group.position).setY(tree.group.position.y + 2.6)); throwBall(); return; } else return;
    goals.length = 0;
    ptr.x = clamp(ptr.x, -0.96, 0.96); ptr.y = clamp(ptr.y, -0.9, 0.94); ptr.px = ((ptr.x + 1) / 2) * W; ptr.py = ((1 - ptr.y) / 2) * H; ptr.seen = keys = true; demo = false; e.preventDefault();
  };
  let woke = -9e9; const wakeAll = (e?: Event) => { if (e && next && !next.music.live) woke = performance.now(); sound.wake(); next?.music.wake(); };
  const sound = makeSound(), label = () => { const text = sound.muted ? "Sound off" : next && !next.music.live ? (touch ? "Tap for sound" : "Click for sound") : "Sound on"; if (o.sound.textContent !== text) o.sound.textContent = text; o.sound.setAttribute("aria-pressed", String(!sound.muted)); }, onSound = () => { if (!sound.muted && performance.now() - woke < 800) return; /* this very click started the sound */ sound.toggle(); if (next && next.music.muted !== sound.muted) next.music.toggle(); label(); };

  /** the ball in your hands: it rolls where you point at the snow and is lifted when you point above it */
  const want = new THREE.Vector3(), axis = new THREE.Vector3(), turn = new THREE.Quaternion(), before = new THREE.Vector3(), rest = () => new THREE.Vector3(wide ? -3.7 : -1.05, 0, wide ? 5.9 : 5.9);
  held.position.copy(rest()).setY(groundAt(rest().x, rest().z) + SMALL); let lastSay = 0;
  const placeHeld = (dt: number) => {
    grown = Math.min(1, grown + dt * 3.4); tapped += dt; onSnow = false; let pull = 13;
    if (demo) {
      // a small ball rolls in and stops where the trail begins
      const k = still ? 1 : smooth(2.6, 4.6, t), e = rest(), from = e.x - (wide ? 3 : 1.6); if (t < 2.6 && !still) held.position.set(from, groundAt(from, e.z) + size * 0.72, e.z); want.set(from + (e.x - from) * k, 0, e.z); onSnow = true; pull = 30; if (k >= 1) demo = false;
    } else if (goals.length && !ptr.down) {
      want.copy(goals[0]); onSnow = true; pull = 5.5; if (Math.hypot(held.position.x - want.x, held.position.z - want.z) < 0.16 + size * 0.5) goals.shift();
    } else if (ptr.seen && (ptr.down || keys)) {
      const hit = target(ptr.x, ptr.y); const low = held.position.y - groundAt(held.position.x, held.position.z) < size * 1.2 + 0.08;
      if (nearSnow(hit)) { want.copy(hit.at); onSnow = true; }
      // pointing at the tree while it rolls: it keeps rolling, right into it
      else if (hit.kind === "tree" && low && grown >= 1 && size > 0.3) { const a = Math.atan2(held.position.x, held.position.z); want.set(Math.sin(a) * 2, 0, Math.cos(a) * 2); onSnow = true; pull = 7; } else { ray.setFromCamera(new THREE.Vector2(ptr.x, clamp(ptr.y - 0.1 - size * (wide ? 0.62 : 0.36), -0.9, 1)), camera); want.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 6.4); }
    } else { want.copy(held.position); if (grown < 1 || held.position.z < 1.4) { want.copy(rest()); held.position.copy(want); } onSnow = true; }
    if (onSnow) want.y = groundAt(want.x, want.z) + size * 0.72;
    before.copy(held.position); { const k = 1 - Math.exp(-dt * pull * (1 - size * 0.6)), d = held.position.distanceTo(want); held.position.lerp(want, onSnow && d * k > dt * 11 && !still ? (dt * 11) / d : k); }
    const dx = held.position.x - before.x, dz = held.position.z - before.z, far = Math.hypot(dx, dz), low = held.position.y - groundAt(held.position.x, held.position.z) < size * 1.15 + 0.06, rolling = onSnow && low && dt > 0;
    if (rolling) held.position.y = groundAt(held.position.x, held.position.z) + size * 0.72;
    if (rolling && far > 0.0015 && grown > 0.5) {
      const steps = Math.min(40, Math.ceil(far / 0.09)); for (let i = 1; i <= steps; i++) ground.groove(before.x + (dx * i) / steps, before.z + (dz * i) / steps, size * 0.8, 0.05 + size * 0.42);
      size = Math.min(BIG, size + far * (demo ? 0.012 : next ? 0.056 : 0.036)); if (!demo && size > 0.3) rolled = true; axis.set(dz, 0, -dx).normalize(); held.quaternion.premultiply(turn.setFromAxisAngle(axis, far / (size * 0.9)));
      // snow thrown up in front and to the sides
      if (!still) { const n = Math.min(9, 1 + Math.floor(far * 34)); for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = far / dt; emit(held.position.x + Math.cos(a) * size * 0.8, held.position.y - size * 0.55, held.position.z + Math.sin(a) * size * 0.8, (dx / far) * v * rand(0.1, 0.5) + Math.cos(a) * 0.7, rand(0.4, 1.7), (dz / far) * v * rand(0.1, 0.5) + Math.sin(a) * 0.7, i % 4 ? rand(0.02, 0.07) : rand(0.25, 0.5), rand(0.35, 0.8), 0.84, 0.91, 1.05, i % 4 ? 0.95 : 0.16, 0.8, 0.3); } }
    }
    if (rolling && !goals.length && grown >= 1 && size > 0.3 && Math.hypot(held.position.x, held.position.z) < 2.45 + size * 0.6) bump();
    sound.roll(rolling && dt > 0 ? far / dt : 0, size); if (t - lastSay > 0.2) { lastSay = t; say(); if (next) label(); }
    held.scale.setScalar(size * smooth(0, 1, grown)); held.visible = !gone && !trip && !(overUi && !onSnow) && t + intro > 2.2;
    const gy = ground.at(held.position.x, held.position.z), lift = clamp((held.position.y - gy) / 2.5, 0, 1); shade.visible = held.visible && held.position.z > 1; shade.position.set(held.position.x - size * 0.35, Math.max(gy, groundAt(held.position.x, held.position.z) - 0.02) + 0.03, held.position.z + size * 0.3); shade.scale.setScalar(size * (4.4 + lift * 4)); shade.material.opacity = 0.75 * (1 - lift) * grown;
  };

  /** the way in: across the snow, up to the cabin and through its open door */
  const door = new THREE.Vector3(), step1 = new THREE.Vector3(), step2 = new THREE.Vector3(), ahead = new THREE.Vector3(), ease = (k: number) => k * k * (3 - 2 * k);
  const goIn = (dt: number) => {
    if (trip) return;
    if (next && gone && !open) { // leaving before the end: the snow closes in, and the house stays shut
      if (still) return; walk += (dt * quick) / 1.05; veil.visible = true; veil.material.uniforms.uK.value = Math.max(veil.material.uniforms.uK.value, smooth(0.05, 0.85, walk)); camera.position.y += ease(Math.min(1, walk)) * 1.6; camera.position.z -= ease(Math.min(1, walk)) * 2.4; camera.updateMatrixWorld();
      for (let i = 0; i < 26; i++) emit(camera.position.x + rand(-7, 7), camera.position.y + rand(-4, 4), camera.position.z - rand(5, 14), rand(-3, 3), rand(-1, 2), rand(5, 13), rand(0.05, 0.2), rand(0.5, 1.1), 0.9, 0.96, 1.1, 1, 0.1, 0.3); return;
    }
    ajar = clamp(ajar + (open || gone ? dt * (gone ? 1.5 : 0.8) * quick : 0), 0, 1); cabin.open(ease(ajar), smooth(0.3, 0.85, walk));
    if (!gone || still) return; walk += (dt * quick) / 2.5; const k = ease(Math.min(1, walk)), a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    cabin.group.localToWorld(door.copy(cabin.way)); cabin.group.localToWorld(step1.copy(cabin.way).add(tmp.set(0.4, 1.3, 9))); cabin.group.localToWorld(step2.copy(cabin.way).add(tmp.set(0, 0.12, wide ? -0.42 : -0.2))); cabin.group.localToWorld(ahead.copy(cabin.way).add(tmp.set(0, -0.1, -3)));
    camera.position.multiplyScalar(a).addScaledVector(step1, b).addScaledVector(step2, c); camera.position.y += Math.sin(walk * 22) * 0.035 * Math.sin(Math.min(1, walk) * Math.PI);
    aimAt.lerp(door.lerp(ahead, k), smooth(0, 0.6, walk)); camera.lookAt(aimAt); camera.updateMatrixWorld(); fall.pts.visible = walk < 0.8; // no snow indoors
  };

  // ---------- Santa lands beside the tree, then you ride along behind him, up into the cloud
  const UP = 3, head = new THREE.Vector3(-1, 0, -0.1).normalize(), side = new THREE.Vector3(0.1, 0, -1).normalize(), low = new THREE.Vector3(), was = new THREE.Vector3(), spot = new THREE.Vector3(), seat = new THREE.Vector3(); let trip: "" | "up" = "", tt = 0, hooves = 0, landed = false;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 } }, vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "uniform float uK; void main(){ gl_FragColor=vec4(.177,.209,.428,uK); }" })); veil.frustumCulled = false; veil.renderOrder = 99; veil.visible = false; if (next) scene.add(veil);
  const travel = (dt: number) => {
    if (!team || santa < 0) return; santa += dt; if (trip) tt += dt * quick; const S = teamScale, k = clamp(tt / UP, 0, 1), go = Math.pow(k, 2.1);
    const g = still ? 1 : clamp(santa / 2.3, 0, 1), slid = 1 - Math.pow(1 - g, 2.2), up = Math.pow(1 - smooth(0, 0.62, g), 1.4) * 9 + Math.pow(smooth(0.12, 1.1, k), 1.3) * 13; low.copy(parked).addScaledVector(head, -(1 - slid) * 17 + go * 21); low.y = groundAt(low.x, low.z) * (1 - k) + parked.y * k + 0.02 + up;
    const run = still ? 0 : trip ? smooth(0, 0.16, k) : 1 - smooth(1.25, 2, santa); hooves += dt * Math.max(run, 0.001); team.root.position.copy(low); team.root.rotation.set(0.16 * Math.min(1, up / 2) * (1 - smooth(0, 0.1, k)) - 0.42 * smooth(0.1, 0.45, k), Math.atan2(head.x, head.z), 0, "YXZ"); team.grow(S); team.update(still ? 0 : hooves, dt, still, run);
    if (up < 0.08 && (slid < 0.985 || (trip && k > 0.02))) { for (const x of [1, -1]) { spot.copy(low).addScaledVector(side, x * 0.62 * S).addScaledVector(head, -S); if (landed) { const n = Math.min(4, Math.ceil(was.distanceTo(low) / 0.09)); for (let i = 1; i <= n; i++) ground.groove(spot.x + ((was.x - low.x) * i) / n, spot.z + ((was.z - low.z) * i) / n, 0.11, 0.09); } for (let i = 0; i < 4; i++) emit(spot.x, spot.y + 0.05, spot.z, -head.x * rand(0, 2) + side.x * x * rand(0.3, 1.6), rand(0.6, 2.4), -head.z * rand(0, 2) + side.z * x * rand(0.3, 1.6), i % 4 ? rand(0.03, 0.09) : rand(0.4, 0.8), rand(0.4, 0.9), 0.84, 0.9, 1.05, i % 4 ? 0.9 : 0.2, 0.7, 0.4); } landed = true; } was.copy(low);
    if (!trip) return;
    // into the seat behind him: the very same view the flight opens with, so the cloud hides the join
    const m = ease(clamp(k / 0.6, 0, 1)), tall = W / H < 0.8, base = wide ? (W / H < 1.35 ? 52 : 46) : 60; seat.copy(low).addScaledVector(head, -(tall ? 13.5 : 10.5) * S); seat.y += (tall ? 7.2 : 6.3) * S; spot.copy(low).addScaledVector(head, 32 * S); spot.y += (-5.6 + 10 * smooth(0.3, 0.9, k)) * S;
    camera.position.lerp(seat, m); camera.position.y += Math.sin(m * Math.PI) * 4.2; aimAt.lerp(low, smooth(0, 0.3, k)).lerp(spot, smooth(0.25, 0.7, k)); camera.fov = base + ((tall ? 66 : 54) - base) * m; camera.lookAt(aimAt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (k > 0.25) for (let i = 0; i < 5; i++) emit(low.x + rand(-1, 1) * S, low.y + rand(-0.2, 0.6) * S, low.z + rand(-1, 1) * S, -head.x * rand(1, 4), rand(-0.8, 0.4), rand(-0.5, 0.5), rand(0.05, 0.16), rand(0.4, 1.2), 3, 1.8, 0.75, -1, 0.1, 0.4);
    veil.visible = true; veil.material.uniforms.uK.value = smooth(0.6, 0.97, k); if (k >= 1) { trip = ""; if (gone) walk = 2; else away(); }
  };

  // ---------- every frame
  const lookNow = new THREE.Vector2(0, 0.1), man = new THREE.Vector2(), tmp = new THREE.Vector3(), aimAt = new THREE.Vector3();
  let reach = 0, raf = 0, last = performance.now(), slow = 0, frames = 0, fresh = false;
  const intro = still ? 99 : 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(0.034, real); last = now; t += dt; if (fresh) { fresh = false; resize(); } const time = still ? 4 : t;
    for (let i = todo.length - 1; i >= 0; i--) if (todo[i].at <= t) todo.splice(i, 1)[0].fn();

    // you: breathing, looking around, flinching
    lookNow.x += (ptr.x - lookNow.x) * (1 - Math.pow(0.03, dt)); lookNow.y += (ptr.y - lookNow.y) * (1 - Math.pow(0.03, dt));
    kickV += (-120 * kick - 11 * kickV) * dt; kick += kickV * dt; rollV += (-90 * roll - 9 * rollV) * dt; roll += rollV * dt;
    const inn = 1 - Math.pow(1 - clamp((t + intro) / 3.6, 0, 1), 3), sway = still ? 0 : 1, amt = wide ? 1 : 0.6;
    camera.position.set(eye.x + lookNow.x * 0.3 * amt + Math.sin(t * 0.43) * 0.035 * sway, eye.y + Math.sin(t * 0.9) * 0.018 * sway + (1 - inn) * 2.6, eye.z + (1 - inn) * 3.2);
    aimAt.set(look.x + lookNow.x * 0.45 * amt, look.y + lookNow.y * 0.18 + (1 - inn) * 5.5 + kick * 3, look.z); camera.lookAt(aimAt); camera.rotateZ(roll * 0.16 + Math.sin(t * 0.31) * 0.003 * sway); camera.updateMatrixWorld();

    placeHeld(dt); goIn(dt); if (team) travel(dt);
    reach += ((party ? 62 : hits ? 7 + (hits / HITS) * 14 : 0) - reach) * (1 - Math.pow(party ? 0.55 : 0.25, dt)); forest.lights.uReach.value = reach;

    man.set(clamp((ptr.x - snowman.root.position.x / 7) * 1.1, -1, 1), clamp(ptr.y, -0.6, 0.8));
    if (cross > 0) man.set(0, 0.1);
    if (snowman.update(t, dt, man, still)) { const from = snowman.hand(), to = camera.position.clone(); to.z -= 0.35; const T = 0.72, v = to.sub(from).divideScalar(T); v.y += 0.5 * G * T; const mesh = makeBall(); mesh.position.copy(from); mesh.scale.setScalar(0.12); scene.add(mesh); flights.push({ mesh, v, left: T, power: 0.8, hit: null, spin: new THREE.Vector3(8, 3, 0) }); sound.whoosh(0.8); }

    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], s = Math.min(dt, f.left); f.mesh.position.addScaledVector(f.v, s); f.mesh.position.y -= 0.5 * G * s * s; f.v.y -= G * s; f.left -= dt; f.mesh.rotation.x += f.spin.x * dt; f.mesh.rotation.y += f.spin.y * dt; const q = f.mesh.position;
      if (!still) for (let k = 0; k < 2 + f.power * 4; k++) emit(q.x + rand(-1, 1) * f.mesh.scale.x * 0.8, q.y + rand(-1, 1) * f.mesh.scale.x * 0.8, q.z, f.v.x * 0.08 + rand(-0.2, 0.2), rand(-0.2, 0.2), f.v.z * 0.08, rand(0.02, 0.06), rand(0.25, 0.6), 0.82, 0.9, 1.05, 0.7, 0.3, 0.3);
      if (f.left <= 0) { scene.remove(f.mesh); flights.splice(i, 1); land(f); }
    }

    const warm = tree.update(t, dt, still);
    if (sweep.on) {
      sweep.k = Math.min(1, sweep.k + dt / 4.2); const b = words.boxes, x0 = Math.min(...b.map((q) => q.x0)) - 6, x1 = Math.max(...b.map((q) => q.x1)) + 5, x = x0 + (x1 - x0) * sweep.k, y = b.length ? (b[0].y0 + b[b.length - 1].y1) / 2 + Math.sin(sweep.k * 3.14) * 0.7 - 0.7 : 8; sleigh.root.position.set(x + 0.4, y, words.z + 1.5); sleigh.root.rotation.z = Math.cos(sweep.k * 3.14) * 0.16; sleigh.root.scale.setScalar(wide ? 0.95 : 0.6);
      words.u.uSweep.value = sweep.k >= 1 ? 99 : x - 0.4; words.u.uLamp.value.set(x, y, words.z + 1.4); if (sweep.k < 1 && !still) { for (let i = 0; i < 12; i++) emit(x + rand(-0.5, 0), y + 0.3 + rand(-0.2, 0.2), words.z + 1.2, rand(-2.4, 0.2), rand(-0.7, 0.7), rand(-0.2, 0.5), rand(0.06, 0.2), rand(0.5, 1.7), 3.2, 1.8, 0.7, -1, 0.14, 0.4); emit(x - 0.3, y + 0.35, words.z + 1.1, 0, 0, 0, 2.6, 0.07, 0.36, 0.2, 0.08, -0.6, 0, 1); }
      if (sweep.k >= 1) { sweep.on = false; sleigh.root.visible = false; }
    } else if (ptr.seen) { ray.setFromCamera(new THREE.Vector2(ptr.x, ptr.y), camera); const d = ray.ray.direction, k = (words.z + 1.3 - camera.position.z) / d.z; tmp.copy(camera.position).addScaledVector(d, k); words.u.uLamp.value.lerp(tmp, 1 - Math.pow(0.004, dt)); }
    else { const half = Math.abs(words.boxes[0]?.x0 ?? 5); words.u.uLamp.value.set(Math.sin(t * 0.55) * half, (words.boxes[0]?.y0 ?? 7) + 0.6, words.z + 1.3); }
    const pen = still || next ? null : words.spark(t); if (pen) { for (let i = 0; i < 7; i++) emit(pen.x + rand(-0.06, 0.06), pen.y + rand(-0.06, 0.06), pen.z, rand(-1.2, 0.4), rand(-0.6, 0.9), rand(-0.2, 0.7), rand(0.05, 0.16), rand(0.4, 1.3), 3.2, 1.9, 0.8, -1, 0.2, 0.4); emit(pen.x, pen.y, pen.z, 0, 0, 0, 1.5, 0.08, 1.3, 0.85, 0.4, -0.8, 0, 1); }
    words.u.uFade.value = still ? 1 : smooth(0, 1.2, t); words.u.uTime.value = snowUniforms.uTime.value = time; if (!next) words.update(t, dt);

    aurora += ((party ? 1.4 : 1) - aurora) * (1 - Math.pow(0.5, dt)); sky.u.uTime.value = time * (1 + 0); sky.u.uAurora.value = aurora; sky.u.uGold.value = warm;
    fall.u.uTime.value = time; fall.u.uWarm.value = warm * 0.9; fall.u.uWind.value = still ? 0 : Math.sin(t * 0.13) * 2.2; cabin.update(time); sleigh.update(t);

    for (let i = 0; i < MAX; i++) {
      if (pm2[i] === 0) continue; pl[i] += dt; const k = pl[i] / pm2[i]; if (k >= 1) { pm2[i] = 0; pc[i * 4 + 3] = 0; ps[i] = 0; continue; }
      const q = i * 3, d = Math.pow(pd[i], dt); pv[q] *= d; pv[q + 1] = pv[q + 1] * d - G * pg[i] * dt; pv[q + 2] *= d; pp[q] += pv[q] * dt; pp[q + 1] += pv[q + 1] * dt; pp[q + 2] += pv[q + 2] * dt;
      const a = base[i * 4 + 3], f = (a < 0 ? 1 - k * k : 1 - smooth(0.45, 1, k)) * Math.min(1, pl[i] * 30 + 0.3); pc[i * 4] = base[i * 4]; pc[i * 4 + 1] = base[i * 4 + 1]; pc[i * 4 + 2] = base[i * 4 + 2]; pc[i * 4 + 3] = a * f;
    }
    pgeo.attributes.position.needsUpdate = pgeo.attributes.aC.needsUpdate = pgeo.attributes.aS.needsUpdate = true;
    composer.render(dt);

    // a slower device gets fewer pixels rather than fewer frames
    frames++; if (frames > 50 && real < 0.2) { slow += (real - slow) * 0.05; if (frames % 60 === 0 && slow > 0.0245 && quality > 0.56) { quality *= 0.84; slow = 0.016; fresh = true; } }
  };
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight; if (w !== W || h !== H) { frameUp(); return; }
    ratio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75) * quality; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H);
    words.u.uPx.value = fall.u.uPx.value = pu.uPx.value = forest.lights.uPx.value = (H * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  };

  const unlisten = () => { root.removeEventListener("pointerdown", onDown); root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerup", onUp); root.removeEventListener("pointercancel", onCancel); root.removeEventListener("keydown", onKey); o.sound.removeEventListener("click", onSound); for (const e of FIRST) window.removeEventListener(e, wakeAll, true); };
  const listen = () => { root.addEventListener("pointerdown", onDown); root.addEventListener("pointermove", onMove); root.addEventListener("pointerup", onUp); root.addEventListener("pointercancel", onCancel); root.addEventListener("keydown", onKey); o.sound.addEventListener("click", onSound); };
  frameUp(); let wait = 0; const ro = new ResizeObserver(() => { window.clearTimeout(wait); wait = window.setTimeout(() => { fresh = true; }, 120); }); ro.observe(root);
  if (next) { wakeAll(); for (const e of FIRST) window.addEventListener(e, wakeAll, true); } // plays at once where the browser allows it, otherwise from the very first click, tap or key
  label(); say(); listen();
  if (next) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera);
  raf = requestAnimationFrame((n) => { last = n; frame(n); }); // compiled first, so nothing stutters when the door opens
  if (next) { // the first frames are slow, so they happen before anyone sees them: wait until the graphics card says it is done
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    await settled(renderer); t = 0;
  }

  return {
    /** off to the portfolio: straight there, or on foot through the cabin when that is how it ends. Returns how long it takes, in milliseconds; a click on the way hurries it up */
    leave() { gone = true; if (still) return 0; next?.music.out(); if (trip) { quick = 2; return UP * 1000; } if (next && !open) { sound.whoosh(0.7); return 1300; } root.dataset.open = "1"; sound.door(); sound.leave(); return 2850; },
    get arrived() { return walk >= 1.14; },
    stop() {
      cancelAnimationFrame(raf); window.clearTimeout(wait); ro.disconnect();
      unlisten();
      sound.dispose(); words.dispose(); ground.dispose(); dropBallCache();
      scene.traverse((m) => { const q = m as THREE.Mesh; q.geometry?.dispose?.(); const a = q.material; if (Array.isArray(a)) a.forEach((x) => x.dispose()); else a?.dispose?.(); });
      env.dispose(); glow.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
