// The room inside the cabin: a stone fireplace with a real fire, stockings, a small tree and firelight on everything.
// It is only drawn once the door starts to open. Everything is measured from the cabin's own floor.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rng } from "./world";

export const makeHearth = (glow: THREE.Texture, pine: THREE.BufferGeometry) => {
  const root = new THREE.Group(), rnd = rng(11), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); root.visible = false;
  const matte = (color: string, roughness = 0.88) => new THREE.MeshStandardMaterial({ color, roughness, fog: false });
  const put = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.y = ry; root.add(o); return o; };
  /** many small pieces of one shape, each with its own size, turn and colour */
  const many = (g: THREE.BufferGeometry, mat: THREE.Material, list: { at: [number, number, number]; size?: [number, number, number]; turn?: [number, number, number]; color?: string }[]) => {
    const o = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((k, i) => { m.compose(new THREE.Vector3(...k.at), q.setFromEuler(e.set(...(k.turn ?? [0, 0, 0]))), k.size ? new THREE.Vector3(...k.size) : one); o.setMatrixAt(i, m); o.setColorAt(i, c.set(k.color ?? "#ffffff")); });
    o.frustumCulled = false; root.add(o); return o;
  };
  const block = new RoundedBoxGeometry(1, 1, 1, 3, 0.12), hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%)`;

  // walls of round logs, a plank floor, a low ceiling
  const log = new THREE.CylinderGeometry(0.115, 0.115, 1, 12).rotateZ(Math.PI / 2), wood = matte("#ffffff", 0.8);
  many(log, wood, Array.from({ length: 33 }, (_, i) => { const side = Math.floor(i / 11), y = 0.1 + (i % 11) * 0.205, color = hsl(24 + rnd() * 5, 46, 24 + rnd() * 7); return side === 0 ? { at: [0, y, -1.22] as [number, number, number], size: [3.8, 1, 1] as [number, number, number], color } : { at: [side === 1 ? -1.8 : 1.8, y, 0] as [number, number, number], size: [2.5, 1, 1] as [number, number, number], turn: [0, Math.PI / 2, 0] as [number, number, number], color }; }));
  many(block, matte("#ffffff", 0.7), Array.from({ length: 13 }, (_, i) => ({ at: [-1.68 + i * 0.28, -0.02, 0.05], size: [0.272, 0.07, 2.7], color: hsl(25 + rnd() * 4, 44, 27 + rnd() * 8) })));
  put(new THREE.PlaneGeometry(3.8, 2.8).rotateX(Math.PI / 2), matte("#2b170c"), 0, 2.2, 0);

  // the chimney: rough stones, one by one, leaving an arch for the fire
  const stones: Parameters<typeof many>[2] = [], arch = (x: number, y: number) => Math.abs(x) < 0.37 && y < 0.5 + Math.sqrt(Math.max(0, 1 - (x / 0.37) ** 2)) * 0.2;
  for (let r = 0, y = 0.02; y < 2.15; r++) { const h = 0.13 + rnd() * 0.035, w = y > 1.22 ? 0.52 : 0.74; let x = -w; while (x < w - 0.04) { const l = Math.min(w - x, 0.17 + rnd() * 0.16); if (!arch(x + l / 2, y + h / 2) && !(arch(x, y + h / 2) && arch(x + l, y + h / 2))) stones.push({ at: [x + l / 2, y + h / 2, -0.98 + rnd() * 0.035], size: [l * 0.95, h * 0.93, 0.36], turn: [0, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05], color: hsl(18 + rnd() * 20, 7 + rnd() * 9, 33 + rnd() * 21) }); x += l; } y += h; }
  many(block, matte("#ffffff", 0.95), stones); put(new THREE.BoxGeometry(1.4, 1.2, 0.2), matte("#1d1512", 1), 0, 0.6, -1.08);
  const soot = new THREE.MeshBasicMaterial({ color: "#120502", fog: false }); put(new THREE.PlaneGeometry(0.86, 0.8), soot, 0, 0.36, -0.975);
  put(new RoundedBoxGeometry(1.5, 0.07, 0.34, 3, 0.02), matte("#5b5250", 0.9), 0, 0.045, -0.68);
  put(new RoundedBoxGeometry(1.72, 0.1, 0.46, 4, 0.025), matte("#6a3a1c", 0.55), 0, 1.24, -0.9);

  // garland along the shelf, with little lamps in it
  const needle = new THREE.ConeGeometry(0.0075, 0.12, 5), hang = (f: number) => 1.2 - Math.sin(f * Math.PI * 3) ** 2 * 0.09, along = (f: number) => -0.84 + f * 1.68;
  many(needle, matte("#ffffff"), Array.from({ length: 900 }, () => { const f = rnd(); return { at: [along(f), hang(f) + 0.06 + (rnd() - 0.5) * 0.05, -0.66 + (rnd() - 0.5) * 0.05] as [number, number, number], turn: [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3] as [number, number, number], color: hsl(140 + rnd() * 18, 40, 17 + rnd() * 14) }; }));
  const lampColors = [[2.4, 1.35, 0.45], [2.4, 0.5, 0.32], [2.2, 1.7, 1], [0.55, 1.8, 0.95]], bead = new THREE.SphereGeometry(0.017, 10, 8);
  const lamp = (x: number, y: number, z: number, k: number, r = 1) => { const t = lampColors[k % 4], o = put(bead, new THREE.MeshBasicMaterial({ color: new THREE.Color(...(t as [number, number, number])), fog: false }), x, y, z); o.scale.setScalar(r); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(t[0] / 2.4, t[1] / 2.4, t[2] / 2.4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: false })); s.position.set(x, y, z + 0.02); s.scale.setScalar(0.15 * r); root.add(s); };
  for (let i = 0; i < 14; i++) { const f = (i + 0.5) / 14; lamp(along(f), hang(f) + 0.055, -0.61, i); }
  // candles on the shelf
  for (const [x, h] of [[-0.61, 0.2], [-0.74, 0.13], [0.64, 0.17]]) { put(new THREE.CylinderGeometry(0.032, 0.034, h, 14), matte("#f3e3c8", 0.6), x, 1.29 + h / 2, -0.88); lamp(x, 1.32 + h, -0.88, 0, 0.9); }

  // three stockings
  const leg = new THREE.Shape(); leg.moveTo(-0.045, 0); leg.lineTo(0.045, 0); leg.lineTo(0.047, -0.15); leg.quadraticCurveTo(0.06, -0.19, 0.115, -0.2); leg.quadraticCurveTo(0.155, -0.215, 0.14, -0.25); leg.quadraticCurveTo(0.12, -0.275, 0.05, -0.268); leg.quadraticCurveTo(-0.045, -0.265, -0.05, -0.19); leg.closePath();
  const sock = new THREE.ExtrudeGeometry(leg, { depth: 0.03, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 10 }), cuff = new RoundedBoxGeometry(0.135, 0.07, 0.09, 4, 0.03), wool = matte("#e9dcc8", 1);
  for (const [x, color, tilt] of [[-0.55, "#8f1f1f", 0.05], [0, "#1f5a38", -0.03], [0.5, "#8f1f1f", 0.04]] as [number, string, number][]) { const g = new THREE.Group(); g.add(new THREE.Mesh(sock, matte(color, 0.95))); const k = new THREE.Mesh(cuff, wool); k.position.set(0, 0.01, 0.015); g.add(k); g.position.set(x, 1.09, -0.7); g.rotation.z = tilt; root.add(g); }

  // logs on the fire, and a stack of them beside it
  const billet = new THREE.CylinderGeometry(0.052, 0.056, 0.42, 12).rotateZ(Math.PI / 2), bark = matte("#ffffff", 0.95), char = new THREE.MeshStandardMaterial({ color: "#24110a", emissive: "#ff4a10", emissiveIntensity: 0.35, roughness: 1, fog: false });
  for (const [y, z, r] of [[0.13, -0.86, 0.1], [0.13, -0.75, -0.12], [0.215, -0.81, 0.3]]) put(billet, char, 0, y, z, r);
  many(billet.clone().rotateY(Math.PI / 2), bark, Array.from({ length: 15 }, (_, i) => { const r = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4, k = i - [0, 5, 9, 12, 14][r]; return { at: [-1.46 + r * 0.057 + k * 0.114, 0.075 + r * 0.1, -0.83 + rnd() * 0.05] as [number, number, number], color: hsl(26 + rnd() * 6, 38, 25 + rnd() * 16) }; }));

  // a round rug, a small tree and two parcels
  for (const [r, color, y] of [[0.64, "#3f2a1d", 0.018], [0.61, "#5f2a20", 0.0205], [0.47, "#6d3626", 0.023], [0.33, "#5f2a20", 0.0255], [0.19, "#6d3626", 0.028]] as [number, string, number][]) put(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), matte(color, 1), 0, y, -0.02);
  const fir = put(pine, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, fog: false, color: "#5fa566" }), 1.24, 0.12, -0.72); fir.scale.set(1.5, 1.35, 1.5);
  for (let i = 0; i < 26; i++) { const f = i / 26, a = i * 2.05 + 1, r = 0.37 * (1 - f * 0.93); lamp(1.24 + Math.cos(a) * r, 0.36 + f * 1.02, -0.72 + Math.sin(a) * r, i, 0.9); } lamp(1.24, 1.53, -0.72, 0, 2.2);
  for (const [x, z, s, a, b] of [[0.93, -0.36, 0.19, "#8f1f1f", "#e6c47a"], [1.16, -0.24, 0.14, "#27503c", "#efe2ca"]] as [number, number, number, string, string][]) { put(new RoundedBoxGeometry(s, s * 0.8, s, 3, 0.012), matte(a, 0.6), x, 0.02 + s * 0.4, z, 0.4); for (const w of [0, 1]) put(new THREE.BoxGeometry(w ? s * 1.02 : s * 0.16, s * 0.82, w ? s * 0.16 : s * 1.02), matte(b, 0.5), x, 0.02 + s * 0.4, z, 0.4); }

  // the fire: noise that climbs, thinner towards the top
  const u = { uT: { value: 0 } }, fire = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float uT;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.29+n(p*4.3+7.)*.16; }
      void main(){ vec2 p=v; p.x+=(fb(vec2(v.x*3.,v.y*2.-uT*1.3))-.5)*.32*v.y; float x=abs(p.x-.5)*2.; float tongue=.55+.45*fb(vec2(p.x*5.,uT*.9)); float shape=(1.-smoothstep(.15,.9,x))*tongue; float k=shape*1.5-v.y*1.15-(fb(vec2(p.x*7.,v.y*4.-uT*2.6))-.35)*.75; k=clamp(k*1.9,0.,1.)*smoothstep(0.,.1,v.y);
        vec3 c=mix(vec3(.85,.12,.015),vec3(1.25,.42,.06),smoothstep(.05,.5,k)); c=mix(c,vec3(1.45,.95,.36),smoothstep(.55,1.,k)); gl_FragColor=vec4(c,k*.8); }` });
  for (const [z, w, h, x] of [[-0.86, 0.62, 0.6, 0], [-0.78, 0.5, 0.46, 0.03]]) { const o = put(new THREE.PlaneGeometry(w, h), fire, x, 0.1 + h / 2, z); o.renderOrder = 5; }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff7a2a", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.2, fog: false })); halo.position.set(0, 0.34, -0.6); halo.scale.set(1.5, 1.2, 1); root.add(halo);

  // two lights that are always in the scene, so that opening the door never makes it stutter
  const flame = new THREE.PointLight("#ff8636", 0, 5, 2), room = new THREE.PointLight("#ffb978", 0, 4.5, 2); flame.position.set(0, 0.42, -0.42); room.position.set(0.25, 1.75, 0.35);
  return {
    root, lights: [flame, room],
    update(t: number, open: number) { root.visible = open > 0; if (!open) { flame.intensity = room.intensity = 0; return; } u.uT.value = t; const f = 1 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + 0.06 * Math.sin(t * 17); flame.intensity = 1.5 * f * open; room.intensity = 1.9 * open; halo.material.opacity = 0.2 * f; char.emissiveIntensity = 0.35 * f; },
  };
};
