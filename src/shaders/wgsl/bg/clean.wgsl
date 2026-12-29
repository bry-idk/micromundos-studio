import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.45 * u.params.x);
  let f = flowField(p, t, u.params.y);
  let wave = 0.5 + 0.5 * sin(f * 4.6 + p.x * 0.85 - t * 0.35);
  let col = palette4(mix(f, wave, 0.44), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w)
    + 0.22 * u.c3.rgb * smoothstep(0.64, 1.0, f);
  return vec4f(col, 1.0);
}
