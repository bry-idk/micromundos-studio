import { BgUniforms, flowField, getAspectPos, palette4, rot2 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u);
  let density = mix(24.0, 72.0, u.params.z);
  let ang = 0.45 + 0.06 * sin(t * 0.25);
  let gridUv = (rot2(ang) * p) * density;
  let cell = floor(gridUv);
  let local = fract(gridUv) - 0.5;
  let f = flowField((rot2(-ang) * (cell / density)) * (1.75 * u.params.x), t, u.params.y);
  let radius = clamp(f * 0.54, 0.05, 0.46);
  let dist = length(local);
  let aa = max(fwidth(dist), 0.015);
  let mask = 1.0 - smoothstep(radius - aa, radius + aa, dist);
  let c = palette4(clamp(f * 1.12, 0.0, 1.0), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w) * 1.12;
  return vec4f(mix(u.bg.rgb, c, mask), 1.0);
}
