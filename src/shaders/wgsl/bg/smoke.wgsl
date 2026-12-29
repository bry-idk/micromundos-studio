import { BgUniforms, fbm, getAspectPos } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.9 * u.params.x) + vec2f(t * 0.13, -t * 0.08);
  let n1 = fbm(p);
  let n2 = fbm(p * 1.85 + vec2f(n1 * 2.1 * u.params.y, -t * 0.15));
  let d = smoothstep(0.18, 0.86, n1 * 0.45 + n2 * 0.55);
  let light = smoothstep(0.35, 0.9, fbm(p + vec2f(0.18, 0.22)));
  var col = mix(u.bg.rgb, u.c1.rgb, smoothstep(0.10, 0.48, d));
  col = mix(col, u.c2.rgb, smoothstep(0.38, 0.78, d));
  col = mix(col, u.c3.rgb * 1.25, smoothstep(0.65, 1.0, d) * light * (0.45 + 0.55 * u.params.z));
  return vec4f(col, 1.0);
}
