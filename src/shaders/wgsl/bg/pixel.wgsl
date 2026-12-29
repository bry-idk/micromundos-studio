import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let cells = mix(16.0, 48.0, u.params.z);
  let g = getAspectPos(vUv, u) * cells;
  let id = floor(g);
  let local = fract(g);
  let f = flowField((id / cells) * (1.75 * u.params.x), t, u.params.y);
  let col = palette4(mix(f, floor(f * 6.0) / 6.0, 0.55), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w);
  let aa = max(fwidth(local.x), 0.015);
  let bevel = smoothstep(0.0, 0.08 + aa, local.x) * smoothstep(0.0, 0.08 + aa, local.y)
    * smoothstep(0.0, 0.08 + aa, 1.0 - local.x) * smoothstep(0.0, 0.08 + aa, 1.0 - local.y);
  return vec4f(col * mix(0.82, 1.06, bevel), 1.0);
}
