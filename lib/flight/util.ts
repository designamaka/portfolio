import * as THREE from "three";

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** far enough in the future to mean "still dark" */
export const DARK = 1e5;
export const MOON = new THREE.Vector3(0.83, 0.33, -0.5).normalize();
/** where the moon is drawn: a little lower than the light it casts, so you see it as you fly in */
export const MOON_AT = new THREE.Vector3(0.88, 0.118, -0.44).normalize();
/** the land around the town that the painted shadows and the window light cover */
export const EXT = { x: 165, z: 125 };

export const world = {
  uTime: { value: 0 }, uFog: { value: 0.0052 }, uMist: { value: 0 }, uNight: { value: 1 }, uMoon: { value: MOON },
  uGlow: { value: null as THREE.Texture | null }, uBake: { value: null as THREE.Texture | null },
  /** the chimney you dive into: x, z, half its width, and how it is turned. Everything inside it is cut away */
  uShaft: { value: new THREE.Vector4(9999, 9999, 0, 0) },
};

/** everything outdoors shares one light: a low moon, the last pink of dusk, and warm light from windows that are on */
export const LIGHT = `
uniform float uTime, uFog, uMist, uNight; uniform vec3 uMoon; uniform sampler2D uGlow, uBake; uniform vec4 uShaft;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n2(p)*.5+n2(p*2.03+7.)*.27+n2(p*4.1+3.)*.15+n2(p*8.2)*.08; }
vec3 skyCol(vec3 d){ float h=d.y; float az=dot(normalize(d.xz+1e-5),normalize(vec2(.45,-1.)))*.5+.5;
  vec3 c=mix(vec3(.030,.030,.092),vec3(.011,.018,.072),smoothstep(0.,.3,h)); c=mix(c,vec3(.0028,.0052,.026),smoothstep(.2,.85,h));
  c+=vec3(.30,.085,.075)*exp(-max(h,0.)*11.)*(.10+.90*pow(az,3.)); c+=vec3(.045,.022,.075)*exp(-max(h,0.)*4.)*(.3+.7*az); return c; }
vec2 mapUv(vec3 p){ return vec2(p.x/${(EXT.x * 2).toFixed(1)}+.5,.5-p.z/${(EXT.z * 2).toFixed(1)}); }
float inMap(vec2 u){ vec2 e=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(0.),vec2(.04),1.-u); return e.x*e.y; }
vec3 lit(vec3 N, vec3 alb, vec3 P, float shade){ vec2 u=mapUv(P); float m=inMap(u); vec3 g=texture2D(uGlow,u).rgb*m;
  float k=max(dot(N,uMoon),0.); vec3 c=vec3(.165,.225,.46)*k*shade; c+=mix(vec3(.018,.017,.052),vec3(.020,.034,.112),N.y*.5+.5); c+=vec3(.085,.028,.032)*max(dot(N,normalize(vec3(.4,.15,-1.))),0.); c*=uNight; c+=g*(.55+.45*max(N.y,0.)); return alb*c; }
vec3 fogged(vec3 c, vec3 P){ vec3 v=P-cameraPosition; float d=length(v); v/=d; float f=1.-exp(-pow(d*uFog,1.6)); v.y=max(v.y,0.)*.6+.015; c=mix(c,skyCol(normalize(v))*mix(.35,1.,uNight),f); return mix(c,vec3(.10,.115,.235),uMist*(1.-exp(-d*.16*uMist-uMist*uMist*2.2))); }
void shaftCut(vec3 P){ vec2 q=P.xz-uShaft.xy; float c=cos(uShaft.w),s=sin(uShaft.w); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); if(abs(q.x)<uShaft.z&&abs(q.y)<uShaft.z) discard; }
`;

export const glowTexture = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,.62)"); g.addColorStop(0.45, "rgba(255,255,255,.17)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
};

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
/** the land: soft swells under the town, mountains all round it */
export const landAt = (x: number, z: number) => {
  let y = 1.1 * Math.sin(x * 0.035 + 1) * Math.cos(z * 0.041) + 0.5 * Math.sin(x * 0.09 + z * 0.07);
  const r = Math.hypot(x / 1.25, z), m = smooth(200, 460, r); if (m > 0) { let k = 0, a = 0.55, f = 0.0075; for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(noise(x * f + 9 * i, z * f - 5 * i) * 2 - 1); k += a * n * n; a *= 0.42; f *= 2.05; } y += m * (6 + 105 * k * k); }
  return y;
};

/** resolves when the graphics card has caught up with everything asked of it, or after a couple of seconds */
export const settled = async (renderer: THREE.WebGLRenderer) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl.flush(); if (!fence) return;
  do await new Promise((r) => window.setTimeout(r, 25)); while (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < 2500); gl.deleteSync(fence);
};
