// Santa's sleigh. It crosses the sky once the tree is lit, and the words turn to gold behind it.
import * as THREE from "three";

const plate = (pts: [number, number][], depth: number, bevel = 0.03) => {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru([...pts.slice(1), pts[0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, -depth / 2); return g;
};
const wire = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 6);

export const makeSleigh = (glow: THREE.Texture) => {
  const root = new THREE.Group(); root.visible = false;
  const mat = (c: string, e: string, k: number) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k, roughness: 0.6 });
  const fur = mat("#8a5a30", "#a8622a", 0.42), horn = mat("#e2c08a", "#d9a050", 0.5), red = mat("#c01f22", "#b01a1a", 0.5), gold = mat("#e7ad45", "#ffab3a", 0.9), white = mat("#ffffff", "#c8d4f0", 0.45), sack = mat("#7a5230", "#7a4a20", 0.4), skin = mat("#e8b48c", "#a86a48", 0.35);
  const body = plate([[-0.42, 0.08], [-0.45, 0.2], [-0.5, 0.29], [-0.38, 0.28], [-0.1, 0.22], [0.2, 0.27], [0.33, 0.47], [0.36, 0.58], [0.46, 0.57], [0.62, 0.47], [0.6, 0.42], [0.48, 0.42], [0.42, 0.28], [0.36, 0.08], [0.1, 0.01], [-0.2, 0.05]], 0.08, 0.05);
  const leg = plate([[-0.05, 0.02], [0.05, 0.02], [0.028, -0.2], [0.03, -0.43], [-0.01, -0.43], [-0.02, -0.2]], 0.02, 0.015);
  const antler = [wire([[0.39, 0.57, 0.03], [0.3, 0.76, 0.1], [0.4, 0.98, 0.14]], 0.014), wire([[0.32, 0.72, 0.09], [0.44, 0.8, 0.12]], 0.011), wire([[0.33, 0.85, 0.12], [0.22, 0.95, 0.14]], 0.011)];
  const legs: { m: THREE.Mesh; phase: number }[] = [], team: THREE.Group[] = [];
  const deer = (x: number, z: number, lead: boolean) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.add(new THREE.Mesh(body, fur));
    for (const a of antler) for (const s of [1, -1]) { const m = new THREE.Mesh(a, horn); m.scale.z = s; g.add(m); }
    ([[0.29, 0.05, 0.05, 0], [0.25, 0.05, -0.05, 0.6], [-0.35, 0.07, 0.05, 3.1], [-0.31, 0.07, -0.05, 3.7]] as const).forEach(([lx, ly, lz, ph]) => { const m = new THREE.Mesh(leg, fur); m.position.set(lx, ly, lz); g.add(m); legs.push({ m, phase: ph + x * 1.3 }); });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 18), red); collar.position.set(0.33, 0.33, 0); collar.rotation.set(Math.PI / 2, 0.75, 0); g.add(collar);
    if (lead) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.35, 0.2) })); n.position.set(0.63, 0.46, 0); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff3a22", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8, fog: false })); h.position.copy(n.position); h.scale.setScalar(0.75); g.add(n, h); }
    root.add(g); team.push(g);
  };
  deer(3.5, 0, true); for (const x of [2.35, 1.2]) for (const z of [0.28, -0.28]) deer(x + z * 0.35, z, false);
  const cart = new THREE.Group(); root.add(cart); cart.position.x = -0.35;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); cart.add(o); return o; };
  add(plate([[-0.5, 0.06], [-0.66, 0.36], [-0.7, 0.68], [-0.58, 0.68], [-0.4, 0.4], [0, 0.32], [0.28, 0.4], [0.42, 0.6], [0.52, 0.58], [0.48, 0.24], [0.32, 0.05], [0, 0.01]], 0.44, 0.04), red);
  for (const z of [-0.24, 0.24]) { add(wire([[-0.72, -0.2, z], [0, -0.21, z], [0.5, -0.17, z], [0.74, 0.03, z], [0.62, 0.17, z]], 0.024), gold); add(wire([[-0.68, 0.68, z], [-0.42, 0.42, z], [0, 0.34, z], [0.28, 0.42, z], [0.46, 0.6, z]], 0.02), gold); for (const x of [-0.36, 0.26]) add(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6), gold, x, -0.08, z); }
  add(new THREE.SphereGeometry(0.27, 16, 12), sack, -0.42, 0.66).scale.set(1, 1.15, 0.85); add(new THREE.SphereGeometry(0.2, 16, 12), red, 0, 0.56).scale.set(0.95, 1.25, 0.95);
  add(new THREE.SphereGeometry(0.105, 14, 10), skin, 0.04, 0.88); add(new THREE.SphereGeometry(0.105, 12, 10), white, 0.075, 0.81).scale.set(0.95, 1.1, 0.95); add(new THREE.TorusGeometry(0.092, 0.03, 8, 16), white, 0.03, 0.95).rotation.x = Math.PI / 2;
  const cap = add(new THREE.ConeGeometry(0.095, 0.26, 12), red, 0, 1.06); cap.rotation.z = 0.5; add(new THREE.SphereGeometry(0.038, 8, 8), white, -0.07, 1.17);
  add(wire([[0.05, 0.7, 0.1], [0.22, 0.66, 0.1], [0.34, 0.72, 0.04]], 0.05), red);
  for (const z of [-0.24, 0.24]) root.add(new THREE.Mesh(wire([[0, 0.72, 0.03], [1, 0.36, z], [2.3, 0.33, z], [3.7, 0.36, z * 0.4]], 0.01), gold));
  const lamp = new THREE.PointLight("#ffb765", 0, 7, 2); lamp.position.set(1, 1.4, 1.8); root.add(lamp);
  return {
    root,
    update(t: number) { if (!root.visible) return; lamp.intensity = 9; for (const l of legs) l.m.rotation.z = Math.sin(t * 9 + l.phase) * 0.75; team.forEach((g, i) => { g.position.y = Math.sin(t * 4.5 - i * 0.9) * 0.05; g.rotation.z = Math.cos(t * 4.5 - i * 0.9) * 0.05; }); cart.position.y = Math.sin(t * 3 - 2.4) * 0.03; },
  };
};
