// The place: sky with northern lights, snow you can dent, a forest and a cabin with its lights on.
import * as THREE from "three";
import { makeHearth } from "./hearth";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.17;

/** height of the snow, before anyone dents it */
export const groundAt = (x: number, z: number) => {
  const r = Math.hypot(x, z - 4);
  return (fbm(x * 0.16 + 4, z * 0.16) - 0.5) * (0.5 + 1.1 * smooth(5, 18, r))
    + (fbm(x * 0.7, z * 0.7 + 11) - 0.5) * 0.16
    + smooth(12, 52, r) * 8.5 * (0.45 + 0.85 * noise(x * 0.045 + 9, z * 0.045 + 2))
    + 0.32 * Math.exp(-(x * x + z * z) / 5);
};

export const FOG = new THREE.Color("#0d1c46");
/** where the light falls from; the moon you see is placed separately so it is always in frame */
/** where the cabin stands and how it is turned: x, z, cos, sin */
export const cabinFloor = { value: new THREE.Vector4(99, 99, 1, 0) };
export const MOON = new THREE.Vector3(0.62, 0.44, -0.78).normalize();

// ---------- snow material: soft, a little blue in the shade, with glitter that moves as you do
const DIG = 1024, DIG_SPAN = 26, DIG_Z = 3;
/** the glass around the world. Its radius starts huge, so you never notice it, and closes in for the reveal */
type Uniforms = Record<string, THREE.IUniform>;
export const snowUniforms: Uniforms = { uTime: { value: 0 } };

export const snowMaterial = (opts: { dig?: THREE.Texture; scale?: number; color?: string } = {}) => {
  const m = new THREE.MeshStandardMaterial({ color: opts.color ?? "#edf3ff", roughness: 0.86, metalness: 0 });
  const dug = !!opts.dig;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = snowUniforms.uTime;
    if (dug) { s.uniforms.uDig = { value: opts.dig }; s.uniforms.uCabin = cabinFloor; }
    s.uniforms.uScale = { value: opts.scale ?? 1 };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vO;${dug ? "\nuniform sampler2D uDig;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvO=position;${dug ? `
        vec2 dUv=vec2(position.x,position.z-${DIG_Z.toFixed(1)})/${DIG_SPAN.toFixed(1)}+.5;
        transformed.y+=(texture2D(uDig,dUv).r-.5)*1.1;` : ""}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; varying vec3 vO; uniform float uTime, uScale;${dug ? "\nuniform sampler2D uDig; uniform vec4 uCabin;" : ""}
        float sh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
        float sn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float sf(vec3 p){ return sn(p)*.6+sn(p*2.7)*.3+sn(p*6.1)*.16; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>${dug ? `
        vec2 inC=vO.xz-uCabin.xy; inC=vec2(inC.x*uCabin.z-inC.y*uCabin.w,inC.x*uCabin.w+inC.y*uCabin.z); if(abs(inC.x)<1.88&&abs(inC.y)<1.46) discard; // no snow inside the cabin
        float dugDeep=clamp((.5-texture2D(uDig,vec2(vO.x,vO.z-${DIG_Z.toFixed(1)})/${DIG_SPAN.toFixed(1)}+.5).r)*3.,0.,1.); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.72,.92),dugDeep);` : ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 q=${dug ? "vW*vec3(2.2,2.2,3.4)" : "vO*uScale"};
          float e=.09, b=sf(q);
          vec3 g=vec3(sf(q+vec3(e,0,0))-b, sf(q+vec3(0,e,0))-b, sf(q+vec3(0,0,e))-b)/e;
          vec3 wn=inverseTransformDirection(normal,viewMatrix);
          wn-=g*${dug ? ".20" : ".34"};
          ${dug ? `
          vec2 dUv=vec2(vO.x,vO.z-${DIG_Z.toFixed(1)})/${DIG_SPAN.toFixed(1)}+.5; float px=1./${DIG.toFixed(1)};
          vec2 dg=vec2(texture2D(uDig,dUv+vec2(px,0)).r-texture2D(uDig,dUv-vec2(px,0)).r, texture2D(uDig,dUv+vec2(0,px)).r-texture2D(uDig,dUv-vec2(0,px)).r);
          wn-=vec3(dg.x,0.,dg.y)*13.;` : ""}
          normal=normalize((viewMatrix*vec4(normalize(wn),0.)).xyz);
        }`)
      .replace("#include <opaque_fragment>", `
        {
          // light that gets into snow comes back out blue
          outgoingLight+=diffuseColor.rgb*vec3(.010,.022,.062);
          vec3 vd=normalize(cameraPosition-vW);
          float dist=length(cameraPosition-vW);
          vec3 cell=floor(${dug ? "vW*vec3(46.,20.,46.)" : "vO*uScale*26."});
          float r=sh(cell);
          float tw=pow(max(0.,sin(r*6283.+dot(vd,vec3(41.,23.,37.))*3.+uTime*(.4+r))),30.);
          float lum=dot(outgoingLight,vec3(.33));
          outgoingLight+=step(.965,r)*tw*(.25+lum*3.4)*smoothstep(17.,3.,dist);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `snow-${dug}`;
  return m;
};

// ---------- the ground
export const makeGround = () => {
  const data = new Uint8Array(DIG * DIG).fill(128);
  const tex = new THREE.DataTexture(data, DIG, DIG, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const n = 340, geo = new THREE.BufferGeometry();
  const pos = new Float32Array((n + 1) * (n + 1) * 3), idx = new Uint32Array(n * n * 6);
  const map = (t: number) => { const s = t * 2 - 1; return Math.sign(s) * (Math.abs(s) * 13 + Math.pow(Math.abs(s), 4) * 78); };
  let k = 0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = map(i / n), z = map(j / n) + 6; pos[k++] = x; pos[k++] = groundAt(x, z); pos[k++] = z; }
  k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, snowMaterial({ dig: tex })); mesh.receiveShadow = true; mesh.frustumCulled = false;

  const at = (x: number, z: number) => {
    const u = Math.floor((x / DIG_SPAN + 0.5) * DIG), v = Math.floor(((z - DIG_Z) / DIG_SPAN + 0.5) * DIG);
    const d = u >= 0 && v >= 0 && u < DIG && v < DIG ? (data[v * DIG + u] / 255 - 0.5) * 1.1 : 0;
    return groundAt(x, z) + d;
  };
  /** press a dent into the snow, with a soft rim pushed up around it */
  const dent = (x: number, z: number, radius: number, depth: number) => {
    const s = DIG / DIG_SPAN, cu = (x / DIG_SPAN + 0.5) * DIG, cv = ((z - DIG_Z) / DIG_SPAN + 0.5) * DIG, R = radius * s * 1.9;
    for (let v = Math.max(1, Math.floor(cv - R)); v <= Math.min(DIG - 2, cv + R); v++) for (let u = Math.max(1, Math.floor(cu - R)); u <= Math.min(DIG - 2, cu + R); u++) {
      const d = Math.hypot(u - cu, v - cv) / (radius * s) + (hash(u * 0.37, v * 0.41) - 0.5) * 0.16;
      if (d > 1.9) continue;
      const bowl = d < 1 ? -(1 - d * d) : 0, rim = Math.exp(-Math.pow((d - 1.12) / 0.26, 2)) * 0.34;
      const i = v * DIG + u; data[i] = clamp(data[i] + ((bowl + rim) * depth / 1.1) * 255, 26, 176);
    }
    tex.needsUpdate = true;
  };
  /** the track a rolling ball leaves: as deep as the ball is heavy, however often you roll over it, with crumbs along the edges */
  const groove = (x: number, z: number, radius: number, depth: number) => {
    const s = DIG / DIG_SPAN, cu = (x / DIG_SPAN + 0.5) * DIG, cv = ((z - DIG_Z) / DIG_SPAN + 0.5) * DIG, R = radius * s * 1.6;
    for (let v = Math.max(1, Math.floor(cv - R)); v <= Math.min(DIG - 2, cv + R); v++) for (let u = Math.max(1, Math.floor(cu - R)); u <= Math.min(DIG - 2, cu + R); u++) {
      const rough = noise(u * 0.13, v * 0.13), d = Math.hypot(u - cu, v - cv) / (radius * s) + (rough - 0.5) * 0.22, i = v * DIG + u;
      if (d < 1) data[i] = Math.min(data[i], clamp(128 - ((1 - d * d) * depth * (0.86 + rough * 0.2) / 1.1) * 255, 20, 128)); else if (d < 1.5 && data[i] >= 126) data[i] = Math.max(data[i], 128 + Math.sin((d - 1) * 6.283) * depth * (0.1 + rough * 0.34) * 232);
    }
    tex.needsUpdate = true;
  };
  return { mesh, at, dent, groove, dispose: () => { geo.dispose(); tex.dispose(); (mesh.material as THREE.Material).dispose(); } };
};

// ---------- the sky
export const makeSky = () => {
  const u: Uniforms = { uTime: { value: 0 }, uAurora: { value: 1 }, uGold: { value: 0 }, uMoon: { value: new THREE.Vector3(0.5, 0.42, -0.78) }, uEye: { value: new THREE.Matrix3() } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    // far away by default. For the reveal it is painted on the inside of the glass instead, lined up with where you stand
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `
      varying vec3 vD; uniform float uTime,uAurora,uGold; uniform vec3 uMoon; uniform mat3 uEye;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return n(p)*.55+n(p*2.03+5.)*.28+n(p*4.1)*.17; }
      vec3 stars(vec3 d){
        vec2 p=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*58.; vec2 c=floor(p),f=fract(p)-.5; float r=h(c);
        vec2 o=(vec2(h(c+3.1),h(c+7.7))-.5)*.7; float s=smoothstep(.10*(.35+r),.0,length(f-o))*step(.80,r);
        float tw=.6+.4*sin(uTime*(1.+r*3.)+r*90.); return mix(vec3(.75,.85,1.),vec3(1.,.9,.78),h(c+1.3))*s*tw*(r-.72)*4.2; }
      void main(){
        vec3 d=normalize(vD); float y=max(d.y,0.), az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.));
        vec3 c=mix(vec3(.0085,.024,.080),vec3(.0016,.0042,.019),smoothstep(.02,.60,y));
        c+=vec3(.012,.034,.085)*exp(-y*8.);
        // northern lights: tall curtains with a crisp lower hem, folding slowly
        vec3 a=vec3(0.);
        for(int i=0;i<4;i++){
          float k=float(i), t=uTime*(.020+.006*k);
          float fold=fb(vec2(az*1.5+k*5.3+t,k*3.1+t*.6)), x=az+(fold-.5)*.9;
          float hem=.17+k*.075+(fb(vec2(az*1.9+k*7.7-t,k*2.+t*.5))-.5)*.42;
          float h0=el-hem;
          float ray=.30+.95*pow(n(vec2(x*26.+k*31.,t*5.)),1.5)*(.55+.9*n(vec2(x*7.-t*4.,k*9.)));
          float tall=.10+.20*n(vec2(x*5.+k*13.,t*2.));
          float up=smoothstep(-.012,.022,h0)*exp(-max(h0,0.)/tall);
          float gate=smoothstep(.30,.68,fb(vec2(az*1.15+k*11.+t*1.3,k*5.)));
          vec3 col=mix(vec3(.10,1.,.52),mix(vec3(.10,.62,.86),vec3(.52,.20,.95),smoothstep(.10,.30,h0)),smoothstep(.02,.16,h0));
          a+=col*up*ray*gate*(1.-.16*k);
        }
        a*=smoothstep(.03,.13,y);
        c+=a*uAurora*.27; c+=vec3(.020,.010,.004)*uGold*exp(-y*5.);
        c+=stars(d)*smoothstep(.05,.3,y)*(1.-min(1.,dot(a,vec3(.5))));
        // moon: a wide soft halo, then the face with its grey seas
        vec3 mo=normalize(uMoon); float R=.040; vec3 dv=uEye*d, mv=uEye*mo; vec2 mp=(dv.xy/max(.05,-dv.z)-mv.xy/max(.05,-mv.z))/R; float mr=dv.z<-.05?length(mp):99.; // measured on the screen, so it stays round
        c+=vec3(.10,.16,.34)*exp(-mr*.34)*.55+vec3(.5,.6,.85)*exp(-mr*1.5)*.32;
        float seas=smoothstep(.36,.66,fb(mp*1.7+4.2)), limb=sqrt(max(0.,1.-mr*mr));
        c=mix(c,vec3(1.02,1.0,.93)*(.62+.38*limb)*(1.-.34*seas),smoothstep(1.03,.97,mr));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, u };
};

// ---------- snow-laden firs, built branch by branch
const pineGeometry = (seed: number) => {
  const rnd = rng(seed), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const snow = new THREE.Color("#eaf1ff"), green = new THREE.Color("#123029"), dark = new THREE.Color("#071615"), bark = new THREE.Color("#1c130f"), c = new THREE.Color(), n = new THREE.Vector3();
  const v = (x: number, y: number, z: number, nx: number, ny: number, nz: number, k: THREE.Color) => { n.set(nx, ny, nz).normalize(); pos.push(x, y, z); nor.push(n.x, n.y, n.z); col.push(k.r, k.g, k.b); return pos.length / 3 - 1; };
  for (let i = 0; i < 6; i++) { const q: number[] = []; for (const a of [(i / 6) * 6.283, ((i + 1) / 6) * 6.283]) for (const [y, w] of [[-0.1, 0.03], [0.25, 0.022]]) q.push(v(Math.cos(a) * w, y, Math.sin(a) * w, Math.cos(a), 0, Math.sin(a), bark)); idx.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
  const layers = 15;
  for (let l = 0; l < layers; l++) {
    const f = l / (layers - 1), y = 0.1 + f * 0.82, R = 0.27 * Math.pow(1 - f * 0.97, 0.9) + 0.012, count = Math.round(15 - f * 9), off = rnd() * 6.3;
    for (let b = 0; b < count; b++) {
      const a = off + ((b + (rnd() - 0.5) * 0.5) / count) * 6.283, len = R * (0.78 + rnd() * 0.42), ca = Math.cos(a), sa = Math.sin(a), wide = len * (0.2 + 0.07 * rnd()) + 0.008, drop = 0.2 + rnd() * 0.16, laden = 0.55 + rnd() * 0.45;
      const rows: number[][] = [];
      [0, 0.38, 0.72, 1].forEach((s, i) => {
        const r = len * s, h = y + 0.035 * (1 - s) - drop * len * Math.pow(s, 1.35) * 1.5, w = wide * [0.45, 1, 0.78, 0.04][i], thick = 0.016 * (1 - s) + 0.007;
        const p = (side: number, up: number, k: THREE.Color, ny: number) => v(ca * r - sa * side, h + up, sa * r + ca * side, ca * 0.45 - sa * side * 9, ny, sa * 0.45 + ca * side * 9, k);
        rows.push([p(-w, -0.02 - w * 0.35, c.copy(dark).lerp(green, 0.4 + rnd() * 0.6).clone(), 0.25), p(-w * 0.55, thick * 0.5, c.copy(green).lerp(snow, laden * (0.5 + 0.4 * rnd())).clone(), 0.8), p(0, thick, c.copy(green).lerp(snow, laden).clone(), 1), p(w * 0.55, thick * 0.5, c.copy(green).lerp(snow, laden * (0.5 + 0.4 * rnd())).clone(), 0.8), p(w, -0.02 - w * 0.35, c.copy(dark).lerp(green, 0.4 + rnd() * 0.6).clone(), 0.25)]);
      });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const [p, q, r, s] = [rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]]; idx.push(p, q, r, q, s, r); }
    }
  }
  const tip = v(0, 1.03, 0, 0, 1, 0, snow), ring: number[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; ring.push(v(Math.cos(a) * 0.017, 0.88, Math.sin(a) * 0.017, Math.cos(a), 0.4, Math.sin(a), green)); } for (let i = 0; i < 6; i++) idx.push(tip, ring[(i + 1) % 6], ring[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
};

export const makeForest = (small: boolean, open?: (x: number, z: number) => boolean) => {
  const group = new THREE.Group(), rnd = rng(21), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  const spots: [number, number, number][] = [];
  const want = small ? 90 : 170;
  for (let tries = 0; spots.length < want && tries < 6000; tries++) {
    const a = rnd() * Math.PI * 2, r = 10.5 + Math.pow(rnd(), 0.8) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r - 1;
    if (z > 7) continue;                                             // nothing behind or on top of you
    if (Math.abs(x) < 5.6 && z > -13) continue;                       // keep the clearing open
    if (Math.hypot(x + 9.6, z + 9.5) < 4.2 || (x < -4 && x > -9.6 && z > -9 && z < -1)) continue; // and the view to the cabin
    if (open?.(x, z)) continue; // room for a sleigh to land
    if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.5)) continue;
    spots.push([x, z, (r < 17 ? 3.6 : 4.6) + rnd() * 3.4]);
  }
  const kinds = 3, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < kinds; k++) {
    const mine = spots.filter((_, i) => i % kinds === k), inst = new THREE.InstancedMesh(pineGeometry(k * 7 + 3), mat, mine.length);
    mine.forEach(([x, z, s], i) => { e.set((rnd() - 0.5) * 0.07, rnd() * 6.3, (rnd() - 0.5) * 0.07); m.compose(new THREE.Vector3(x, groundAt(x, z) - 0.08, z), q.setFromEuler(e), new THREE.Vector3(s * (0.9 + rnd() * 0.35), s, s * (0.9 + rnd() * 0.35))); inst.setMatrixAt(i, m); });
    inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false; group.add(inst);
  }
  // every tree carries a string of lights. They wake up in a wave that travels out from the Christmas tree
  const lp: number[] = [], lc: number[] = [], ls: number[] = [], per = small ? 16 : 26, tones = [[2.6, 1.25, 0.38], [2.6, 1.25, 0.38], [2.4, 1.7, 1], [2.5, 0.34, 0.2], [2.6, 1.25, 0.38], [0.5, 1.5, 0.9]];
  spots.forEach(([x, z, h], k) => { for (let i = 0; i < per; i++) { const f = 0.13 + (i / per) * 0.8, a = i * 1.15 + k, r = 0.275 * Math.pow(1 - (f - 0.1) * 1.08, 0.9) * h; lp.push(x + Math.cos(a) * r, groundAt(x, z) + f * h - 0.05 * h, z + Math.sin(a) * r); lc.push(...tones[(i + k) % 6]); ls.push(Math.hypot(x, z + 1), rnd()); } });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute("aC", new THREE.Float32BufferAttribute(lc, 3)); lg.setAttribute("aS", new THREE.Float32BufferAttribute(ls, 2));
  const lu: Uniforms = { uReach: { value: 0 }, uTime: snowUniforms.uTime, uPx: { value: 1 } };
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: lu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec3 aC; attribute vec2 aS; uniform float uReach,uTime,uPx; varying vec3 vC; void main(){ float on=smoothstep(aS.x-.5,aS.x+1.2,uReach+aS.y*1.5); float pop=1.+1.8*exp(-pow((uReach-aS.x-1.4)*.8,2.))*step(uReach,60.); vC=aC*on*pop*(.72+.28*sin(uTime*(1.2+aS.y*2.)+aS.y*40.)); vec4 m=modelViewMatrix*vec4(position,1.); m.z+=.12; gl_PointSize=on<.01?0.:clamp(.30*uPx/-m.z,3.,40.); gl_Position=projectionMatrix*m; }",
    fragmentShader: "varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(.34,.12,r)+.20*pow(max(0.,1.-r),2.); gl_FragColor=vec4(vC*a,1.); }" }));
  lights.frustumCulled = false; lights.renderOrder = 3; group.add(lights);
  return { group, spots, lights: lu };
};

// ---------- soft round sprite, used for glows and smoke
export const glowTexture = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,.55)"); g.addColorStop(0.45, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
};

// ---------- the cabin
export const makeCabin = (glow: THREE.Texture) => {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: "#4a2d1c", roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: "#20130d", roughness: 0.95 });
  const logs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const y = 0.16 + i * 0.29;
    const beam = (x0: number, x1: number, z: number) => { const l = new THREE.CylinderGeometry(0.16, 0.16, x1 - x0, 8); l.rotateZ(Math.PI / 2); l.translate((x0 + x1) / 2, y, z); logs.push(l); };
    beam(-2.15, 2.15, -1.4); if (i < 6) { beam(-2.15, -0.38, 1.4); beam(0.42, 2.15, 1.4); } else beam(-2.15, 2.15, 1.4); // a gap for the doorway
    for (const x of [-1.95, 1.95]) { const l = new THREE.CylinderGeometry(0.16, 0.16, 3.1, 8); l.rotateX(Math.PI / 2); l.translate(x, y + 0.14, 0); logs.push(l); }
  }
  g.add(new THREE.Mesh(mergeGeometries(logs), wood));
  const gable = new THREE.Shape(); gable.moveTo(-1.55, 0); gable.lineTo(1.55, 0); gable.lineTo(0, 1.35); gable.closePath();
  const gg = new THREE.ExtrudeGeometry(gable, { depth: 3.8, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(-1.9, 2.36, 0); g.add(new THREE.Mesh(gg, wood));
  // a thick, rounded blanket of snow on the roof
  const roof = new THREE.Shape(); roof.moveTo(-2.05, -0.28); roof.quadraticCurveTo(-2.2, 0.02, -1.95, 0.16); roof.lineTo(-0.25, 1.75); roof.quadraticCurveTo(0, 1.94, 0.25, 1.75); roof.lineTo(1.95, 0.16); roof.quadraticCurveTo(2.2, 0.02, 2.05, -0.28); roof.lineTo(0, 1.4); roof.closePath();
  const rg = new THREE.ExtrudeGeometry(roof, { depth: 4.5, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 4, curveSegments: 8 }); rg.rotateY(Math.PI / 2); rg.translate(-2.25, 2.3, 0);
  g.add(new THREE.Mesh(rg, snowMaterial({ scale: 1.6 })));
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.92, 0.3), fog: false });
  const pane = (x: number, y: number, w: number, h: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), warm); p.position.set(x, y, 1.575); g.add(p);
    for (const [bw, bh] of [[w + 0.12, 0.07], [0.07, h + 0.12]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), dark); b.position.set(x, y, 1.6); g.add(b); }
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 0.2, 0.1), dark); b.position.set(x + s * (w / 2 + 0.04), y, 1.6); g.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.09, 0.12), dark); t.position.set(x, y + s * (h / 2 + 0.05), 1.6); g.add(t); }
    const sill = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, w + 0.1, 4, 8), snowMaterial({ scale: 5 })); sill.rotation.z = Math.PI / 2; sill.position.set(x, y - h / 2 - 0.0, 1.66); g.add(sill);
  };
  pane(-1.1, 1.28, 0.72, 0.78); pane(1.15, 1.28, 0.72, 0.78);
  const hearth = makeHearth(glow, pineGeometry(5)); hearth.root.position.x = 0.02; g.add(hearth.root, ...hearth.lights);
  for (const [w, h, px, py] of [[0.1, 1.75, -0.41, 0.86], [0.1, 1.75, 0.45, 0.86], [0.96, 0.12, 0.02, 1.74]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), dark); b.position.set(px, py, 1.4); g.add(b); }
  // the door hangs on its left side and swings out
  const hinge = new THREE.Group(); hinge.position.set(-0.37, 0.85, 1.65); g.add(hinge);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.65, 0.1), new THREE.MeshStandardMaterial({ color: "#7c1f1c", roughness: 0.7 })); door.position.x = 0.39; hinge.add(door);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: "#1f5a35", roughness: 0.9 })); wreath.position.set(0.39, 0.35, 0.08); hinge.add(wreath);
  const spill = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ffb35c", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); spill.position.set(0.02, 0.8, 2); spill.scale.set(3.6, 4.2, 1); g.add(spill);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.5, 0.52), new THREE.MeshStandardMaterial({ color: "#5b4a45", roughness: 1 })); chim.position.set(1.15, 3.7, -0.5); g.add(chim);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.66, 3, 2, 3), snowMaterial({ scale: 3 })); cap.position.set(1.15, 4.5, -0.5); g.add(cap);
  const light = new THREE.PointLight("#ff9d45", 11, 12, 2); light.position.set(0, 0.85, 2.8); g.add(light);
  /** 0 is shut, 1 is wide open; the lamp outside dims as you come near, the way your eyes would get used to it */
  let ajar = 0;
  const open = (k: number, near = 0) => { ajar = k; hinge.rotation.y = -1.95 * k; light.intensity = (11 + 5 * k) * (1 - near * 0.75); spill.material.opacity = 0.13 * k * (1 - near); };
  open(0);
  for (const x of [-1.1, 1.15]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff9a3c", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.26, fog: false })); s.position.set(x, 1.28, 1.9); s.scale.setScalar(2.8); g.add(s); }
  const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#8da0d6", transparent: true, depthWrite: false, opacity: 0 })); smoke.push(s); g.add(s); }
  const inRoom = new Set<THREE.Object3D>(); hearth.root.traverse((o) => { inRoom.add(o); });
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh && !inRoom.has(o)) { o.castShadow = true; } });
  const update = (t: number) => {
    hearth.update(t, ajar);
    smoke.forEach((s, i) => { const k = (t * 0.075 + i / smoke.length) % 1; s.position.set(1.15 + k * 1.5 + Math.sin(t * 0.3 + i) * 0.15 * k, 4.6 + k * 3.4, -0.5); s.scale.setScalar(0.5 + k * 2); (s.material as THREE.SpriteMaterial).opacity = 0.32 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k); });
  };
  return { group: g, update, open, /** the middle of the doorway */ way: new THREE.Vector3(0.02, 0.85, 1.6) };
};

// ---------- falling snow, all of it moved on the GPU
export const makeSnowfall = (count: number) => {
  const seeds = new Float32Array(count * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute("aS", new THREE.BufferAttribute(seeds, 4));
  const u: Uniforms = { uTime: { value: 0 }, uWind: { value: 0 }, uPx: { value: 1 }, uWarm: { value: 0 }, uGust: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 aS; uniform float uTime,uWind,uPx,uWarm,uGust; varying float vA; varying vec3 vC; varying float vB;
      void main(){
        vec3 box=vec3(26.,12.,24.);
        float sp=.45+aS.w*.75;
        vec3 p=vec3(aS.x*box.x+uWind*(.6+aS.w)+sin(uTime*(.4+aS.w)+aS.z*60.)*.32, aS.y*box.y-uTime*sp, aS.z*box.z+cos(uTime*.5+aS.x*50.)*.25);
        p=mod(p,box); p-=vec3(box.x*.5,2.4,11.);
        p.z+=uGust*(8.+aS.w*12.)*step(0.,1.);
        vec4 mv=modelViewMatrix*vec4(p,1.); float d=-mv.z;
        float size=(.018+.030*aS.w)*uPx/max(d,.2);
        vB=smoothstep(1.9,.7,d); size*=1.+vB*2.4;
        gl_PointSize=clamp(size,1.4,uPx*.021); gl_Position=projectionMatrix*mv;
        float near=exp(-dot(p-vec3(0.,2.4,0.),p-vec3(0.,2.4,0.))/17.);
        vC=mix(vec3(.72,.82,1.),vec3(1.5,1.02,.55),clamp(near*uWarm,0.,1.));
        vA=(d<.25?0.:1.)*mix(.85,.16,vB)*smoothstep(22.,13.,d);
      }`,
    fragmentShader: "varying float vA; varying vec3 vC; varying float vB; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=mix(smoothstep(1.,.1,r),smoothstep(1.,.7,r),vB)*vA; if(a<.01) discard; gl_FragColor=vec4(vC,a); }",
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 20;
  return { pts, u };
};
