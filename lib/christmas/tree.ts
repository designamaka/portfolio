// The Christmas tree. It starts dark: every snowball that hits it wakes up more of its lights.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, rng, smooth, snowMaterial } from "./world";

export const TREE_H = 5.05;
const BASE = 0.62;
export const treeRadius = (y: number) => 1.92 * Math.pow(clamp(1 - (y - BASE) / (TREE_H - BASE), 0, 1), 0.86) + 0.05;

const sprigGeometry = () => {
  const parts: THREE.BufferGeometry[] = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), rnd = rng(4);
  const needle = (x: number, dir: THREE.Vector3, len: number) => {
    const c = new THREE.ConeGeometry(0.0125, len, 3, 1, true); c.translate(0, len / 2, 0);
    c.applyQuaternion(q.setFromUnitVectors(up, dir.normalize())); c.translate(x, 0, 0); parts.push(c);
  };
  for (let i = 0; i < 13; i++) {
    const x = 0.02 + i * 0.036, l = 0.17 * (1 - i / 22);
    for (const s of [-1, 1]) needle(x, new THREE.Vector3(0.95, 0.12 + rnd() * 0.16, s * (0.8 + rnd() * 0.3)), l);
    needle(x, new THREE.Vector3(1, 0.75, (rnd() - 0.5) * 0.8), l * 0.8);
  }
  const stem = new THREE.CylinderGeometry(0.006, 0.012, 0.5, 3, 1, true); stem.rotateZ(-Math.PI / 2); stem.translate(0.25, 0, 0); parts.push(stem);
  return mergeGeometries(parts);
};

export const makeTree = (glow: THREE.Texture, small: boolean) => {
  const group = new THREE.Group(), rnd = rng(8);
  const sprigs: THREE.Matrix4[] = [], tints: THREE.Color[] = [], clumps: THREE.Matrix4[] = [], tips: THREE.Vector3[] = [];
  const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const levels = small ? 19 : 25;
  for (let l = 0; l < levels; l++) {
    const f = l / (levels - 1), y = BASE + 0.1 + Math.pow(f, 0.94) * (TREE_H - BASE - 0.25), R = treeRadius(y) * (0.93 + rnd() * 0.1), n = Math.round(5 + (1 - f) * 9), off = rnd() * 6.3;
    for (let b = 0; b < n; b++) {
      const a = off + (b / n) * 6.283 + (rnd() - 0.5) * 0.25, len = R * (0.86 + rnd() * 0.22), droop = 0.24 + 0.1 * rnd();
      const at = (s: number) => v.set(Math.cos(a) * len * s, y - droop * len * Math.pow(s, 1.5) * 0.9 + 0.1 * Math.pow(s, 4) * len, Math.sin(a) * len * s);
      const steps = Math.max(2, Math.round(len * 3.4));
      for (let k = 0; k < steps; k++) {
        const s = (k + 0.7) / steps, size = (0.62 + 0.5 * (1 - f)) * (1.12 - 0.35 * s) * (small ? 1.15 : 1);
        for (const side of k === steps - 1 ? [-0.5, 0, 0.5] : [-0.75, 0.75]) {
          const p = at(s).clone(); e.set((rnd() - 0.5) * 0.4, -a - side + (rnd() - 0.5) * 0.2, -0.2 - s * 0.26, "YXZ");
          sprigs.push(new THREE.Matrix4().compose(p, q.setFromEuler(e), sc.setScalar(size)));
          tints.push(new THREE.Color().setHSL(0.40 + rnd() * 0.035, 0.52, 0.105 + 0.075 * s + rnd() * 0.03));
        }
        if (s > 0.42 && rnd() < (Math.sin(a) > 0.86 ? 0.2 : 0.62)) {
          const p = at(Math.min(1, s + 0.04)).clone(); p.y += 0.045; e.set(0, -a, -0.26, "YXZ");
          clumps.push(new THREE.Matrix4().compose(p, q.setFromEuler(e), sc.set(0.19 + rnd() * 0.13, 0.055 + rnd() * 0.04, 0.1 + rnd() * 0.07).multiplyScalar(0.75 + 0.5 * (1 - f))));
        }
      }
      tips.push(at(0.97).clone());
    }
  }
  const needles = new THREE.InstancedMesh(sprigGeometry(), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78, side: THREE.DoubleSide }), sprigs.length);
  sprigs.forEach((m, i) => { needles.setMatrixAt(i, m); needles.setColorAt(i, tints[i]); });
  needles.castShadow = needles.receiveShadow = true; group.add(needles);

  const cg = new THREE.IcosahedronGeometry(1, 3), cp = cg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = 1 + 0.16 * Math.sin(x * 4 + 1) * Math.cos(z * 5) + 0.08 * Math.sin(y * 9 + x * 6); cp.setXYZ(i, x * k, Math.max(y * k, -0.35), z * k); }
  cg.computeVertexNormals();
  const snow = new THREE.InstancedMesh(cg, snowMaterial({ scale: 2.4 }), clumps.length);
  clumps.forEach((m, i) => snow.setMatrixAt(i, m)); snow.castShadow = snow.receiveShadow = true; group.add(snow);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, TREE_H - 0.3, 9), new THREE.MeshStandardMaterial({ color: "#3a2519", roughness: 1 })); trunk.position.y = (TREE_H - 0.3) / 2 - 0.1; trunk.castShadow = true; group.add(trunk);
  // a dark heart, so you never see straight through the tree
  const heart = new THREE.Mesh(new THREE.ConeGeometry(1.05, TREE_H - 1.2, 14), new THREE.MeshStandardMaterial({ color: "#04110d", roughness: 1 })); heart.position.y = BASE + 0.35 + (TREE_H - 1.2) / 2 - 0.25; group.add(heart);

  // ---------- the string of lights
  const N = small ? 190 : 270, pos: THREE.Vector3[] = [], tone: THREE.Color[] = [];
  let ang = 0.6;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), y = BASE + 0.05 + (1 - Math.pow(1 - f, 1.32)) * (TREE_H - BASE - 0.4), r = treeRadius(y) * 0.98 + 0.03;
    ang += 0.145 / Math.max(0.2, r * 0.82) * (small ? 1.35 : 1);
    pos.push(new THREE.Vector3(Math.cos(ang) * r, y - 0.2 * r + Math.sin(i * 1.9) * 0.035, Math.sin(ang) * r));
    tone.push(i % 7 === 3 ? new THREE.Color(3.4, 0.42, 0.24) : i % 7 === 6 ? new THREE.Color(2.7, 2.3, 1.75) : new THREE.Color(3.3, 1.62, 0.5));
  }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.031, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }), N);
  const m4 = new THREE.Matrix4(), off = new THREE.Color("#1a2138");
  pos.forEach((p, i) => { bulbs.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); bulbs.setColorAt(i, off); });
  group.add(bulbs);
  const halo = new THREE.BufferGeometry().setFromPoints(pos), haloCol = new Float32Array(N * 3);
  halo.setAttribute("color", new THREE.BufferAttribute(haloCol, 3));
  const halos = new THREE.Points(halo, new THREE.PointsMaterial({ map: glow, size: 0.62, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2, fog: false })); group.add(halos);

  // ---------- baubles
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 16), new THREE.MeshStandardMaterial({ metalness: 0.92, roughness: 0.2, envMapIntensity: 1.5 }), small ? 34 : 52);
  const outer = tips.filter((p) => p.y < TREE_H - 0.7), tintB = ["#c4161c", "#d99b32", "#c4161c", "#dfe7f5", "#a50f1a"];
  for (let i = 0; i < baubles.count; i++) { const p = outer[Math.floor((i / baubles.count) * outer.length)], s = 0.075 + rnd() * 0.05; m4.makeScale(s, s, s); m4.setPosition(p.x * 0.97, p.y - s - 0.03, p.z * 0.97); baubles.setMatrixAt(i, m4); baubles.setColorAt(i, new THREE.Color(tintB[i % tintB.length])); }
  group.add(baubles);

  // ---------- the star
  const ss = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.135 : 0.32, a = Math.PI / 2 + (i * Math.PI) / 5; if (i) ss.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ss.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ss.closePath();
  const sg = new THREE.ExtrudeGeometry(ss, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 2 }); sg.translate(0, 0, -0.015);
  const starMat = new THREE.MeshStandardMaterial({ color: "#e0a53c", metalness: 0.75, roughness: 0.3, emissive: "#ffae3a", emissiveIntensity: 0.04 });
  const star = new THREE.Mesh(sg, starMat); star.position.y = TREE_H + 0.18; group.add(star);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ffc061", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); flare.position.copy(star.position); flare.scale.setScalar(5); group.add(flare);

  // ---------- presents, half buried
  const gifts: [number, number, number, number, number, string, string][] = [[-1.25, 1.35, 0.62, 0.46, 0.4, "#a4161f", "#f1d9a8"], [-0.55, 1.75, 0.42, 0.34, -0.3, "#e9e4d8", "#a4161f"], [1.15, 1.45, 0.56, 0.52, -0.5, "#1d4a3a", "#e2b45a"], [0.55, 1.85, 0.36, 0.3, 0.6, "#d6a343", "#7e1016"]];
  const present = (x: number, z: number, w: number, h: number, r: number, c: string, rib: string) => {
    const g = new THREE.Group(), box = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }), rb = new THREE.MeshStandardMaterial({ color: rib, roughness: 0.35, metalness: 0.25 });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.BoxGeometry(w, h, w), box, h / 2); add(new THREE.BoxGeometry(w * 1.07, h * 0.2, w * 1.07), box, h * 0.93);
    add(new THREE.BoxGeometry(w * 0.16, h * 1.045, w * 1.09), rb, h / 2 + 0.012); add(new THREE.BoxGeometry(w * 1.09, h * 1.045, w * 0.16), rb, h / 2 + 0.012);
    for (const s of [-1, 1]) { const b = add(new THREE.TorusGeometry(w * 0.15, w * 0.045, 7, 16), rb, h * 1.1 + w * 0.09); b.position.x = s * w * 0.14; b.rotation.set(0.3, 0.5 * s, 0.7 * s); }
    g.position.set(x, 0, z); g.rotation.y = r; return g;
  };
  const presents = gifts.map((g) => { const p = present(...g); group.add(p); return p; });

  // ---------- light it throws on the snow
  const lamps = [new THREE.PointLight("#ffb452", 0, 14, 2), new THREE.PointLight("#ffbc5c", 0, 11, 2), new THREE.PointLight("#ffb452", 0, 12, 2)];
  lamps[0].position.set(0.2, 2.1, 4.1); lamps[1].position.set(-3.1, 2.6, 2.4); lamps[2].position.set(3.1, 1.9, 2.4); lamps.forEach((l) => group.add(l));

  const on = new Float32Array(N), at = new Float32Array(N).fill(Infinity), c = new THREE.Color();
  let lit = 0, star01 = 0, shake = 0, shakeV = 0, flash = 0, starOn = false;
  return {
    group, presents, starPos: star.position,
    get progress() { return lit / N; },
    /** wake the lights nearest to where the snowball landed (point is relative to the tree) */
    ignite(p: THREE.Vector3, share: number, t: number) {
      const asleep = pos.map((b, i) => [b.distanceTo(p), i] as const).filter(([, i]) => at[i] === Infinity).sort((a, b) => a[0] - b[0]).slice(0, Math.ceil(N * share));
      asleep.forEach(([d, i]) => { at[i] = t + 0.05 + d * 0.24; }); lit += asleep.length; flash = 1; return lit >= N - 0.5;
    },
    shake(v: number) { shakeV += v; },
    lightStar() { starOn = true; },
    update(t: number, dt: number, still: boolean) {
      shakeV += (-130 * shake - 6 * shakeV) * dt; shake += shakeV * dt; group.rotation.z = shake; group.rotation.x = -Math.abs(shake) * 0.4;
      flash = Math.max(0, flash - dt * 1.4);
      let sum = 0;
      for (let i = 0; i < N; i++) {
        if (t >= at[i]) on[i] = Math.min(1, on[i] + dt * 4.5);
        const pop = on[i] > 0 && t - at[i] < 0.5 ? 1 + 1.6 * (1 - (t - at[i]) / 0.5) : 1, tw = still ? 0.9 : 0.76 + 0.24 * Math.sin(t * 2.1 + i * 2.4) * Math.sin(t * 0.8 + i);
        const k = on[i] * tw * pop; sum += on[i];
        c.copy(off).lerp(tone[i], Math.min(1, on[i])).multiplyScalar(on[i] > 0 ? tw * pop : 1); bulbs.setColorAt(i, c);
        haloCol[i * 3] = tone[i].r * 0.3 * k; haloCol[i * 3 + 1] = tone[i].g * 0.3 * k; haloCol[i * 3 + 2] = tone[i].b * 0.3 * k;
      }
      bulbs.instanceColor!.needsUpdate = true; halo.attributes.color.needsUpdate = true;
      const warm = sum / N;
      star01 = Math.min(1, star01 + (starOn ? dt * 1.2 : 0));
      starMat.emissiveIntensity = 0.04 + star01 * 1.5; star.rotation.y = still ? 0 : t * 0.5;
      flare.material.opacity = star01 * (0.34 + 0.05 * Math.sin(t * 3)); flare.scale.setScalar(3.4 + 1.6 * smooth(0, 1, star01));
      lamps[0].intensity = warm * 11 + star01 * 2.5 + flash * 4; lamps[1].intensity = warm * 7; lamps[2].intensity = warm * 8;
      return warm;
    },
  };
};
export type Tree = ReturnType<typeof makeTree>;
