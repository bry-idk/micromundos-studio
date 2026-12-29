import { BgUniforms, fbm, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.9 * u.params.x);
  let q = vec2f(p.x * 0.45, p.y * 1.6);
  let w = fbm(q + vec2f(t * 0.20, -t * 0.11));
  let folds = sin(q.y * 3.4 + w * 6.0 * u.params.y + t * 0.75);
  let sheen = pow(0.5 + 0.5 * folds, mix(3.2, 8.0, u.params.z));
  let col = palette4(clamp(w * 0.85 + 0.18 * folds, 0.0, 1.0), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w)
    + mix(u.c2.rgb, vec3f(1.0), 0.55) * sheen * 0.82;
  return vec4f(col, 1.0);
}
