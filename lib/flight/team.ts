// Santa's sleigh and five reindeer, seen from just behind. Everything faces +z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rng } from "./util";

type P = [number, number, number, number, number?]; // x, y, z, width, height
/** a soft body drawn along a line, thick or thin where it needs to be */
const loft = (pts: P[], around = 14, along = 30, paint?: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, "centripetal"), pos: number[] = [], idx: number[] = [], t = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Vector3();
  const rad = (k: number, j: 3 | 4) => { const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), a = f - i, e = a * a * (3 - 2 * a), r = (n: number) => (j === 4 ? pts[n][4] ?? pts[n][3] : pts[n][3]); return r(i) * (1 - e) + r(i + 1) * e; };
  for (let i = 0; i <= along; i++) { const k = i / along; c.getPoint(k, q); c.getTangent(k, t); s.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); u.crossVectors(t, s).normalize(); const w = rad(k, 3), h = rad(k, 4); for (let j = 0; j < around; j++) { const a = (j / around) * Math.PI * 2, x = Math.cos(a) * w, y = Math.sin(a) * h; pos.push(q.x + s.x * x + u.x * y, q.y + s.y * x + u.y * y, q.z + s.z * x + u.z * y); } }
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + ((j + 1) % around); idx.push(a, b, a + around, b, b + around, a + around); }
  for (const e of [0, along]) { const o = pos.length / 3; c.getPoint(e / along, q); pos.push(q.x, q.y, q.z); for (let j = 0; j < around; j++) { const a = e * around + j, b = e * around + ((j + 1) % around); if (e) idx.push(a, b, o); else idx.push(b, a, o); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (paint) { const n = g.attributes.normal, col: number[] = []; for (let i = 0; i < pos.length / 3; i++) { const k = paint(q.fromArray(pos, i * 3), t.fromBufferAttribute(n, i)); col.push(k.r, k.g, k.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); }
  return g;
};
const wire = (pts: [number, number, number][], r: number, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8);
const C = (s: string) => new THREE.Color(s);

/** the lights that the gold trim reflects */
export const goldRoom = () => { const mini = new THREE.Scene(); mini.background = new THREE.Color("#141a48"); for (const [x, y, z, s, c, k] of [[4, 4, 3, 1.6, "#cfdcff", 9], [-5, 2, -3, 1.6, "#ff9a5a", 10], [0, -6, 0, 9, "#8a80c8", 0.6], [2, 1, -6, 2, "#ff7a66", 4]] as [number, number, number, number, string, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); mini.add(m); } return mini; };

export const makeTeam = (glow: THREE.Texture) => {
  const root = new THREE.Group(), rnd = rng(4);
  const std = (color: string, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const hide = std("#ffffff", 0.85, 0, { vertexColors: true }), horn = std("#c9a77b", 0.6), hoof = std("#1a1110", 0.5), red = std("#a80f16", 0.42), velvet = std("#b3121a", 0.88), gold = std("#e8b04a", 0.26, 1), fur = std("#f4efe6", 1), leather = std("#3a1c12", 0.55), burlap = std("#8a6238", 0.98), skin = std("#d99a74", 0.7);
  const mesh = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  // ---------- a reindeer
  const brown = C("#6d4226"), dark = C("#3a2114"), cream = C("#d8bd97"), tmp = new THREE.Color();
  const coat = (p: THREE.Vector3, n: THREE.Vector3) => { const belly = THREE.MathUtils.smoothstep(-n.y, 0.35, 0.85), rump = THREE.MathUtils.smoothstep(-p.z, 0.6, 0.76), ruff = p.z > 0.5 && p.y < 1.42 ? THREE.MathUtils.smoothstep(n.z - n.y * 0.4, 0.2, 0.8) : 0, nose = THREE.MathUtils.smoothstep(p.z, 1.3, 1.4); return tmp.copy(brown).lerp(dark, THREE.MathUtils.smoothstep(n.y, 0.5, 1) * 0.55).lerp(cream, Math.min(1, belly * 0.8 + rump * 0.95 + ruff * 0.85)).lerp(dark, nose).clone(); };
  const torso = loft([[0, 1.04, -0.76, 0.03], [0, 1.06, -0.68, 0.18, 0.2], [0, 1.07, -0.42, 0.25, 0.28], [0, 1.02, 0, 0.255, 0.27], [0, 1.03, 0.36, 0.24, 0.3], [0, 1.16, 0.62, 0.17, 0.25], [0, 1.38, 0.8, 0.12, 0.17], [0, 1.6, 0.92, 0.105, 0.13], [0, 1.68, 1.06, 0.115, 0.12], [0, 1.62, 1.22, 0.09, 0.095], [0, 1.55, 1.36, 0.068, 0.07], [0, 1.52, 1.43, 0.03]], 16, 48, coat);
  const flat = (c: THREE.Color) => () => c.clone(), tail = loft([[0, 1.16, -0.7, 0.05], [0, 1.24, -0.82, 0.08, 0.05], [0, 1.2, -0.94, 0.02]], 8, 8, flat(C("#efe4d0")));
  const thigh = loft([[0, 0.1, 0, 0.09, 0.13], [0, -0.12, 0, 0.082, 0.11], [0, -0.42, 0.02, 0.045, 0.05]], 8, 10, flat(brown)), shin = loft([[0, 0.02, 0, 0.045, 0.05], [0, -0.22, 0, 0.033], [0, -0.42, 0, 0.04]], 8, 8, flat(dark)), foot = new THREE.CylinderGeometry(0.036, 0.056, 0.1, 8);
  const ear = loft([[0, 0, 0, 0.02], [0.07, 0.05, 0, 0.05, 0.024], [0.17, 0.08, -0.01, 0.01]], 8, 8, flat(brown));
  const antler = [wire([[0.05, 1.76, 1], [0.16, 1.98, 0.88], [0.32, 2.2, 0.86], [0.32, 2.48, 1.0]], 0.023), wire([[0.15, 1.96, 0.89], [0.17, 2.06, 1.1], [0.15, 2.16, 1.2]], 0.016, 10), wire([[0.3, 2.17, 0.86], [0.44, 2.32, 0.78], [0.47, 2.46, 0.76]], 0.016, 10), wire([[0.32, 2.33, 0.92], [0.24, 2.48, 0.86], [0.23, 2.58, 0.88]], 0.014, 10)];
  const blanket = loft([[0, 1.055, -0.28, 0.27, 0.3], [0, 1.045, -0.05, 0.272, 0.292], [0, 1.045, 0.14, 0.27, 0.3]], 20, 8), trim = [-0.28, 0.14].map((z) => { const t = new THREE.TorusGeometry(0.285, 0.02, 6, 28); t.scale(0.96, 1.05, 1); t.translate(0, 1.05, z); return t; }), collar = new THREE.TorusGeometry(0.2, 0.034, 8, 26), bell = new THREE.SphereGeometry(0.042, 12, 8);
  type Leg = { hip: THREE.Group; knee: THREE.Group; phase: number; back: boolean }; const deer: { g: THREE.Group; legs: Leg[]; head: number; home: THREE.Vector3 }[] = [], noses: THREE.Vector3[] = [];
  const addDeer = (x: number, z: number, lead: boolean, head: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); mesh(g, torso, hide); mesh(g, tail, hide); mesh(g, blanket, velvet); for (const t of trim) mesh(g, t, gold);
    for (const s of [1, -1]) { for (const a of antler) mesh(g, a, horn).scale.x = s; const e = mesh(g, ear, hide, s * 0.09, 1.72, 1.0); e.scale.x = s; }
    const cl = mesh(g, collar, velvet, 0, 1.24, 0.66); cl.rotation.x = -0.62; cl.scale.set(0.98, 1.24, 1); for (let i = -2; i <= 2; i++) mesh(g, bell, gold, Math.sin(i * 0.5) * 0.21, 1.24 - Math.cos(i * 0.5) * 0.2, 0.66 + Math.cos(i * 0.5) * 0.16);
    const legs: Leg[] = []; for (const [lx, ly, lz, ph, back] of [[0.13, 0.94, 0.4, 0, 0], [-0.13, 0.94, 0.4, 0.55, 0], [0.14, 0.96, -0.5, 3, 1], [-0.14, 0.96, -0.5, 3.6, 1]] as const) { const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(lx, ly, lz); knee.position.y = -0.42; mesh(hip, thigh, hide); mesh(knee, shin, hide); mesh(knee, foot, hoof, 0, -0.45, 0); hip.add(knee); g.add(hip); legs.push({ hip, knee, phase: ph + head * 0.9, back: !!back }); }
    if (lead) { mesh(g, new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.45, 0.25) }), 0, 1.54, 1.45); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff3a22", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9, fog: false })); h.position.set(0, 1.54, 1.47); h.scale.setScalar(1.5); g.add(h); noses.push(h.position); }
    deer.push({ g, legs, head, home: g.position.clone() });
  };
  addDeer(0, 9.1, true, 0); for (const [z, h] of [[6.5, 1], [3.9, 2]]) for (const x of [0.52, -0.52]) addDeer(x, z, false, h + (x > 0 ? 0.35 : 0));

  // ---------- the sleigh
  const cart = new THREE.Group(); root.add(cart);
  const side = new THREE.Shape(); side.moveTo(-1.02, 0.42); side.bezierCurveTo(-1.22, 0.85, -1.36, 1.2, -1.3, 1.66); side.bezierCurveTo(-1.1, 1.72, -0.98, 1.5, -0.8, 1.22); side.bezierCurveTo(-0.5, 0.92, 0.1, 0.9, 0.5, 1.02); side.bezierCurveTo(0.82, 1.14, 0.92, 1.42, 1.16, 1.46); side.bezierCurveTo(1.42, 1.44, 1.36, 1.1, 1.22, 0.86); side.bezierCurveTo(1.06, 0.5, 0.8, 0.36, 0.5, 0.34); side.lineTo(-0.7, 0.34); side.closePath();
  const sg = new THREE.ExtrudeGeometry(side, { depth: 1.26, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 5, curveSegments: 14 }); sg.translate(0, 0, -0.63); sg.rotateY(-Math.PI / 2); mesh(cart, sg, red);
  const edge: [number, number][] = [[-1.34, 1.7], [-1.14, 1.68], [-0.98, 1.48], [-0.8, 1.25], [-0.4, 1.0], [0.1, 0.98], [0.5, 1.08], [0.85, 1.3], [1.16, 1.52], [1.38, 1.34], [1.3, 1.0]];
  const curl = (cx: number, cy: number, r: number, turns: number, dir: number, x: number): [number, number, number][] => Array.from({ length: 16 }, (_, i) => { const k = i / 15, a = k * turns * Math.PI * 2; return [x, cy + Math.sin(a) * r * (1 - k * 0.8) * dir, cx + Math.cos(a) * r * (1 - k * 0.8)]; });
  for (const s of [1, -1]) {
    mesh(cart, wire(edge.map(([z, y]) => [s * 0.72, y, z]), 0.036, 50), gold); mesh(cart, wire(curl(-0.55, 0.72, 0.24, 1.6, 1, s * 0.735), 0.02, 40), gold); mesh(cart, wire(curl(0.45, 0.7, 0.24, 1.6, -1, s * 0.735), 0.02, 40), gold); mesh(cart, wire([[s * 0.735, 0.5, -0.9], [s * 0.735, 0.44, 0], [s * 0.735, 0.54, 0.95]], 0.02), gold);
    mesh(cart, wire([[s * 0.66, 0.24, -1.7], [s * 0.66, 0.06, -1.35], [s * 0.66, 0.02, -0.6], [s * 0.66, 0.02, 0.6], [s * 0.66, 0.1, 1.35], [s * 0.66, 0.46, 1.84], [s * 0.66, 0.84, 1.74], [s * 0.66, 0.84, 1.5], [s * 0.66, 0.68, 1.5]], 0.045, 60), gold);
    for (const z of [-0.75, 0.6]) mesh(cart, wire([[s * 0.66, 0.04, z], [s * 0.64, 0.2, z + 0.06], [s * 0.6, 0.4, z]], 0.03, 10), gold);
    // lanterns on the back corners
    const l = new THREE.Group(); l.position.set(s * 0.86, 1.5, -1.24); cart.add(l); mesh(l, new THREE.CylinderGeometry(0.075, 0.09, 0.2, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 2.1, 0.7) })); mesh(l, new THREE.ConeGeometry(0.13, 0.12, 6), gold, 0, 0.17, 0); mesh(l, new THREE.CylinderGeometry(0.11, 0.11, 0.035, 6), gold, 0, -0.12, 0); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ffae4a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55, fog: false })); h.scale.setScalar(1.05); l.add(h);
  }
  // the back panel: a gold wreath of scrolls and a star
  mesh(cart, wire([[-0.6, 1.62, -1.375], [0, 1.72, -1.4], [0.6, 1.62, -1.375]], 0.04), gold); const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.09 : 0.21; if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r); } star.closePath();
  const st = mesh(cart, new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }), gold, 0, 1.06, -1.37); st.rotation.x = -0.17; for (const s of [1, -1]) { const w = wire(curl(0, 0, 0.17, 1.5, 1, 0).map(([, y, z]) => [s * (0.4 + z * 0.9), 1.06 + y, -1.36 - (1.06 + y - 0.9) * 0.16] as [number, number, number]), 0.02, 30); mesh(cart, w, gold); }

  const load = new THREE.Group(); load.position.set(0, 0.36, -0.06); load.scale.set(1, 0.62, 1); cart.add(load);
  // the sack and everything spilling out of it
  const sack = loft([[0, 0.9, -0.66, 0.2], [0, 1.0, -0.66, 0.54, 0.44], [0.02, 1.35, -0.7, 0.64, 0.52], [0, 1.75, -0.7, 0.55, 0.46], [0, 2.02, -0.68, 0.4, 0.34], [0, 2.12, -0.68, 0.46, 0.4]], 22, 26); { const p = sack.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i) + 0.68, p.getX(i)), y = p.getY(i), k = 1 + 0.035 * Math.sin(a * 7 + y * 3) + 0.02 * Math.sin(a * 13 - y * 5); p.setX(i, p.getX(i) * k); p.setZ(i, -0.68 + (p.getZ(i) + 0.68) * k); } sack.computeVertexNormals(); } mesh(load, sack, burlap); const rope = mesh(load, new THREE.TorusGeometry(0.42, 0.03, 8, 30), gold, 0, 2.02, -0.68); rope.rotation.x = Math.PI / 2; rope.scale.y = 0.86;
  const boxG = new RoundedBoxGeometry(1, 1, 1, 3, 0.04), cols = [["#1d6b46", "#e9c46a"], ["#efe6d6", "#b3121a"], ["#22427d", "#efe6d6"], ["#b3121a", "#e9c46a"], ["#6d2a5c", "#e9c46a"], ["#e0a030", "#8a1a1a"]];
  const gift = (s: number, k: number) => { const g = new THREE.Group(), [a, b] = cols[k % cols.length]; mesh(g, boxG, std(a, 0.5)).scale.setScalar(s); const rb = std(b, 0.35, 0.1); mesh(g, boxG, rb).scale.set(s * 1.02, s * 1.02, s * 0.17); mesh(g, boxG, rb).scale.set(s * 0.17, s * 1.02, s * 1.02); for (const e of [1, -1]) { const o = mesh(g, new THREE.TorusGeometry(s * 0.17, s * 0.05, 6, 14), rb, e * s * 0.16, s * 0.6, 0); o.rotation.set(0.3, 0, e * 0.7); o.scale.y = 0.7; } return g; };
  for (const [x, y, z, s, k] of [[-0.2, 2.24, -0.78, 0.36, 0], [0.2, 2.2, -0.82, 0.32, 1], [0.02, 2.26, -0.5, 0.36, 2], [0.26, 2.42, -0.6, 0.24, 3], [-0.06, 2.5, -0.72, 0.26, 5], [-0.42, 1.9, -1.02, 0.28, 4], [0.5, 1.72, -1.0, 0.3, 3]]) { const g = gift(s, k); g.position.set(x, y, z); g.rotation.set((rnd() - 0.5) * 0.8, rnd() * 3, (rnd() - 0.5) * 0.8); load.add(g); }
  { const cane = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.36, 2, -0.5], [-0.44, 2.5, -0.48], [-0.46, 2.72, -0.48], [-0.56, 2.82, -0.48], [-0.66, 2.7, -0.48]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 40, 0.035, 8), n = cane.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = Math.floor((Math.floor(i / 9) + (i % 9) * 0.5) / 4) % 2; col.set(r ? [0.62, 0.02, 0.03] : [0.92, 0.9, 0.86], i * 3); } cane.setAttribute("color", new THREE.BufferAttribute(col, 3)); mesh(load, cane, std("#ffffff", 0.35, 0, { vertexColors: true })); }

  // ---------- Santa, holding the reins
  const santa = new THREE.Group(); santa.position.set(0, 1.12, 0.34); santa.scale.setScalar(1.22); cart.add(santa);
  mesh(santa, loft([[0, -0.1, 0, 0.3], [0, 0.05, 0, 0.42, 0.36], [0, 0.4, 0, 0.41, 0.35], [0, 0.75, 0.01, 0.31, 0.25], [0, 0.92, 0.02, 0.13, 0.12]], 20, 20), velvet); const belt = mesh(santa, new THREE.TorusGeometry(0.395, 0.045, 8, 30), leather, 0, 0.3, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.86; const neck = mesh(santa, new THREE.TorusGeometry(0.17, 0.06, 10, 22), fur, 0, 0.85, 0.02); neck.rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 1.07, 0.04); head.scale.setScalar(1.12); santa.add(head); mesh(head, new THREE.SphereGeometry(0.19, 20, 16), skin); mesh(head, new THREE.SphereGeometry(0.2, 18, 14), fur, 0, -0.05, -0.02).scale.set(0.98, 0.72, 0.92); mesh(head, loft([[0, -0.02, 0.1, 0.17, 0.1], [0, -0.16, 0.15, 0.17, 0.12], [0, -0.34, 0.12, 0.05]], 14, 12), fur);
  const band = mesh(head, new THREE.TorusGeometry(0.185, 0.066, 10, 26), fur, 0, 0.1, 0); band.rotation.x = Math.PI / 2 - 0.12; const cap = new THREE.Group(); cap.position.y = 0.1; head.add(cap); mesh(cap, loft([[0, 0, 0, 0.19], [0, 0.14, -0.02, 0.165], [0, 0.26, -0.1, 0.12], [0.01, 0.3, -0.24, 0.075], [0.02, 0.26, -0.37, 0.035]], 16, 18), velvet); mesh(cap, new THREE.SphereGeometry(0.075, 14, 12), fur, 0.02, 0.24, -0.41);
  const arm = (s: number) => { const g = new THREE.Group(); g.position.set(s * 0.29, 0.7, 0.02); santa.add(g); mesh(g, loft([[0, 0, 0, 0.13], [s * 0.1, -0.2, 0.12, 0.115], [s * 0.02, -0.24, 0.36, 0.09]], 12, 12), velvet); mesh(g, new THREE.SphereGeometry(0.105, 12, 10), fur, s * 0.02, -0.24, 0.37).scale.set(1, 1, 0.65); mesh(g, new THREE.SphereGeometry(0.08, 12, 10), leather, s * 0.01, -0.24, 0.46); return g; }; arm(-1); const right = arm(1);
  for (const s of [1, -1]) { mesh(root, wire([[s * 0.3, 1.42, 0.86], [s * 0.34, 1.3, 2.4], [s * 0.3, 1.3, 4.5], [s * 0.26, 1.36, 7.1], [s * 0.18, 1.32, 9.7]], 0.014, 60), leather); }
  mesh(root, wire([[0, 0.62, 1.4], [0, 0.86, 3], [0, 0.88, 6], [0, 0.98, 8.6]], 0.024, 30), leather);

  const lamp = new THREE.PointLight("#ffb05a", 9, 7, 1.8); lamp.position.set(0, 2.6, -2.3); root.add(lamp); const over = new THREE.PointLight("#ffcf96", 26, 13, 1.6); over.position.set(0, 4.6, 3.6); root.add(over); const nose = new THREE.PointLight("#ff4a2a", 2.2, 4, 2); nose.position.set(0, 1.7, 11); root.add(nose);
  let toss = 0, bright = 1;
  return {
    root, gift,
    /** where presents leave the sleigh */
    hand: new THREE.Vector3(0.5, 2.1, -0.3), hooves: deer.map((d) => d.home),
    throwOne() { toss = 1; },
    metals: [gold, red],
    /** keep the light on the team the same however large it is drawn */
    grow(s: number) { root.scale.setScalar(s); over.distance = 13 * s; bright = Math.pow(s, 1.6); },
    /** `run` is 1 at full gallop and 0 standing */
    update(t: number, dt: number, still: boolean, run = 1) {
      const T = still ? 0.6 : t; toss = Math.max(0, toss - dt * 2.4);
      for (const d of deer) { const b = T * 8.2 - d.head * 0.9; d.g.position.y = Math.sin(b) * 0.13 * run; d.g.rotation.x = Math.cos(b) * 0.09 * run; for (const l of d.legs) { const a = T * 8.2 - l.phase; l.hip.rotation.x = (Math.sin(a) * (l.back ? 0.72 : 0.8) - (l.back ? -0.1 : 0.12)) * run; l.knee.rotation.x = (l.back ? 0.25 + Math.max(0, Math.cos(a)) * 0.95 : 0.2 + Math.max(0, Math.cos(a)) * 1.25) * run; } }
      cart.position.y = Math.sin(T * 2.1) * 0.05 * run; cart.rotation.x = Math.sin(T * 2.1 + 1) * 0.018 * run; cart.rotation.z = Math.sin(T * 1.4) * 0.02 * run; cap.rotation.set(Math.sin(T * 6) * 0.07, Math.sin(T * 4.3) * 0.16, 0); head.rotation.y = Math.sin(T * 0.8) * 0.12 + toss * 0.4; const k = Math.sin(toss * Math.PI); right.rotation.set(-k * 1.5, 0, k * 1.1); lamp.intensity = 9 + Math.sin(T * 11) * 0.5; over.intensity = 26 * bright;
    },
  };
};
