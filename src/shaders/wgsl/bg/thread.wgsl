import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.75 * u.params.x);
  let f = flowField(p, t, u.params.y);
  let wave = p.y * mix(14.0, 44.0, u.params.z) + f * 10.5 * u.params.y;
  let dist = abs(fract(wave) - 0.5);
  let aa = max(fwidth(wave), 0.015);
  let mask = 1.0 - smoothstep(0.055, 0.055 + aa * 1.4, dist);
  let c = palette4(clamp(f * 1.08 + vUv.x * 0.18, 0.0, 1.0), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w) * 1.16;
  return vec4f(mix(u.bg.rgb, c, mask), 1.0);
}
