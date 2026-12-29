import { BgUniforms, fbm, getAspectPos, thinFilmSpectrum } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

fn fluidHeight(p: vec2f, t: f32, warp: f32) -> f32 {
  var q = p;
  for (var i = 1; i <= 3; i++) {
    let fi = f32(i);
    q += vec2f(
      (0.32 * warp / fi) * sin(fi * q.y * 1.9 + t * 0.65),
      (0.32 * warp / fi) * cos(fi * q.x * 1.9 - t * 0.55)
    );
  }
  return sin(q.x * 2.2 + q.y * 1.8) * 0.5 + 0.5 + fbm(q * 0.7) * 0.35;
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.8 * u.params.x);
  let eps = 0.018;
  let h0 = fluidHeight(p, t, u.params.y);
  let hx = fluidHeight(p + vec2f(eps, 0.0), t, u.params.y);
  let hy = fluidHeight(p + vec2f(0.0, eps), t, u.params.y);
  let N = normalize(vec3f((h0 - hx) * 14.0, (h0 - hy) * 14.0, 1.0));
  let V = vec3f(0.0, 0.0, 1.0);
  let L = normalize(vec3f(cos(t * 0.5) * 0.7, sin(t * 0.4) * 0.7, 0.85));
  let fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  let spec = pow(max(dot(N, normalize(L + V)), 0.0), mix(26.0, 90.0, u.params.z));
  let irid = thinFilmSpectrum(dot(N, V) * 2.2 + h0 * 0.6 + t * 0.12);
  let tint = mix(mix(u.c1.rgb, u.c2.rgb, clamp(h0 * 0.8, 0.0, 1.0)), u.c3.rgb, fres);
  let col = mix(u.bg.rgb, tint, 0.78) * (0.42 + 0.58 * max(dot(N, L), 0.0))
    + mix(irid * u.c3.rgb, u.c3.rgb, 0.45) * fres * 1.15
    + mix(u.c3.rgb, vec3f(1.0), 0.75) * spec * 1.55;
  return vec4f(col, 1.0);
}
