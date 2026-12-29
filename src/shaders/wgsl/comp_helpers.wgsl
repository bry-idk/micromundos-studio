// Shared composite & post-FX helpers for Micromundos Studio v3 (vgpu)
export struct CompUniforms {
  timeRes: vec4f,         // x: time, y: resX, z: resY, w: textTime
  post: vec4f,            // x: brightness, y: bloomAmt, z: sharpen, w: aberration
  grade: vec4f,           // x: contrast, y: saturation, z: vignette, w: grain
  textFlags: vec4f,       // x: enabled, y: intensity, z: shadowMode, w: protectMode
  textColor: vec4f,       // rgb
  textAccent: vec4f,      // rgb
  shadowColor: vec4f,     // rgb, a: opacity
  shadowParams: vec4f,    // xy: offsetUV, z: protectAmt, w: transparentOnly
  textBounds: vec4f,      // xy: center (top-origin), zw: halfSize
  glassParams: vec4f,     // x: radius, y: opacity, z: rotationRad, w: unused
};

export struct BaseFrame {
  col: vec3f,
  a: f32,
  shMask: f32,
  haloMask: f32,
  N: vec3f,
  diff: f32,
  spec: f32,
  fresnel: f32,
  L: vec3f,
  V: vec3f,
  H: vec3f,
};

export fn hash12c(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

export fn acesToneMap(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}

export fn sdRoundBox(p: vec2f, b: vec2f, r: f32) -> f32 {
  let q = abs(p) - b + vec2f(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2f(0.0))) - r;
}

export fn thinFilmSpectrum(phase: f32) -> vec3f {
  return 0.5 + 0.5 * cos(6.28318 * (phase + vec3f(0.0, 0.33, 0.67)));
}

export fn applyColorGrading(colIn: vec3f, contrast: f32, saturation: f32) -> vec3f {
  var c = (colIn - 0.5) * contrast + 0.5;
  let lum = dot(max(c, vec3f(0.0)), vec3f(0.2126, 0.7152, 0.0722));
  c = mix(vec3f(lum), c, saturation);
  return clamp(c, vec3f(0.0), vec3f(1.0));
}

export fn finalizeOutput(
  colIn: vec3f,
  uv: vec2f,
  fragPos: vec4f,
  u: CompUniforms,
  outAlpha: f32
) -> vec4f {
  if (u.shadowParams.w > 0.5) {
    return vec4f(clamp(colIn, vec3f(0.0), vec3f(1.0)), clamp(outAlpha, 0.0, 1.0));
  }
  let resY = max(u.timeRes.z, 1.0);
  let refScale = 1080.0 / resY;
  let t = u.timeRes.x;
  let gSeed = floor(t * 24.0) * 0.73;
  let fc = floor(fragPos.xy * refScale);
  var col = colIn + vec3f((hash12c(fc + vec2f(gSeed * 19.1, gSeed * 37.3)) - 0.5) * u.grade.w);
  let vig = clamp(1.0 - dot(uv - 0.5, uv - 0.5) * (u.grade.z * 1.45), 0.35, 1.0);
  col *= vig;
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
