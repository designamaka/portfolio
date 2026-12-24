// The sky at the very end of dusk, the snow you fly through, clouds, and the loose sparks.
import * as THREE from "three";
import { LIGHT, MOON_AT, rand, rng, world } from "./util";

export const makeSky = () => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { ...world, uDisc: { value: MOON_AT } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uDisc; ${LIGHT}
      void main(){ vec3 d=normalize(vD), c=skyCol(d); float up=smoothstep(.02,.35,d.y);
        // stars
        vec3 a=abs(d); vec2 s=(a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x+3.:d.xy/a.z+6.); for(int i=0;i<2;i++){ float z=i==0?70.:150.; vec2 q=s*z, id=floor(q); float h=h21(id+float(i)*17.); vec2 o=vec2(h21(id+3.),h21(id+9.))*.7+.15; float r=length(fract(q)-o); c+=vec3(.8,.9,1.2)*(i==0?1.5:.6)*smoothstep(i==0?.10:.16,0.,r)*step(i==0?.86:.8,h)*(.6+.4*sin(uTime*(1.5+h*4.)+h*50.))*up; }
        // the moon, close and full
        float m=acos(clamp(dot(d,uDisc),-1.,1.)), R=.062; vec3 X=normalize(cross(vec3(0,1,0),uDisc)), Y=cross(uDisc,X); vec2 p=vec2(dot(d,X),dot(d,Y))/R; float disc=smoothstep(1.,.975,m/R); float mare=smoothstep(.42,.68,fbm(p*1.35+4.))*.42+fbm(p*6.)*.14; vec3 face=vec3(1.25,1.18,1.06)*(1.-mare)*(.72+.28*sqrt(max(1.-dot(p,p),0.))); c=mix(c,face,disc);
        c+=vec3(.17,.19,.36)*(exp(-max(m-R,0.)*9.)*.34+exp(-max(m-R,0.)*38.)*.5)*(1.-disc);
        // thin high cloud, lit pink from below and silver by the moon
        if(d.y>.01){ vec2 w=d.xz/(d.y+.16)*1.25+vec2(uTime*.004,0.); float f=smoothstep(.50,.80,fbm(w*vec2(.8,1.9)+1.7)); c=mix(c,vec3(.030,.030,.080)+vec3(.24,.075,.07)*exp(-d.y*8.)*(.2+.8*max(dot(normalize(d.xz),vec2(.41,-.91)),0.))+vec3(.20,.21,.32)*exp(-m*3.2),f*.62*smoothstep(.01,.12,d.y)*(1.-disc*.55)); }
        c=mix(c,vec3(.10,.115,.235),uMist); gl_FragColor=vec4(c,1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = -5; return mesh;
};

/** snow in a box that travels with you: soft flakes when you hover, streaks when you race */
export const makeSnow = (count: number) => {
  const u = { uTime: world.uTime, uV: { value: new THREE.Vector3() }, uPx: { value: 1 }, uBox: { value: 46 }, uA: { value: 1 } }, r = rng(5), root = new THREE.Group();
  const seeds = Array.from({ length: count }, () => [r(), r(), r()]), wrap = `vec3 fall=vec3(sin(uTime*.4+aP.y*40.)*.5,-1.9-aP.x*1.3,cos(uTime*.33+aP.x*40.)*.5); vec3 q=aP*uBox+vec3(0.,-uTime*(1.9+aP.x*1.3),0.); q.x+=sin(uTime*.4+aP.y*40.)*1.2; q=cameraPosition+mod(q-cameraPosition+uBox*.5,uBox)-uBox*.5;`;
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3)); lg.setAttribute("aP", new THREE.BufferAttribute(new Float32Array(seeds.flatMap((s) => [...s, ...s])), 3)); lg.setAttribute("aE", new THREE.BufferAttribute(new Float32Array(count * 2).map((_, i) => i % 2), 1));
  const lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 aP; attribute float aE; varying float vA; uniform float uTime,uBox,uA; uniform vec3 uV; void main(){ ${wrap} float sp=length(uV); q+=uV*aE*.055; vec4 m=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; float d=-m.z; vA=uA*smoothstep(4.,16.,sp)*(1.-aE)*smoothstep(1.2,5.,d)*smoothstep(23.,12.,d)*.62; }`, fragmentShader: `varying float vA; void main(){ gl_FragColor=vec4(.50,.58,.85,vA); }` }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); pg.setAttribute("aP", new THREE.BufferAttribute(new Float32Array(seeds.flat()), 3));
  const dots = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 aP; varying float vA; uniform float uTime,uBox,uA,uPx; void main(){ ${wrap} vec4 m=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; float d=-m.z; gl_PointSize=clamp((.03+.05*aP.z)*uPx/max(d,.1),1.3,uPx*.02); vA=uA*smoothstep(.6,2.5,d)*smoothstep(23.,13.,d)*.8; }`, fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.62,.70,.95,vA*smoothstep(1.,.35,d)); }` }));
  for (const o of [lines, dots]) { o.frustumCulled = false; o.renderOrder = 6; root.add(o); } return { root, u };
};

/** soft puffs of cloud */
export const makeClouds = (count: number, place: (i: number) => [number, number, number, number]) => {
  const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d")!, r = rng(3); for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7) * 74, R = 18 + r() * 36, px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d * 0.62, g = x.createRadialGradient(px, py, 0, px, py, R), lit = 175 + Math.round(70 * (1 - (py + R * 0.2) / n)); g.addColorStop(0, `rgba(${lit},${lit},${lit},.2)`); g.addColorStop(1, `rgba(${lit},${lit},${lit},0)`); x.fillStyle = g; x.fillRect(0, 0, n, n); }
  const map = new THREE.CanvasTexture(c), root = new THREE.Group(), mats: THREE.SpriteMaterial[] = [];
  for (let i = 0; i < count; i++) { const m = new THREE.SpriteMaterial({ map, color: new THREE.Color(0.2, 0.22, 0.42), transparent: true, depthWrite: false, opacity: 0, rotation: rand(-0.4, 0.4), fog: false }), s = new THREE.Sprite(m), [px, py, pz, size] = place(i); s.position.set(px, py, pz); s.scale.set(size, size * 0.72, 1); s.renderOrder = 7; mats.push(m); root.add(s); }
  return { root, opacity(k: number) { root.visible = k > 0.002; for (const m of mats) m.opacity = k; }, dispose() { map.dispose(); } };
};

/** loose sparks: every glint, puff of snow and firework */
export const makeDust = (max: number) => {
  const p = new Float32Array(max * 3), v = new Float32Array(max * 3), col = new Float32Array(max * 4), base = new Float32Array(max * 4), size = new Float32Array(max), size0 = new Float32Array(max), life = new Float32Array(max), age = new Float32Array(max), grav = new Float32Array(max), drag = new Float32Array(max); let next = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aC", new THREE.BufferAttribute(col, 4)); g.setAttribute("aS", new THREE.BufferAttribute(size, 1)); const u = { uPx: { value: 1 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uPx; void main(){ vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(aS*uPx/max(-m.z,.1),0.,uPx*.5); vC=aC; if(aC.a==0.) gl_Position=vec4(9.); }`,
    fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float add=step(vC.a,0.), a=abs(vC.a), core=add>.5?pow(1.-d,2.2)+.7*smoothstep(.34,.0,d):pow(1.-d,1.3); gl_FragColor=vec4(vC.rgb*core*a,add>.5?0.:core*a); }` }));
  pts.frustumCulled = false; pts.renderOrder = 8;
  return {
    pts, u,
    /** a negative strength glows, a positive one is solid like snow */
    emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, l: number, r: number, gr: number, b: number, a: number, gravity = 0, slow = 0.4) { const i = next = (next + 1) % max; p.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); base.set([r, gr, b, a], i * 4); size0[i] = s; life[i] = l; age[i] = 0; grav[i] = gravity; drag[i] = slow; },
    update(dt: number) {
      for (let i = 0; i < max; i++) { if (!life[i]) continue; age[i] += dt; const k = age[i] / life[i], q = i * 3; if (k >= 1) { life[i] = 0; col[i * 4 + 3] = 0; continue; } const d = Math.pow(drag[i], dt); v[q] *= d; v[q + 1] = v[q + 1] * d - grav[i] * dt; v[q + 2] *= d; p[q] += v[q] * dt; p[q + 1] += v[q + 1] * dt; p[q + 2] += v[q + 2] * dt; const a = base[i * 4 + 3], f = a < 0 ? 1 - k * k : (1 - k) * Math.min(1, k * 12); col[i * 4] = base[i * 4]; col[i * 4 + 1] = base[i * 4 + 1]; col[i * 4 + 2] = base[i * 4 + 2]; col[i * 4 + 3] = a * f || -1e-6; size[i] = size0[i] * (a > 0 ? 0.6 + k * 0.9 : 1 - k * 0.45); }
      g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = g.attributes.aS.needsUpdate = true;
    },
  };
};
