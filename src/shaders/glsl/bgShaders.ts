export const VERT_300 = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  float x = float((gl_VertexID & 1) << 2) - 1.0;
  float y = float((gl_VertexID & 2) << 1) - 1.0;
  vUv = vec2(x, y) * 0.5 + 0.5;
  gl_Position = vec4(x, y, 0.0, 1.0);
}
`;

export const BG_COMMON_300 = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform float uTime;
uniform vec2 uRes;
uniform float uSeed;
uniform vec4 uParams;
uniform vec4 uMouse;
uniform vec3 uBg;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
mat2 rot2(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = rot2(0.5);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p * 2.02 + vec2(13.7, 7.3);
    a *= 0.5;
  }
  return v;
}
vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
vec3 linearToSrgb(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }
vec3 palette4(float t) {
  t = clamp(t, 0.0, 1.0);
  float lin = uMouse.w;
  vec3 b0 = mix(uBg, srgbToLinear(uBg), lin);
  vec3 b1 = mix(uC1, srgbToLinear(uC1), lin);
  vec3 b2 = mix(uC2, srgbToLinear(uC2), lin);
  vec3 b3 = mix(uC3, srgbToLinear(uC3), lin);
  vec3 ab = mix(b0, b1, smoothstep(0.0, 0.3333, t));
  vec3 bc = mix(b1, b2, smoothstep(0.3333, 0.6666, t));
  vec3 cd = mix(b2, b3, smoothstep(0.6666, 1.0, t));
  vec3 o = mix(mix(ab, bc, step(0.3333, t)), cd, step(0.6666, t));
  return mix(o, linearToSrgb(o), lin);
}
vec2 getAspectPos(vec2 uv) {
  vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
  vec2 p = (uv - 0.5) * aspect;
  vec2 mp = (uMouse.xy - 0.5) * aspect;
  float md = length(p - mp);
  float ripple = sin(md * 14.0 - uTime * 3.0) * exp(-md * 3.8) * 0.028 * uMouse.z;
  p += normalize(p - mp + vec2(0.0001)) * ripple;
  p += vec2(uSeed * 1.73, uSeed * 0.91);
  return p;
}
float flowField(vec2 p, float t) {
  vec2 q = vec2(fbm(p + t * 0.16), fbm(p + vec2(5.2, 1.3) - t * 0.13));
  return fbm(p + (1.85 * uParams.y) * q + vec2(1.7, 9.2) + t * 0.10);
}
vec3 thinFilmSpectrum(float phase) {
  return 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));
}
`;

export const BG_BODIES_300: Record<string, string> = {
  fallback: `
void main() {
  fragColor = vec4(palette4(clamp(vUv.x * 0.6 + vUv.y * 0.4 + 0.1 * sin(uTime), 0.0, 1.0)), 1.0);
}`,
  caustics: `
float voronoiEdge(vec2 p, float t) {
  vec2 n = floor(p); vec2 f = fract(p);
  float md1 = 8.0; float md2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.44 * sin(t * 0.85 + 6.28318 * hash22(n + g));
      vec2 r = g + o - f; float d = dot(r, r);
      if (d < md1) { md2 = md1; md1 = d; } else if (d < md2) { md2 = d; }
    }
  }
  return sqrt(md2) - sqrt(md1);
}
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (2.5 * uParams.x);
  p += 0.20 * uParams.y * vec2(sin(p.y * 1.3 + t * 0.65), cos(p.x * 1.3 - t * 0.55));
  float sharp = mix(14.0, 42.0, uParams.z);
  float eR = voronoiEdge(p + vec2(0.012, 0.0), t);
  float eG = voronoiEdge(p, t);
  float eB = voronoiEdge(p - vec2(0.012, 0.0), t);
  float fw = max(fwidth(eG), 0.002);
  vec3 core = vec3(exp(-eR * sharp), exp(-eG * sharp), exp(-eB * sharp));
  float ridge = smoothstep(0.06, 0.0, eG - fw);
  float glow = exp(-eG * (sharp * 0.24)) * 0.55;
  float grad = clamp(vUv.x * 0.72 + vUv.y * 0.28 + 0.12 * sin(t * 0.4), 0.0, 1.0);
  vec3 tint = mix(mix(uC1, uC2, smoothstep(0.0, 0.55, grad)), uC3, smoothstep(0.45, 1.0, grad));
  fragColor = vec4(uBg + tint * (core * 2.2 + glow) + vec3(1.0) * (pow(core.g, 3.0) * 0.85 + ridge * 0.35), 1.0);
}`,
  clean: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.45 * uParams.x);
  float f = flowField(p, t);
  float wave = 0.5 + 0.5 * sin(f * 4.6 + p.x * 0.85 - t * 0.35);
  fragColor = vec4(palette4(mix(f, wave, 0.44)) + 0.22 * uC3 * smoothstep(0.64, 1.0, f), 1.0);
}`,
  grain: `
void main() {
  float t = uTime;
  float refScale = 1080.0 / max(uRes.y, 1.0);
  vec2 p = getAspectPos(vUv) * (1.65 * uParams.x);
  float seed = floor(t * 24.0) * 0.37;
  vec2 fc = floor(gl_FragCoord.xy * refScale);
  float n1 = hash12(fc + vec2(seed * 17.3, seed * 31.7));
  float n2 = hash12(fc + vec2(seed * 41.1 + 19.0, seed * 13.3 + 7.0));
  float gAmt = mix(0.08, 0.26, uParams.z);
  vec2 jitter = (vec2(n1, n2) - 0.5) * gAmt * 0.34;
  float arc = sin(p.x * 1.55 + p.y * 1.15 + t * 0.38) * 0.5 + 0.5;
  float f = mix(flowField(p + jitter, t), arc, 0.36);
  fragColor = vec4(max(palette4(smoothstep(0.14, 0.88, f)) + vec3((n1 - 0.5) * gAmt * 1.25), 0.0), 1.0);
}`,
  dither: `
float bayer8x8(vec2 pos) {
  int x = int(mod(pos.x, 8.0));
  int y = int(mod(pos.y, 8.0));
  int xc = x ^ y;
  int idx = ((y & 1) << 5) | ((xc & 1) << 4) | ((y & 2) << 2) | ((xc & 2) << 1) | ((y & 4) >> 1) | ((xc & 4) >> 2);
  return (float(idx) + 0.5) / 64.0;
}
void main() {
  float t = uTime;
  float refScale = max(uRes.y, 1.0) / 1080.0;
  float px = max(1.0, mix(2.0, 8.0, uParams.z) * refScale);
  vec2 cell = floor(gl_FragCoord.xy / px);
  vec2 qUv = (cell * px) / max(uRes, vec2(1.0));
  float f = flowField(getAspectPos(qUv) * (1.65 * uParams.x), t);
  fragColor = vec4(palette4(floor(f * 4.0 + bayer8x8(cell)) / 4.0), 1.0);
}`,
  halftone: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv);
  float density = mix(24.0, 72.0, uParams.z);
  float ang = 0.45 + 0.06 * sin(t * 0.25);
  vec2 gridUv = (rot2(ang) * p) * density;
  vec2 cell = floor(gridUv);
  vec2 local = fract(gridUv) - 0.5;
  float f = flowField((rot2(-ang) * (cell / density)) * (1.75 * uParams.x), t);
  float radius = clamp(f * 0.54, 0.05, 0.46);
  float dist = length(local);
  float aa = max(fwidth(dist), 0.015);
  float mask = 1.0 - smoothstep(radius - aa, radius + aa, dist);
  fragColor = vec4(mix(uBg, palette4(clamp(f * 1.12, 0.0, 1.0)) * 1.12, mask), 1.0);
}`,
  smoke: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.9 * uParams.x) + vec2(t * 0.13, -t * 0.08);
  float n1 = fbm(p);
  float n2 = fbm(p * 1.85 + vec2(n1 * 2.1 * uParams.y, -t * 0.15));
  float d = smoothstep(0.18, 0.86, n1 * 0.45 + n2 * 0.55);
  float light = smoothstep(0.35, 0.9, fbm(p + vec2(0.18, 0.22)));
  vec3 col = mix(uBg, uC1, smoothstep(0.10, 0.48, d));
  col = mix(col, uC2, smoothstep(0.38, 0.78, d));
  col = mix(col, uC3 * 1.25, smoothstep(0.65, 1.0, d) * light * (0.45 + 0.55 * uParams.z));
  fragColor = vec4(col, 1.0);
}`,
  ribbed: `
void main() {
  float t = uTime;
  float ribs = mix(16.0, 52.0, uParams.z);
  float phase = vUv.x * ribs * 6.2831853;
  float refr = sin(phase) * 0.038 * uParams.y;
  float spec = pow(max(0.0, cos(phase)), 18.0) * 0.72;
  vec3 col = vec3(
    palette4(flowField(getAspectPos(vec2(vUv.x + refr * 1.24, vUv.y)) * (1.65 * uParams.x), t)).r,
    palette4(flowField(getAspectPos(vec2(vUv.x + refr, vUv.y)) * (1.65 * uParams.x), t)).g,
    palette4(flowField(getAspectPos(vec2(vUv.x + refr * 0.76, vUv.y)) * (1.65 * uParams.x), t)).b
  );
  col += vec3(spec) * (0.65 + 0.35 * uC3);
  fragColor = vec4(col * (0.88 + 0.14 * cos(phase - 0.6)), 1.0);
}`,
  silk: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.9 * uParams.x);
  vec2 q = vec2(p.x * 0.45, p.y * 1.6);
  float w = fbm(q + vec2(t * 0.20, -t * 0.11));
  float folds = sin(q.y * 3.4 + w * 6.0 * uParams.y + t * 0.75);
  float sheen = pow(0.5 + 0.5 * folds, mix(3.2, 8.0, uParams.z));
  fragColor = vec4(palette4(clamp(w * 0.85 + 0.18 * folds, 0.0, 1.0)) + mix(uC2, vec3(1.0), 0.55) * sheen * 0.82, 1.0);
}`,
  pixel: `
void main() {
  float t = uTime;
  float cells = mix(16.0, 48.0, uParams.z);
  vec2 g = getAspectPos(vUv) * cells;
  vec2 id = floor(g); vec2 local = fract(g);
  float f = flowField((id / cells) * (1.75 * uParams.x), t);
  vec3 col = palette4(mix(f, floor(f * 6.0) / 6.0, 0.55));
  float aa = max(fwidth(local.x), 0.015);
  float bevel = smoothstep(0.0, 0.08 + aa, local.x) * smoothstep(0.0, 0.08 + aa, local.y)
              * smoothstep(0.0, 0.08 + aa, 1.0 - local.x) * smoothstep(0.0, 0.08 + aa, 1.0 - local.y);
  fragColor = vec4(col * mix(0.82, 1.06, bevel), 1.0);
}`,
  liquidmetal: `
float smoothMetalField(vec2 p, float t) {
  vec2 q = vec2(vnoise(p * 1.15 + vec2(t * 0.20, -t * 0.14)), vnoise(p * 1.15 + vec2(4.2 - t * 0.16, 1.7 + t * 0.18)));
  vec2 r = p + (1.35 * uParams.y) * (q - 0.5);
  return smoothstep(0.12, 0.88, vnoise(r * 1.45 + vec2(t * 0.12, t * 0.09)) * 0.65 + vnoise(r * 2.65 - vec2(t * 0.15, -t * 0.11)) * 0.35);
}
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.55 * uParams.x);
  float eps = 0.02;
  float h0 = smoothMetalField(p, t);
  float hx = smoothMetalField(p + vec2(eps, 0.0), t);
  float hy = smoothMetalField(p + vec2(0.0, eps), t);
  vec3 N = normalize(vec3((h0 - hx) * 12.0 * uParams.y, (h0 - hy) * 12.0 * uParams.y, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(sin(t * 0.45) * 0.7, cos(t * 0.38) * 0.7, 0.9));
  float diff = max(dot(N, L1), 0.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
  float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), mix(24.0, 76.0, uParams.z));
  fragColor = vec4(mix(uBg * 1.15, palette4(h0), 0.72) * (0.34 + 0.58 * diff)
    + mix(uC2, uC3, 0.5) * fresnel * 0.78 + mix(uC3, vec3(1.0), 0.68) * spec * 1.42, 1.0);
}`,
  thread: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.75 * uParams.x);
  float f = flowField(p, t);
  float wave = p.y * mix(14.0, 44.0, uParams.z) + f * 10.5 * uParams.y;
  float dist = abs(fract(wave) - 0.5);
  float aa = max(fwidth(wave), 0.015);
  float mask = 1.0 - smoothstep(0.055, 0.055 + aa * 1.4, dist);
  fragColor = vec4(mix(uBg, palette4(clamp(f * 1.08 + vUv.x * 0.18, 0.0, 1.0)) * 1.16, mask), 1.0);
}`,
  contour: `
void main() {
  float t = uTime;
  float f = flowField(getAspectPos(vUv) * (1.55 * uParams.x), t);
  float v = f * mix(6.0, 18.0, uParams.z);
  float dist = abs(fract(v - 0.5) - 0.5);
  float fw = max(fwidth(v), 0.003);
  float line = 1.0 - smoothstep(fw * 0.55, fw * 1.65, dist);
  fragColor = vec4(mix(uBg, uC1 * 0.26, smoothstep(0.15, 0.85, f)) + palette4(clamp(f * 1.1, 0.0, 1.0)) * (line * 1.28 + exp(-dist * 8.5) * 0.22), 1.0);
}`,
  prism: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.75 * uParams.x);
  float shift = mix(0.03, 0.12, uParams.z) * uParams.y;
  vec3 col = vec3(
    palette4(pow(clamp(flowField(p + vec2(shift, 0.0), t), 0.0, 1.0), 0.92)).r,
    palette4(pow(clamp(flowField(p, t), 0.0, 1.0), 0.92)).g,
    palette4(pow(clamp(flowField(p - vec2(shift, 0.0), t), 0.0, 1.0), 0.92)).b
  );
  col += mix(uC2, vec3(1.0), 0.45) * pow(smoothstep(0.54, 0.95, flowField(p, t)), 2.2) * 1.3;
  fragColor = vec4(col, 1.0);
}`,
  auroraglass: `
void main() {
  float t = uTime;
  float freq = mix(8.0, 26.0, uParams.z);
  float glassWave = sin(vUv.x * freq + t * 0.35) * 0.016 * uParams.y;
  vec2 p = getAspectPos(vec2(vUv.x + glassWave, vUv.y)) * (1.45 * uParams.x);
  float c1 = sin(p.x * 2.6 + fbm(vec2(p.x * 1.4, t * 0.22)) * 3.8 * uParams.y + t * 0.4);
  float c2 = sin(p.x * 1.8 - fbm(vec2(p.x * 1.1 + 3.1, -t * 0.18)) * 3.2 * uParams.y - t * 0.3);
  float b1 = exp(-abs(p.y * 1.9 + c1 * 0.38) * 3.4);
  float b2 = exp(-abs(p.y * 1.6 - 0.18 + c2 * 0.42) * 3.0);
  float rays = 0.68 + 0.32 * sin(p.x * 18.0 + c1 * 4.0);
  vec3 aurora = (uC1 * b1 * 1.25 + uC2 * b2 * 1.15 + uC3 * (b1 * b2) * 1.6) * rays;
  float frost = pow(max(0.0, cos(vUv.x * freq + t * 0.35)), 12.0) * 0.18;
  fragColor = vec4(uBg + aurora + vec3(frost) * mix(uC2, vec3(1.0), 0.5), 1.0);
}`,
  meshgradient: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * uParams.x;
  float w = 0.25 + 0.35 * uParams.y;
  vec2 o1 = vec2(sin(t * 0.42) * 0.55, cos(t * 0.34) * 0.35);
  vec2 o2 = vec2(cos(t * 0.38 + 1.8) * 0.62, sin(t * 0.46 + 0.7) * 0.38);
  vec2 o3 = vec2(sin(t * 0.31 + 3.4) * 0.48, cos(t * 0.52 + 2.2) * 0.42);
  vec2 o4 = vec2(cos(t * 0.27 + 4.9) * 0.52, sin(t * 0.29 + 3.9) * 0.30);
  float sharp = mix(2.2, 4.8, uParams.z);
  float w1 = exp(-dot(p - o1, p - o1) * sharp);
  float w2 = exp(-dot(p - o2, p - o2) * sharp * (0.9 + 0.1 * sin(t * 0.5)));
  float w3 = exp(-dot(p - o3, p - o3) * sharp * 1.15);
  float w4 = exp(-dot(p - o4, p - o4) * sharp * 0.85) * w;
  float lin = uMouse.w;
  vec3 bg = mix(uBg, srgbToLinear(uBg), lin);
  vec3 c1 = mix(uC1, srgbToLinear(uC1), lin);
  vec3 c2 = mix(uC2, srgbToLinear(uC2), lin);
  vec3 c3 = mix(uC3, srgbToLinear(uC3), lin);
  vec3 col = (bg * 0.48 + c1 * w1 * 1.35 + c2 * w2 * 1.35 + c3 * w3 * 1.45 + mix(c2, c3, 0.5) * w4) / (0.48 + w1 + w2 + w3 + w4);
  fragColor = vec4(mix(col, linearToSrgb(col), lin) + c3 * pow(max(w3, 0.0), 2.2) * 0.35, 1.0);
}`,
  nebula: `
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.85 * uParams.x);
  vec2 q = vec2(fbm(p + vec2(t * 0.08, -t * 0.05)), fbm(rot2(0.8) * p + vec2(-t * 0.06, t * 0.07)));
  float cloud = fbm(p + q * (1.8 * uParams.y));
  float dust = fbm(p * 2.2 - q * 1.2 + vec2(t * 0.04, 0.0));
  float core = smoothstep(0.28, 0.92, cloud * 0.65 + dust * 0.35);
  float sr = hash12(floor((getAspectPos(vUv) + vec2(t * 0.008, 0.0)) * 90.0));
  float stars = smoothstep(0.992, 0.999, sr) * (0.65 + 0.35 * sin(t * 3.0 + sr * 40.0)) * mix(0.4, 1.2, uParams.z);
  vec3 col = mix(uBg, uC1 * 1.15, smoothstep(0.12, 0.58, cloud));
  col = mix(col, uC2 * 1.1, smoothstep(0.38, 0.80, core));
  col += uC3 * pow(core, 3.0) * (0.9 + 0.6 * uParams.z) + mix(uC3, vec3(1.0), 0.7) * stars;
  fragColor = vec4(col, 1.0);
}`,
  kineticgrid: `
void main() {
  float t = uTime;
  vec2 rawP = getAspectPos(vUv);
  float wave = sin(length(rawP) * 7.0 - t * 1.4) * 0.08 * uParams.y;
  vec2 p = rawP * (1.0 + wave) * uParams.x;
  float horizon = p.y - 0.05;
  float depth = 1.0 / (abs(horizon) + 0.18);
  vec2 gp = vec2(p.x * depth * 0.9, depth * 0.72 + t * 0.85 * sign(horizon + 0.0001));
  vec2 gridUv = gp * mix(2.4, 5.5, uParams.z);
  vec2 g = abs(fract(gridUv - 0.5) - 0.5);
  vec2 fw = max(fwidth(gridUv), vec2(0.015));
  float line = max(1.0 - smoothstep(fw.x * 0.4, fw.x * 1.9, g.x), 1.0 - smoothstep(fw.y * 0.4, fw.y * 1.9, g.y));
  float fade = exp(-abs(horizon) * 1.35) * smoothstep(0.01, 0.22, abs(horizon));
  float hzGlow = exp(-abs(horizon) * 10.0);
  float fog = fbm(vec2(p.x * 2.2, horizon * 3.0 + t * 0.15));
  vec3 gridCol = mix(uC2, uC3, clamp(depth * 0.25, 0.0, 1.0));
  fragColor = vec4(uBg + uC1 * fog * 0.28 + gridCol * line * fade * 1.45 + mix(uC2, uC3, 0.65) * hzGlow * (0.65 + 0.45 * uParams.z), 1.0);
}`,
  chromefluid: `
float fluidHeight(vec2 p, float t) {
  vec2 q = p;
  for (int i = 1; i <= 3; i++) {
    float fi = float(i);
    q += vec2((0.32 * uParams.y / fi) * sin(fi * q.y * 1.9 + t * 0.65), (0.32 * uParams.y / fi) * cos(fi * q.x * 1.9 - t * 0.55));
  }
  return sin(q.x * 2.2 + q.y * 1.8) * 0.5 + 0.5 + fbm(q * 0.7) * 0.35;
}
void main() {
  float t = uTime;
  vec2 p = getAspectPos(vUv) * (1.8 * uParams.x);
  float eps = 0.018;
  float h0 = fluidHeight(p, t);
  float hx = fluidHeight(p + vec2(eps, 0.0), t);
  float hy = fluidHeight(p + vec2(0.0, eps), t);
  vec3 N = normalize(vec3((h0 - hx) * 14.0, (h0 - hy) * 14.0, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(cos(t * 0.5) * 0.7, sin(t * 0.4) * 0.7, 0.85));
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), mix(26.0, 90.0, uParams.z));
  vec3 irid = thinFilmSpectrum(dot(N, V) * 2.2 + h0 * 0.6 + t * 0.12);
  vec3 tint = mix(mix(uC1, uC2, clamp(h0 * 0.8, 0.0, 1.0)), uC3, fres);
  fragColor = vec4(mix(uBg, tint, 0.78) * (0.42 + 0.58 * max(dot(N, L), 0.0))
    + mix(irid * uC3, uC3, 0.45) * fres * 1.15 + mix(uC3, vec3(1.0), 0.75) * spec * 1.55, 1.0);
}`
};
