import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let f = flowField(getAspectPos(vUv, u) * (1.55 * u.params.x), t, u.params.y);
  let v = f * mix(6.0, 18.0, u.params.z);
  let dist = abs(fract(v - 0.5) - 0.5);
  let fw = max(fwidth(v), 0.003);
  let line = 1.0 - smoothstep(fw * 0.55, fw * 1.65, dist);
  let col = mix(u.bg.rgb, u.c1.rgb * 0.26, smoothstep(0.15, 0.85, f))
    + palette4(clamp(f * 1.1, 0.0, 1.0), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w)
      * (line * 1.28 + exp(-dist * 8.5) * 0.22);
  return vec4f(col, 1.0);
}
