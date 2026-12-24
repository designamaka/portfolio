// Merry Christmas, handwritten in the sky with thousands of grains of snow. A spark writes it as you arrive,
// icicles hang from it, snowballs blow holes in it, and it always comes back.
import * as THREE from "three";
import { clamp, rand, smooth } from "./world";

export const makeWords = (target: number) => {
  const N = target, home = new Float32Array(N * 3), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), rel = new Float32Array(N), nrm = new Float32Array(N * 3), heat = new Float32Array(N), asleep = new Uint8Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("aN", new THREE.BufferAttribute(nrm, 3)); geo.setAttribute("aHeat", new THREE.BufferAttribute(heat, 1));
  const u: Record<string, THREE.IUniform> = { uTime: { value: 0 }, uPx: { value: 1 }, uSize: { value: 0.05 }, uSweep: { value: -99 }, uLamp: { value: new THREE.Vector3(0, 0, 3) }, uFade: { value: 0 }, uDim: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `attribute vec3 aN; attribute float aHeat; uniform float uTime,uPx,uSize,uSweep,uFade; uniform vec3 uLamp; varying vec3 vC; varying float vA;
      float h(float n){ return fract(sin(n*127.1)*43758.5453); }
      void main(){
        float s=aN.z; vec3 n=normalize(vec3(aN.xy+(vec2(h(s*311.),h(s*773.))-.5)*.55,1.));
        vec4 w=modelMatrix*vec4(position,1.); vec4 mv=viewMatrix*w;
        float moon=max(dot(n,normalize(vec3(.62,.62,.48))),0.), rim=max(dot(n,normalize(vec3(-.7,.25,.45))),0.);
        vec3 L=uLamp-w.xyz; float d=length(L), lam=max(dot(n,L/d),0.)/(1.+d*d*.32);
        vec3 c=vec3(.20,.28,.50)+moon*vec3(.80,.88,1.)*.74+rim*vec3(.20,.85,.62)*.26+lam*vec3(1.,.70,.40)*.55;
        float gold=smoothstep(.35,-.35,position.x-uSweep);
        c=mix(c, vec3(1.15,.56,.13)*(.42+moon*.85+rim*.25)+vec3(.20,.08,.01)*(1.+.35*sin(uTime*2.2+s*40.)), gold);
        float g=h(s*991.), gl=step(.94,g)*pow(max(0.,sin(uTime*(.7+1.8*h(s*17.))+g*900.)),22.);
        c+=gl*mix(vec3(1.6,1.8,2.2),vec3(2.6,1.8,.9),gold); c+=aHeat*vec3(1.5,.75,.22);
        vC=c; vA=uFade; gl_PointSize=max(1.3,uSize*uPx/max(.3,-mv.z)*(1.+gl*.9)); gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: "varying vec3 vC; varying float vA; uniform float uDim; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.45,r); if(a<.25) discard; gl_FragColor=vec4(vC*uDim,a*vA); }",
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2;
  let boxes: { x0: number; x1: number; y0: number; y1: number }[] = [], z0 = 0, pen = { t0: 0, dur: 1, rows: [] as { x0: number; x1: number; y: number; h: number }[] };
  // the writing bends around you and rises in the middle
  const bendY = (x: number, k: number) => -x * x * k, WRITE = 1.5;

  /** lay the words out on an upright plane: centre, width available and height available, in world units */
  const layout = (lines: string[], family: string, cx: number, cy: number, z: number, maxW: number, maxH: number, first: boolean, t: number, still: boolean) => {
    z0 = z;
    const F = 200, lead = F * 0.86, cv = document.createElement("canvas"), m = cv.getContext("2d")!, font = `400 ${F}px ${family}`; m.font = font;
    const size = lines.map((s) => m.measureText(s)), width = (s: string) => m.measureText(s).width, at = (s: string, i: number) => m.measureText(s.slice(0, i)).width;
    const tw = Math.max(...lines.map(width)), cap = Math.max(...size.map((q) => q.actualBoundingBoxAscent)), low = size[size.length - 1].actualBoundingBoxDescent, th = cap + lead * (lines.length - 1) + low, pad = 56;
    const W = Math.ceil(tw + pad * 2), H = Math.ceil(th + pad * 2); cv.width = W; cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true })!; c.font = font; c.fillStyle = c.strokeStyle = "#fff"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.lineWidth = 5;
    const k = Math.min(maxW / tw, maxH / th), wx = (x: number) => cx + (x - W / 2) * k, wy = (y: number) => cy - (y - H / 2) * k, arch = lines.length > 1 ? 0.006 : 0.0085, curve = lines.length > 1 ? 0.012 : 0.024;
    pen = { t0: t + 0.9, dur: WRITE, rows: [] };
    boxes = [];
    lines.forEach((s, l) => {
      const x = (W - width(s)) / 2, y = pad + cap + l * lead; c.fillText(s, x, y); c.strokeText(s, x, y); pen.rows.push({ x0: wx(x), x1: wx(x + width(s)), y: wy(y - F * 0.2), h: F * 0.22 * k });
      for (let i = 0; i < s.length; i++) if (s[i] !== " ") { const a = wx(x + at(s, i)), b = wx(x + at(s, i + 1)), dy = bendY((a + b) / 2 - cx, arch); boxes.push({ x0: a, x1: b, y0: wy(y + F * 0.06) + dy, y1: wy(y - F * (i ? 0.46 : 0.68)) + dy }); }
      // icicles, wherever the underside of a letter gives them something to hang from
      const d = c.getImageData(0, 0, W, H).data, ink = (px: number, py: number) => d[(py * W + px) * 4 + 3] > 128;
      for (let px = Math.ceil(x) + 4; px < x + width(s) - 4; px += 7 + Math.floor(Math.random() * 15)) for (let py = Math.min(H - 60, Math.round(y + F * 0.05)); py > y - F * 0.14; py--) if (ink(px, py) && !ink(px, py + 3)) { const len = F * (0.05 + 0.17 * Math.pow(Math.random(), 1.8)), half = 2.6 + len * 0.07; c.beginPath(); c.moveTo(px - half, py - 3); c.lineTo(px + half, py - 3); c.lineTo(px + rand(-0.6, 0.6), py + len); c.fill(); break; }
    });
    const img = c.getImageData(0, 0, W, H).data, a = new Float32Array(W * H); let ink = 0;
    for (let i = 0; i < a.length; i++) { a[i] = img[i * 4 + 3] / 255; ink += a[i]; }
    // three soft passes turn flat letters into rounded, packed snow
    let src = a, r = 4;
    for (let p = 0; p < 3; p++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const out = new Float32Array(W * H), len = dx ? W : H, other = dx ? H : W, step = dx ? 1 : W, jump = dx ? W : 1;
      for (let o = 0; o < other; o++) { let sum = 0; for (let i = -r; i < len; i++) { if (i + r < len) sum += src[o * jump + (i + r) * step]; if (i - r - 1 >= 0) sum -= src[o * jump + (i - r - 1) * step]; if (i >= 0) out[o * jump + i * step] = sum / (2 * r + 1); } }
      src = out;
    }
    const spots: number[] = [], sp = Math.sqrt(ink / (N * 0.9));
    for (let y = 0; y < H; y += sp) for (let x = 0; x < W; x += sp) { const px = x + rand(-0.5, 0.5) * sp, py = y + rand(-0.5, 0.5) * sp, i = Math.round(py) * W + Math.round(px); if (a[i] > 0.5) spots.push(px, py, 0); }
    // little drifts resting on top of the letters
    const caps: number[] = []; for (let x = 2; x < W - 2; x++) for (let y = 3; y < H; y++) if (a[y * W + x] > 0.5 && a[(y - 3) * W + x] < 0.2) caps.push(x, y);
    const n0 = spots.length / 3;
    for (let i = 0; i < N; i++) {
      let px: number, py: number, nx = 0, ny = 0.9, hgt = 0.35;
      if (i < n0) {
        const j = i * 3; px = spots[j]; py = spots[j + 1]; const X = clamp(Math.round(px), 2, W - 3), Y = clamp(Math.round(py), 2, H - 3), q = Y * W + X;
        nx = -(src[q + 2] - src[q - 2]) * 4; ny = (src[q + 2 * W] - src[q - 2 * W]) * 4; hgt = Math.pow(clamp((src[q] - 0.4) / 0.6, 0, 1), 0.6);
      } else { const j = Math.floor(Math.random() * (caps.length / 2)) * 2, x = caps[j]; px = x + rand(-2, 2); const pile = 6 * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.045) * Math.sin(x * 0.017 + 2))); py = caps[j + 1] - rand(0, 1) * pile; nx = rand(-0.4, 0.4); }
      const o = i * 3; const X = wx(px) - cx; home[o] = wx(px); home[o + 1] = wy(py) + bendY(X, arch); home[o + 2] = z + X * X * curve + hgt * F * 0.1 * k; nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = Math.random();
      asleep[i] = 0;
      if (first && !still) { const row = Math.min(lines.length - 1, Math.floor(clamp((py - pad) / (cap + low * 0.4), 0, 0.999 * lines.length))), q = pen.rows[row]; asleep[i] = 1; pos[o] = home[o]; pos[o + 1] = -900; pos[o + 2] = home[o + 2]; vel[o] = vel[o + 1] = vel[o + 2] = 0; rel[i] = pen.t0 + (row + clamp((home[o] - q.x0) / (q.x1 - q.x0), 0, 1)) * WRITE + rand(0, 0.12); }
      else { pos[o] = home[o]; pos[o + 1] = home[o + 1]; pos[o + 2] = home[o + 2]; vel[o] = vel[o + 1] = vel[o + 2] = 0; rel[i] = -9; }
    }
    u.uSize.value = sp * k * 1.9; geo.attributes.aN.needsUpdate = true; geo.attributes.position.needsUpdate = true;
  };

  return {
    pts, u, layout, get z() { return z0; }, get boxes() { return boxes; },
    /** where the spark is while it writes, or null once it is done */
    spark(t: number) { const k = (t - pen.t0) / pen.dur, q = pen.rows[Math.floor(k)]; if (k < 0 || !q) return null; const f = k % 1, x = q.x0 + (q.x1 - q.x0) * f; return { x, y: q.y + Math.sin(f * 44) * q.h + bendY(x, 0.0085), z: z0 + 0.5 + x * x * 0.024 }; },
    /** which letter is at this spot on the plane, or -1 */
    letterAt(x: number, y: number, slack: number) { return boxes.findIndex((b) => x > b.x0 - slack && x < b.x1 + slack && y > b.y0 - slack && y < b.y1 + slack); },
    blast(x: number, y: number, R: number, P: number, t: number) {
      for (let i = 0; i < N; i++) {
        const o = i * 3, dx = pos[o] - x, dy = pos[o + 1] - y, d = Math.hypot(dx, dy); if (d > R) continue;
        const f = Math.pow(1 - d / R, 0.8), s = P * f * rand(0.35, 1.25), inv = 1 / (d + 0.05);
        vel[o] += dx * inv * s + rand(-0.5, 0.5) * f; vel[o + 1] += dy * inv * s + f * 1.6; vel[o + 2] += P * f * rand(-0.5, 1.5); heat[i] = Math.max(heat[i], f); rel[i] = t + 0.18 + rand(0, 1.1) * (0.4 + f);
      }
    },
    /** the whole greeting bursts towards you and falls back into place */
    pop(t: number) { for (let i = 0; i < N; i++) { const o = i * 3; if (asleep[i]) continue; vel[o] += home[o] * 0.5 + rand(-2.6, 2.6); vel[o + 1] += rand(-1.6, 4.2); vel[o + 2] += rand(1, 6.5); heat[i] = rand(0.7, 1.5); rel[i] = t + 0.22 + rand(0, 0.4); } },
    /** everything lets go at once */
    release() { for (let i = 0; i < N; i++) { const o = i * 3; vel[o] += rand(-3, 3); vel[o + 1] += rand(-1, 3); vel[o + 2] += rand(6, 17); rel[i] = Infinity; } },
    update(t: number, dt: number) {
      const drag = Math.pow(0.35, dt), cool = Math.pow(0.16, dt);
      for (let i = 0; i < N; i++) {
        if (asleep[i]) { if (t < rel[i]) continue; asleep[i] = 0; const o = i * 3; pos[o] = home[o] + rand(-0.16, 0.16); pos[o + 1] = home[o + 1] + rand(-0.1, 0.3); vel[o] = rand(-0.5, 0.9); vel[o + 1] = rand(-0.3, 0.9); vel[o + 2] = rand(-0.2, 0.8); heat[i] = rand(0.8, 1.7); rel[i] = t - 0.35; }
        const o = i * 3, s = smooth(rel[i], rel[i] + 1.1, t); heat[i] = heat[i] < 0.004 ? 0 : heat[i] * cool;
        if (s === 1) { const a = home[o] - pos[o], b = home[o + 1] - pos[o + 1], c = home[o + 2] - pos[o + 2]; if (a * a + b * b + c * c < 1e-6 && Math.abs(vel[o]) + Math.abs(vel[o + 1]) < 2e-3) continue; }
        const k = 24 * s, c = 7.5 * s, g = (1 - s) * -2.6;
        for (let j = 0; j < 3; j++) { const q = o + j; vel[q] = (vel[q] + (k * (home[q] - pos[q]) - c * vel[q] + (j === 1 ? g : 0)) * dt) * (s < 1 ? 1 - (1 - drag) * (1 - s) : 1); pos[q] += vel[q] * dt; }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.aHeat.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
};
