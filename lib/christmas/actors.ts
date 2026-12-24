// The snowman who throws back, and the snowballs.
import * as THREE from "three";
import { clamp, rng, smooth, snowMaterial } from "./world";

const lumpy = (r: number, detail: number, seed: number, amount = 0.045) => {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    const k = 1 + amount * (Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 2) + 0.6 * Math.sin(z * 5.3 + x * 2 + seed) + 0.4 * Math.sin(y * 9 + z * 7 + seed * 3));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  // shared corners need shared normals or the ball looks faceted
  const n = new Float32Array(p.count * 3); g.computeVertexNormals();
  const map = new Map<string, number[]>(), nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; const a = map.get(key) ?? [0, 0, 0]; a[0] += nn.getX(i); a[1] += nn.getY(i); a[2] += nn.getZ(i); map.set(key, a); }
  for (let i = 0; i < p.count; i++) { const a = map.get(`${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`)!, l = Math.hypot(a[0], a[1], a[2]) || 1; n[i * 3] = a[0] / l; n[i * 3 + 1] = a[1] / l; n[i * 3 + 2] = a[2] / l; }
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3)); return g;
};

/** knitted wool: rows of little V stitches */
const knit = (repeat: number) => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
  x.fillStyle = "#4a4a4a"; x.fillRect(0, 0, 128, 128); x.lineCap = "round";
  for (let r = -1; r < 9; r++) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    const cx = k * 16 + 8, cy = r * 16 + 8; const g = x.createLinearGradient(cx, cy - 8, cx + s * 7, cy + 4); g.addColorStop(0, "#777"); g.addColorStop(1, "#fff");
    x.strokeStyle = g; x.lineWidth = 6.4; x.beginPath(); x.moveTo(cx + s * 1.2, cy + 7); x.quadraticCurveTo(cx + s * 3, cy, cx + s * 6, cy - 6); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4; return t;
};

// ---------- the snowman
export const makeSnowman = () => {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), hat = new THREE.Group(); root.add(body); body.add(head); head.add(hat);
  const snow = snowMaterial({ scale: 4.2 }), coal = new THREE.MeshStandardMaterial({ color: "#0d0f14", roughness: 0.5 }), wood = new THREE.MeshStandardMaterial({ color: "#3b2618", roughness: 1 });
  const wool = new THREE.MeshStandardMaterial({ color: "#c01d22", roughness: 0.95, bumpMap: knit(6), bumpScale: 2.2 }), felt = new THREE.MeshStandardMaterial({ color: "#14161f", roughness: 0.85 });
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  add(body, lumpy(0.66, 16, 1), snow, 0, 0.52, 0).scale.y = 0.92; add(body, lumpy(0.47, 14, 2), snow, 0, 1.36, 0);
  head.position.set(0, 1.93, 0); add(head, lumpy(0.335, 12, 3, 0.03), snow, 0, 0.12, 0);
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(0.036, 12, 10), coal, s * 0.115, 0.2, 0.3);
  for (let i = -2; i <= 2; i++) add(head, new THREE.SphereGeometry(0.021, 8, 8), coal, i * 0.062, 0.005 + i * i * 0.0145, 0.318 - Math.abs(i) * 0.012);
  const nose = add(head, new THREE.ConeGeometry(0.045, 0.34, 12), new THREE.MeshStandardMaterial({ color: "#f07a1f", roughness: 0.7 }), 0, 0.105, 0.46); nose.rotation.x = Math.PI / 2 + 0.06;
  for (let i = 0; i < 3; i++) add(body, new THREE.SphereGeometry(0.036, 10, 8), coal, 0, 1.55 - i * 0.17, 0.44 + (i === 1 ? 0.025 : 0));
  const scarf = add(body, new THREE.TorusGeometry(0.265, 0.09, 12, 36), wool, 0, 1.775, 0.01); scarf.rotation.x = Math.PI / 2; scarf.scale.set(1.05, 1.05, 0.95);
  const tail = new THREE.Group(); tail.position.set(0.15, 1.75, 0.27); body.add(tail);
  const tg = new THREE.BoxGeometry(0.16, 0.56, 0.05, 2, 8, 1); tg.translate(0, -0.28, 0); add(tail, tg, wool); for (let i = 0; i < 5; i++) add(tail, new THREE.CylinderGeometry(0.009, 0.006, 0.09, 5), wool, -0.064 + i * 0.032, -0.6, 0);
  hat.position.set(0.02, 0.385, -0.02); hat.rotation.z = -0.13;
  add(hat, new THREE.CylinderGeometry(0.4, 0.4, 0.032, 30), felt); add(hat, new THREE.CylinderGeometry(0.255, 0.235, 0.36, 28), felt, 0, 0.19, 0); add(hat, new THREE.CylinderGeometry(0.247, 0.242, 0.085, 28), wool, 0, 0.065, 0);
  add(hat, lumpy(0.235, 8, 6, 0.08), snow, 0.01, 0.365, 0).scale.y = 0.24;
  const arm = (s: number) => {
    const g = new THREE.Group(); g.position.set(s * 0.4, 1.46, 0.02); body.add(g);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.27, 0.05, 0.05), new THREE.Vector3(s * 0.56, 0.24, 0.08)]); add(g, new THREE.TubeGeometry(c, 10, 0.021, 6), wood);
    for (const [x, y, z] of [[0.7, 0.35, 0.02], [0.72, 0.24, 0.12], [0.6, 0.41, 0.12]]) add(g, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(s * 0.54, 0.225, 0.08), new THREE.Vector3(s * x, y, z)), 2, 0.013, 5), wood);
    return g;
  };
  const left = arm(-1), right = arm(1);
  const mini = new THREE.Mesh(lumpy(0.1, 6, 9), snow); mini.position.set(-0.6, 0.36, 0.1); mini.visible = false; left.add(mini);
  const s = { lean: 0, leanV: 0, side: 0, sideV: 0, hatY: 0, hatV: 0, spin: 0, spinV: 0, wind: -1, look: new THREE.Vector2() };
  const q = new THREE.Vector3();
  return {
    root,
    /** centres of the parts you can hit, in world space, with their radius */
    parts() { return ([[head, 0.12, 0.42], [body, 1.36, 0.5], [body, 0.52, 0.68]] as [THREE.Object3D, number, number][]).map(([o, y, r]) => ({ c: o.localToWorld(q.set(0, y, 0)).clone(), r: r * root.scale.x })); },
    hit(part: number, side: number, power: number) { s.leanV -= 2.2 + 2.4 * power; s.sideV += side * 2.4; if (part === 0 || power > 0.6) { s.hatV = 3.1 + power * 1.7; s.spinV = 9 * (side || 1); } },
    windUp() { s.wind = 0; },
    hand() { return left.localToWorld(q.set(-0.6, 0.36, 0.1)).clone(); },
    /** true on the frame the ball should leave his hand */
    update(t: number, dt: number, look: THREE.Vector2, still: boolean) {
      s.leanV += (-85 * s.lean - 7 * s.leanV) * dt; s.lean += s.leanV * dt; s.sideV += (-85 * s.side - 7 * s.sideV) * dt; s.side += s.sideV * dt;
      body.rotation.set(s.lean * 0.62, 0, -s.side * 0.5 + (still ? 0 : Math.sin(t * 1.3) * 0.012));
      s.hatV -= 11.5 * dt; s.hatY += s.hatV * dt; if (s.hatY < 0) { s.hatY = 0; if (s.hatV < -1.4) s.hatV *= -0.32; else { s.hatV = 0; s.spinV = 0; s.spin *= Math.pow(0.0001, dt); } } s.spin += s.spinV * dt; s.spinV *= Math.pow(0.4, dt);
      hat.position.y = 0.385 + s.hatY; hat.rotation.set(Math.sin(s.spin) * Math.min(1, s.hatY * 1.4), s.spin, -0.13);
      s.look.lerp(look, 1 - Math.pow(0.02, dt)); head.rotation.set(-s.look.y * 0.4, s.look.x * 0.75, s.side * 0.3);
      tail.rotation.set(0.12 + s.lean * 0.8 + (still ? 0 : Math.sin(t * 1.9) * 0.05), 0, s.side + (still ? 0 : Math.sin(t * 1.4) * 0.06));
      right.rotation.z = still ? 0 : Math.sin(t * 1.6) * 0.07 + s.side * 0.6;
      let release = false;
      if (s.wind >= 0) {
        const was = s.wind; s.wind += dt; const w = s.wind;
        const back = smooth(0, 0.55, w), fwd = smooth(0.62, 0.76, w), rest = smooth(0.95, 1.4, w);
        left.rotation.set((-0.5 * back + 1.9 * fwd) * (1 - rest), (0.6 * back - 0.8 * fwd) * (1 - rest), (-0.95 * back + 0.6 * fwd) * (1 - rest));
        body.rotation.x -= (0.16 * back - 0.34 * fwd) * (1 - rest); mini.visible = w > 0.12 && w < 0.7; if (was < 0.7 && w >= 0.7) release = true; if (w > 1.4) s.wind = -1;
      } else left.rotation.set(0, 0, still ? 0 : Math.sin(t * 1.2 + 1) * 0.06);
      return release;
    },
  };
};

// ---------- snowballs
let ballGeo: THREE.BufferGeometry | null = null, ballMat: THREE.Material | null = null;
export const makeBall = () => {
  ballGeo ??= lumpy(1, 10, 5, 0.055); ballMat ??= snowMaterial({ scale: 1.5 });
  const m = new THREE.Mesh(ballGeo, ballMat); return m;
};
export const dropBallCache = () => { ballGeo?.dispose(); ballMat?.dispose(); ballGeo = null; ballMat = null; };

// ---------- a snowball in the face: drawn once, then slides down the glass and melts
export const lensSplat = (host: HTMLElement, x: number, y: number, size: number, still: boolean) => {
  const c = document.createElement("canvas"), n = 620; c.width = c.height = n; c.className = "xmas-splat"; const g = c.getContext("2d")!, rnd = rng(Math.floor(Math.random() * 1e6));
  const dots: [number, number, number][] = [], arms = 11, tilt = rnd() * 6.3;
  for (let i = 0; i < 300; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.6) * 112; dots.push([n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 26 * (1 - d / 170) + rnd() * 16]); }
  for (let k = 0; k < arms; k++) { const a = tilt + (k / arms) * 6.283 + (rnd() - 0.5) * 0.4, len = 120 + rnd() * 150; for (let i = 0; i < 24; i++) { const d = 80 + (len - 60) * (i / 24), w = (1 - i / 26) * 21 * (0.6 + rnd() * 0.6); dots.push([n / 2 + Math.cos(a) * d + (rnd() - 0.5) * 16, n / 2 + Math.sin(a) * d + (rnd() - 0.5) * 16, w]); } }
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, d = 130 + rnd() * 165; dots.push([n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 1.5 + rnd() * 6]); }
  const pass = (dx: number, dy: number, grow: number, fill: string) => { g.fillStyle = fill; for (const [px, py, r] of dots) { g.beginPath(); g.arc(px + dx, py + dy, Math.max(0.5, r + grow), 0, 7); g.fill(); } };
  pass(5, 8, 1, "rgba(38,58,120,.16)"); pass(0, 0, 0, "#8fa6d8"); pass(-2, -3, -3, "#b9caee"); pass(-4, -6, -8, "#dde7fa");
  // lumps catching the moonlight, so it looks packed and wet rather than cut out
  g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.6) * 170, px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, r = 8 + rnd() * 24, k = g.createRadialGradient(px - r * 0.3, py - r * 0.4, 0, px, py, r); const lit = rnd() < 0.62; k.addColorStop(0, lit ? "rgba(255,255,255,.6)" : "rgba(92,122,190,.34)"); k.addColorStop(1, lit ? "rgba(255,255,255,0)" : "rgba(92,122,190,0)"); g.fillStyle = k; g.fillRect(px - r, py - r, r * 2, r * 2); }
  g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(120,150,215,.13)" : "rgba(255,255,255,.4)"; g.fillRect(rnd() * n, rnd() * n, 2 + rnd() * 3, 2 + rnd() * 3); }
  c.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px;`; if (still) c.dataset.still = "1";
  host.appendChild(c); window.setTimeout(() => c.remove(), 5200);
};
