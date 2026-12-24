// The town. Every house stands on the stroke of a letter, so from high up the lit windows spell the greeting.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { DARK, EXT, landAt, LIGHT, MOON, rng, world } from "./util";

export type House = { x: number; y: number; z: number; rot: number; size: number; kind: number; seed: number; line: number; at: number; index: number };
const WIDTH = 232, GAP = 4.15, DEEP = 1.18, PX = 4;

// ---------- where the houses go
const plan = (font: string) => {
  const cw = EXT.x * 2 * PX, ch = EXT.z * 2 * PX, c = document.createElement("canvas"); c.width = cw; c.height = ch; const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `400 100px ${font}`; const em = (WIDTH / g.measureText("Christmas").width) * 100 * PX; g.font = `400 ${em / DEEP}px ${font}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff";
  const pitch = em * 1.24, lines = ["Merry", "Christmas"].map((w, i) => { const y = ch / 2 - pitch * 0.18 + i * pitch * 0.98 - pitch * 0.16; g.save(); g.translate(cw / 2, y); g.scale(DEEP, DEEP * 1.08); g.fillText(w, 0, 0); g.restore(); return y; });
  const d = g.getImageData(0, 0, cw, ch).data, N = cw * ch, inn = new Float32Array(N), out = new Float32Array(N);
  // how far every point is from the edge of a letter, inside and out
  const far = (a: Float32Array, inside: boolean) => {
    for (let i = 0; i < N; i++) a[i] = d[i * 4 + 3] > 127 === inside ? 1e6 : 0;
    const w = cw, D = 1.4142; for (let y = 1; y < ch - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; a[i] = Math.min(a[i], a[i - 1] + 1, a[i - w] + 1, a[i - w - 1] + D, a[i - w + 1] + D); }
    for (let y = ch - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; a[i] = Math.min(a[i], a[i + 1] + 1, a[i + w] + 1, a[i + w + 1] + D, a[i + w - 1] + D); }
  };
  far(inn, true); far(out, false);
  const at = (a: Float32Array, x: number, z: number) => { const i = Math.round((x + EXT.x) * PX), j = Math.round((z + EXT.z) * PX); return i < 2 || j < 2 || i > cw - 3 || j > ch - 3 ? 99 : a[j * cw + i] / PX; };
  // first along the inside of the outline, so the letters stay crisp, then the middle of the strokes
  const rnd = rng(20261225), pts: { x: number; z: number; k: number }[] = [];
  for (let j = 2; j < ch - 2; j += 2) for (let i = 2; i < cw - 2; i += 2) { const v = inn[j * cw + i] / PX; if (v > 0.9) pts.push({ x: i / PX - EXT.x, z: j / PX - EXT.z, k: Math.abs(v - 1.7) + rnd() * 0.25 }); }
  pts.sort((a, b) => a.k - b.k);
  const cell = GAP, grid = new Map<string, { x: number; z: number }[]>(), kept: { x: number; z: number }[] = [];
  for (const p of pts) { const cx = Math.floor(p.x / cell), cz = Math.floor(p.z / cell); let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const q of grid.get(`${cx + a},${cz + b}`) ?? []) if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < GAP * GAP) { ok = false; break; } if (!ok) continue; const key = `${cx},${cz}`; grid.set(key, [...(grid.get(key) ?? []), p]); kept.push(p); }
  const split = (lines[0] + lines[1] - em * 0.42) / 2 / PX - EXT.z;
  const houses: House[] = kept.map((p, index) => {
    const e = 0.75, gx = at(inn, p.x + e, p.z) - at(inn, p.x - e, p.z) - at(out, p.x + e, p.z) + at(out, p.x - e, p.z), gz = at(inn, p.x, p.z + e) - at(inn, p.x, p.z - e) - at(out, p.x, p.z + e) + at(out, p.x, p.z - e);
    return { x: p.x, z: p.z, y: landAt(p.x, p.z) - 0.12, rot: Math.atan2(-gx, -gz) + (rnd() - 0.5) * 0.3, size: 0.9 + rnd() * 0.22, kind: Math.floor(rnd() * 3), seed: rnd(), line: p.z < split ? 0 : 1, at: DARK, index };
  });
  return { houses, outside: (x: number, z: number) => at(out, x, z) };
};

// ---------- one house
const WALL = 1, WINDOW = 2, SNOW = 3, BULB = 4, BRICK = 5, WOOD = 0;
const part = (list: THREE.BufferGeometry[], g0: THREE.BufferGeometry, kind: number, color = "#ffffff", m?: THREE.Matrix4) => {
  const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]);
  g.setAttribute("aCol", new THREE.BufferAttribute(col, 3)); g.setAttribute("aPart", new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "aCol", "aPart"].includes(k)) g.deleteAttribute(k); list.push(g);
};
const move = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const wing = (list: THREE.BufferGeometry[], w: number, d: number, h: number, rise: number, at: THREE.Matrix4, few: boolean, front: boolean) => {
  const put = (g: THREE.BufferGeometry, k: number, c: string, m = new THREE.Matrix4()) => part(list, g, k, c, at.clone().multiply(m));
  const s = new THREE.Shape(); s.moveTo(-w / 2, -0.8); s.lineTo(w / 2, -0.8); s.lineTo(w / 2, h); s.lineTo(0, h + rise); s.lineTo(-w / 2, h); s.closePath(); put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), WALL, "#ffffff", move(0, 0, -d / 2));
  const chevron = (o: number, th: number, lift: number) => { const k = rise / (w / 2), x = w / 2 + o, y = h - o * k + lift, r = new THREE.Shape(); r.moveTo(-x, y); r.lineTo(0, h + rise + lift); r.lineTo(x, y); r.lineTo(x, y + th * 0.75); r.quadraticCurveTo(x * 0.5, (y + h + rise + lift) / 2 + th * 1.25, 0, h + rise + lift + th * 1.25); r.quadraticCurveTo(-x * 0.5, (y + h + rise + lift) / 2 + th * 1.25, -x, y + th * 0.75); r.closePath(); return r; };
  put(new THREE.ExtrudeGeometry(chevron(0.3, 0.06, 0), { depth: d + 0.46, bevelEnabled: false, curveSegments: 1 }), WOOD, "#2c1a12", move(0, 0, -d / 2 - 0.23));
  put(new THREE.ExtrudeGeometry(chevron(0.3, 0.24, 0.07), { depth: d + 0.42, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 2, curveSegments: few ? 3 : 5 }), SNOW, "#ffffff", move(0, 0, -d / 2 - 0.21));
  const pane = (x: number, y: number, z: number, ry: number, ww = 0.46, hh = 0.62) => { put(new THREE.PlaneGeometry(ww, hh), WINDOW, "#ffffff", move(x, y, z, ry)); const sill = new THREE.BoxGeometry(ww + 0.12, 0.07, 0.12); put(sill, SNOW, "#ffffff", move(x + Math.sin(ry) * 0.05, y - hh / 2 - 0.02, z + Math.cos(ry) * 0.05, ry)); };
  const floors = h > 2 ? [0.78, 1.85] : [0.82];
  for (const y of floors) { for (const z of d > 2.2 ? [-d * 0.25, d * 0.25] : [0]) { pane(w / 2 + 0.02, y, z, Math.PI / 2); pane(-w / 2 - 0.02, y, z, -Math.PI / 2); } for (const x of [-w * 0.27, w * 0.27]) { pane(x, y, -d / 2 - 0.02, Math.PI); pane(x, y, d / 2 + 0.02, 0, 0.44); } }
  pane(0, h + rise * 0.36, d / 2 + 0.02, 0, 0.4, 0.46); pane(0, h + rise * 0.36, -d / 2 - 0.02, Math.PI, 0.4, 0.46);
  if (front) { put(new THREE.BoxGeometry(0.46, 1, 0.08), WOOD, "#6d1d1a", move(0, 0.5, d / 2 + 0.03)); put(new THREE.BoxGeometry(0.74, 0.1, 0.42), SNOW, "#ffffff", move(0, 1.12, d / 2 + 0.2)); put(new THREE.TorusGeometry(0.12, 0.045, 5, 10), WOOD, "#1f5a35", move(0, 0.72, d / 2 + 0.1)); }
  // a string of lights along the edges of the roof
  const cols = ["#ffb545", "#ff4a3a", "#ffd98a", "#46d18b", "#ffb545", "#5aa2ff"], k = rise / (w / 2), o = 0.33, step = few ? 0.55 : 0.36; let i = 0;
  const bulb = (x: number, y: number, z: number) => put(new THREE.OctahedronGeometry(few ? 0.085 : 0.07), BULB, cols[i++ % cols.length], move(x, y, z));
  for (const e of [-1, 1]) { for (let z = -d / 2 - 0.2; z <= d / 2 + 0.2; z += step) bulb(e * (w / 2 + o), h - o * k - 0.02, z); const run = Math.hypot(w / 2 + o, rise + o * k); for (let q = step / 2; q < run; q += step) for (const f of [-1, 1]) { const u = q / run; bulb(e * (w / 2 + o) * (1 - u), h - o * k + (rise + o * k) * u - 0.02, f * (d / 2 + 0.27)); } }
};
/** where the chimney stands on each kind of house: x, height of its top, z */
export const CHIMNEY: [number, number, number][] = [[0.72, 3.5, -0.5], [0.55, 4.7, -0.55], [0.72, 3.6, -0.7]];
const house = (kind: number, few: boolean) => {
  const list: THREE.BufferGeometry[] = [], I = new THREE.Matrix4();
  if (kind === 0) wing(list, 2.9, 2.5, 1.5, 1.35, I, few, true); else if (kind === 1) wing(list, 2.4, 2.4, 2.55, 1.4, I, few, true); else { wing(list, 2.7, 2.9, 1.5, 1.4, I, few, true); wing(list, 1.6, 1.5, 1.25, 0.95, move(1.35, 0, 0.5, Math.PI / 2), true, false); }
  const [cx, top, cz] = CHIMNEY[kind]; part(list, new THREE.BoxGeometry(0.74, 1.9, 0.74), BRICK, "#6b3427", move(cx, top - 0.95, cz)); part(list, new THREE.BoxGeometry(0.88, 0.14, 0.88), BRICK, "#54281f", move(cx, top - 0.05, cz)); part(list, new THREE.BoxGeometry(0.9, 0.09, 0.9), SNOW, "#ffffff", move(cx, top + 0.05, cz));
  part(list, new THREE.PlaneGeometry(0.52, 0.52).rotateX(-Math.PI / 2), WOOD, "#050304", move(cx, top + 0.1, cz));
  return mergeGeometries(list, false)!;
};

const houseMaterial = () => new THREE.ShaderMaterial({ uniforms: world,
  vertexShader: `attribute float aPart,aT,aSeed; attribute vec3 aCol; varying vec3 vN,vP,vC,vL; varying vec2 vU; varying float vPart,vOn,vS,vFlash; uniform float uTime;
    void main(){ float a=uTime-aT; vOn=smoothstep(0.,.5,a); float live=step(0.,a), k=live*exp(-a*4.5)*sin(a*15.); vFlash=live*exp(-a*2.6); vec3 p=position; p.y*=1.+.2*k; p.xz*=1.-.1*k; if(aPart>3.5&&aPart<4.5) p+=normal*.03*vFlash;
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vP=w.xyz; vL=position; vN=normalize(mat3(instanceMatrix)*normal); vC=aCol; vU=uv; vPart=aPart; vS=aSeed; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vN,vP,vC,vL; varying vec2 vU; varying float vPart,vOn,vS,vFlash; ${LIGHT}
    void main(){ shaftCut(vP); vec3 N=normalize(vN), V=normalize(cameraPosition-vP), c; float s=fract(vS*7.3), warm=vOn*(1.+vFlash*1.2)*.7; vec3 gold=vec3(1.,.52,.17);
      if(vPart<.5){ c=lit(N,vC,vP,1.)+vC*gold*.35*warm; }
      else if(vPart<1.5){ vec3 a=s<.24?vec3(.42,.065,.05):s<.44?vec3(.55,.30,.09):s<.62?vec3(.50,.42,.32):s<.8?vec3(.16,.24,.20):vec3(.24,.12,.07); float pl=fract(vL.y*4.4); a*=.72+.28*smoothstep(0.,.12,pl)*(.9+.1*n2(vL.xy*9.)); a*=.55+.45*smoothstep(-.1,.7,vL.y); c=lit(N,a,vP,1.)+a*gold*(.32+.35*smoothstep(1.,2.4,vL.y))*warm; }
      else if(vPart<2.5){ vec2 q=abs(vU-.5); float fr=max(step(.42,q.x),step(.44,q.y)), mu=max(step(q.x,.03),step(q.y,.025)); float f=max(fr,mu); float on=vOn; vec3 dark=vec3(.005,.008,.024)+vec3(.03,.05,.12)*pow(1.-max(dot(N,V),0.),3.); vec3 glow=mix(vec3(2.9,1.25,.33),vec3(3.2,1.95,.85),vU.y*.6+.2*h21(floor(vP.xz*2.)))*(1.+1.6*vFlash)*(.82+.18*sin(uTime*2.+vS*40.)); c=mix(mix(dark,glow,on),lit(N,vec3(.55,.5,.45),vP,1.)+gold*.5*warm,f); }
      else if(vPart<3.5){ vec3 a=vec3(.80,.86,.97); c=lit(N,a,vP,1.); c+=a*gold*(.09+.22*(1.-uNight))*warm; }
      else if(vPart<4.5){ c=mix(vC*.05+.01,vC*(2.7+3.*vFlash)*(.7+.3*sin(uTime*3.+vL.x*9.+vL.z*7.)),vOn); }
      else { vec2 q=vec2((abs(N.x)>.5?vL.z:vL.x)*4.,vL.y*7.); q.x+=step(.5,fract(q.y*.5))*.5; vec2 b=fract(q); float m=step(.08,b.x)*step(.13,b.y); c=lit(N,vC*(.45+.55*m)*(.8+.4*h21(floor(q))),vP,1.)+vC*gold*.3*warm; }
      gl_FragColor=vec4(fogged(c,vP),1.); }` });

// ---------- a snowy fir
const fir = () => {
  const list: THREE.BufferGeometry[] = [], tiers = 5; for (let i = 0; i < tiers; i++) { const k = i / (tiers - 1), r = 1.25 * (1 - k * 0.78), h = 1.5 - k * 0.35, g = new THREE.ConeGeometry(r, h, 9, 2, true), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), y = p.getY(j), low = y < -h / 2 + 0.05 ? 1 : 0; p.setXYZ(j, p.getX(j) * (1 + low * 0.16 * Math.sin(a * 4.5 + i)), y - low * 0.13 * Math.cos(a * 9 + i * 2), p.getZ(j) * (1 + low * 0.16 * Math.sin(a * 4.5 + i))); } g.translate(0, 0.95 + i * 0.72 + h / 2 - 0.4, 0); g.computeVertexNormals(); list.push(g.toNonIndexed()); }
  list.push(new THREE.CylinderGeometry(0.13, 0.17, 1.2, 5, 1, true).translate(0, 0.3, 0).toNonIndexed()); return mergeGeometries(list, false)!;
};
const firMaterial = () => new THREE.ShaderMaterial({ uniforms: world, side: THREE.DoubleSide,
  vertexShader: `attribute float aSeed; varying vec3 vN,vP,vL; varying float vS; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vL=position; vS=aSeed; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vN,vP,vL; varying float vS; ${LIGHT}
    void main(){ shaftCut(vP); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float a=atan(vL.z,vL.x), t=fract((vL.y-.55)/.72), sn=smoothstep(.12,.5,t+.35*n2(vec2(a*5.+vS*9.,vL.y*4.))-.18); vec3 al=mix(vec3(.028,.075,.075)*(.8+.5*vS),vec3(.72,.8,.95),sn*step(.62,vL.y)); al=vL.y<.55?vec3(.05,.03,.025):al; float ao=mix(.45,1.,smoothstep(0.,.45,t)); gl_FragColor=vec4(fogged(lit(N,al*ao,vP,1.),vP),1.); }` });

export const makeTown = (font: string, small: boolean) => {
  const root = new THREE.Group(), { houses, outside } = plan(font), rnd = rng(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  // houses, three kinds
  const mat = houseMaterial(), times: { attr: THREE.InstancedBufferAttribute; slot: Map<number, number> }[] = [];
  for (let k = 0; k < 3; k++) {
    const mine = houses.filter((h) => h.kind === k), g = house(k, small), aT = new THREE.InstancedBufferAttribute(new Float32Array(mine.length).fill(DARK), 1), mesh = new THREE.InstancedMesh(g, mat, mine.length), slot = new Map<number, number>(); aT.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aT", aT); g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(mine.map((h) => h.seed)), 1)); mine.forEach((h, i) => { slot.set(h.index, i); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(h.x, h.y, h.z), q.setFromAxisAngle(up, h.rot), new THREE.Vector3(h.size, h.size, h.size))); }); mesh.frustumCulled = false; root.add(mesh); times.push({ attr: aT, slot });
  }
  // forest: thick around the town, a few firs between the letters
  const trees: { x: number; z: number; s: number }[] = [], want = small ? 1300 : 2900;
  for (let i = 0; i < want * 12 && trees.length < want; i++) { const x = (rnd() * 2 - 1) * 300, z = (rnd() * 2 - 1) * 235, near = Math.abs(x) < EXT.x && Math.abs(z) < EXT.z, o = near ? outside(x, z) : 99, clump = Math.sin(x * 0.06 + 2) * Math.cos(z * 0.07) + Math.sin(x * 0.021 - z * 0.03); if (o < 4.6 || clump < rnd() * 1.6 - 1) continue; const town = Math.abs(x) < WIDTH / 2 && Math.abs(z) < 82; if (town && o < 14 && rnd() < 0.62) continue; trees.push({ x, z, s: (town && o < 8 ? 0.55 : 0.85) + rnd() * 0.75 }); }
  const fg = fir(), firs = new THREE.InstancedMesh(fg, firMaterial(), trees.length); fg.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(trees.map(() => rnd())), 1));
  trees.forEach((t, i) => firs.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, landAt(t.x, t.z) - 0.25, t.z), q.setFromAxisAngle(up, rnd() * 6.3), new THREE.Vector3(t.s, t.s * (0.95 + rnd() * 0.35), t.s)))); firs.frustumCulled = false; root.add(firs);

  // long blue moon shadows and trodden streets, painted once
  const bw = small ? 1320 : 2640, S = bw / (EXT.x * 2), bh = Math.round(EXT.z * 2 * S), bc = document.createElement("canvas"); bc.width = bw; bc.height = bh; const b = bc.getContext("2d")!; b.fillStyle = "#000"; b.fillRect(0, 0, bw, bh); b.lineCap = "round"; b.globalCompositeOperation = "lighter";
  const sx = -MOON.x / MOON.y, sz = -MOON.z / MOON.y, X = (x: number) => (x + EXT.x) * S, Z = (z: number) => (z + EXT.z) * S;
  // the streets are drawn sharp and small, then blurred in one go: a blur for each one kept the graphics card busy for half a second
  const lanes = document.createElement("canvas"), ln = lanes.getContext("2d")!; lanes.width = bw / 4; lanes.height = Math.round(bh / 4); ln.scale(lanes.width / bw, lanes.height / bh); ln.lineCap = "round"; ln.globalCompositeOperation = "lighter"; ln.strokeStyle = "rgb(0,70,0)"; ln.lineWidth = 1.5 * S;
  for (const h of houses) for (const o of houses) if (o.index > h.index && (o.x - h.x) ** 2 + (o.z - h.z) ** 2 < 33) { ln.beginPath(); ln.moveTo(X(h.x), Z(h.z)); ln.lineTo(X(o.x), Z(o.z)); ln.stroke(); }
  b.filter = `blur(${(0.9 * S).toFixed(1)}px)`; b.drawImage(lanes, 0, 0, bw, bh);
  const shade = document.createElement("canvas"); shade.width = bw; shade.height = bh; const sg = shade.getContext("2d")!; sg.fillStyle = sg.strokeStyle = "#f00"; sg.lineJoin = "round";
  for (const h of houses) { const c = Math.cos(h.rot), s = Math.sin(h.rot), w = 1.45 * h.size, d = 1.3 * h.size, top = (h.kind === 1 ? 3.4 : 2.4) * h.size, base = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [h.x + x * c + z * s, h.z - x * s + z * c]); for (let k = 0; k <= 8; k++) { const f = k / 8, r = 1 - f * 0.35; sg.beginPath(); base.forEach(([x, z], i) => { const px = X(h.x + (x - h.x) * r + sx * top * f), pz = Z(h.z + (z - h.z) * r + sz * top * f); if (i) sg.lineTo(px, pz); else sg.moveTo(px, pz); }); sg.fill(); } }
  for (const t of trees) { if (Math.abs(t.x) > EXT.x + 10 || Math.abs(t.z) > EXT.z + 10) continue; const top = 4.6 * t.s, n = Math.hypot(sx, sz), px = (-sz / n) * 1.15 * t.s, pz = (sx / n) * 1.15 * t.s; sg.beginPath(); sg.moveTo(X(t.x + px), Z(t.z + pz)); sg.lineTo(X(t.x + sx * top), Z(t.z + sz * top)); sg.lineTo(X(t.x - px), Z(t.z - pz)); sg.fill(); sg.beginPath(); sg.arc(X(t.x), Z(t.z), 1.1 * t.s * S, 0, 7); sg.fill(); }
  b.filter = `blur(${(0.22 * S).toFixed(1)}px)`; b.drawImage(shade, 0, 0); b.filter = "none";
  const bake = new THREE.CanvasTexture(bc); bake.colorSpace = THREE.NoColorSpace; bake.anisotropy = 8; world.uBake.value = bake;

  // the ground: finer under the town, coarse far away
  const n = small ? 170 : 260, gp = new Float32Array((n + 1) ** 2 * 3), idx: number[] = [], spread = (u: number, a: number) => Math.sign(u) * (Math.abs(u) * a + Math.abs(u) ** 4 * (780 - a));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = spread((i / n) * 2 - 1, 330), z = spread((j / n) * 2 - 1, 330), k = (j * (n + 1) + i) * 3; gp[k] = x; gp[k + 1] = landAt(x, z); gp[k + 2] = z; if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(gp, 3)); gg.setIndex(idx); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.ShaderMaterial({ uniforms: world, vertexShader: `varying vec3 vN,vP; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vN,vP; ${LIGHT}
      void main(){ shaftCut(vP); vec2 u=mapUv(vP); float in1=inMap(u); vec3 bk=texture2D(uBake,u).rgb*in1; float dist=length(vP-cameraPosition), fine=1.-smoothstep(40.,190.,dist);
        vec2 e=vec2(.35,0.), q=vP.xz; float b0=fbm(q*.16), k=3.4; vec3 N=normalize(vN+vec3(b0-fbm((q+e.xy)*.16),0.,b0-fbm((q+e.yx)*.16))*k*(.25+.75*fine)+vec3(n2(q*1.7)-.5,0.,n2(q*1.7+40.)-.5)*.16*fine);
        float steep=smoothstep(.80,.60,vN.y)*step(140.,length(vP.xz)); vec3 al=mix(vec3(.80,.86,.97),vec3(.11,.105,.17),steep*(.55+.45*n2(q*.12))); al=mix(al,vec3(.52,.55,.70),bk.g*.8*(.7+.3*n2(q*2.)));
        vec3 c=lit(N,al,vP,1.-bk.r*.93); float g=h21(floor(q*7.)); vec3 V=normalize(cameraPosition-vP); c+=vec3(.35,.45,.75)*smoothstep(.985,1.,g)*pow(max(sin(g*900.+dot(V,vec3(31.,17.,23.))*4.),0.),6.)*fine*(1.-bk.r);
        gl_FragColor=vec4(fogged(c,vP),1.); }` })); ground.frustumCulled = false; root.add(ground);

  // light from the windows, gathered from above into one map that the snow, trees and walls all read
  const gw = small ? 660 : 1320, map = new THREE.WebGLRenderTarget(gw, Math.round((gw * EXT.z) / EXT.x), { type: THREE.HalfFloatType, depthBuffer: false }), lg = new THREE.BufferGeometry(), lt = new THREE.BufferAttribute(new Float32Array(houses.length).fill(DARK), 1); lt.setUsage(THREE.DynamicDrawUsage); world.uGlow.value = map.texture;
  lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(houses.flatMap((h) => [h.x, h.seed, h.z])), 3)); lg.setAttribute("aT", lt);
  const lamps = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: { uTime: world.uTime, uK: { value: 0.4 } }, transparent: true, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float aT; varying float vK,vS; uniform float uTime; void main(){ float a=uTime-aT; vS=position.y; vK=smoothstep(0.,.6,a)*(1.+1.1*exp(-max(a,0.)*2.)); gl_Position=vec4(position.x/${EXT.x.toFixed(1)},-position.z/${EXT.z.toFixed(1)},0.,1.); gl_PointSize=${((gw / (EXT.x * 2)) * 13).toFixed(1)}*(1.+.4*exp(-max(a,0.)*2.)); }`,
    fragmentShader: `varying float vK,vS; uniform float uK; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||vK<=0.) discard; float f=pow(1.-d,2.1); gl_FragColor=vec4(mix(vec3(1.35,.60,.10),vec3(1.45,.48,.07),vS)*f*vK*uK,1.); }` })); lamps.frustumCulled = false;
  const ls = new THREE.Scene(); ls.add(lamps); const lc = new THREE.Camera(); let busy = 1;

  // smoke from the chimneys of houses that are awake
  const top = (h: House, out = new THREE.Vector3()) => { const [cx, cy, cz] = CHIMNEY[h.kind], c = Math.cos(h.rot), s = Math.sin(h.rot); return out.set(h.x + (cx * c + cz * s) * h.size, h.y + cy * h.size, h.z + (-cx * s + cz * c) * h.size); };
  const per = small ? 3 : 5, sp = new Float32Array(houses.length * per * 3), sa = new Float32Array(houses.length * per * 2), v = new THREE.Vector3(); houses.forEach((h, i) => { top(h, v); for (let k = 0; k < per; k++) { sp.set([v.x, v.y, v.z], (i * per + k) * 3); sa.set([DARK, (k + h.seed) / per], (i * per + k) * 2); } });
  const smg = new THREE.BufferGeometry(), smA = new THREE.BufferAttribute(sa, 2); smg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); smg.setAttribute("aA", smA); const smu = { uTime: world.uTime, uPx: { value: 1 }, uMist: world.uMist };
  const smoke = new THREE.Points(smg, new THREE.ShaderMaterial({ uniforms: smu, transparent: true, depthWrite: false, vertexShader: `attribute vec2 aA; varying float vA; uniform float uTime,uPx,uMist; void main(){ float on=smoothstep(.4,2.5,uTime-aA.x), k=fract(uTime*.13+aA.y); vec3 p=position+vec3(k*k*2.6+sin(k*9.+aA.y*20.)*.2,.15+k*4.2,k*1.1); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=(.35+k*1.7)*uPx/-m.z; vA=on*smoothstep(0.,.12,k)*(1.-k)*.32*(1.-smoothstep(70.,130.,-m.z))*smoothstep(3.,9.,-m.z)*(1.-uMist); if(vA<=0.) gl_Position=vec4(9.); }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.17,.15,.22,vA*pow(max(1.-d,0.),1.5)); }` })); smoke.frustumCulled = false; root.add(smoke);

  return {
    root, houses, top, smokeUniforms: smu, lampStrength: lamps.material.uniforms.uK,
    /** switch a house on at a moment in time */
    light(h: House, at: number) { if (h.at < DARK) return false; h.at = at; const t = times[h.kind]; t.attr.setX(t.slot.get(h.index)!, at); t.attr.needsUpdate = true; lt.setX(h.index, at); lt.needsUpdate = true; for (let k = 0; k < per; k++) smA.setX(h.index * per + k, at); smA.needsUpdate = true; busy = Math.max(busy, at + 3); return true; },
    gather(r: THREE.WebGLRenderer, t: number) { if (t > busy) return; const was = r.getRenderTarget(), c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(map); r.clear(); r.render(ls, lc); r.setRenderTarget(was); r.setClearColor(c, a); },
    dispose() { map.dispose(); bake.dispose(); lg.dispose(); lamps.material.dispose(); },
  };
};
