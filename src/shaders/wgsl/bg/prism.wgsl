import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.75 * u.params.x);
  let shift = mix(0.03, 0.12, u.params.z) * u.params.y;
  let fR = flowField(p + vec2f(shift, 0.0), t, u.params.y);
  let fG = flowField(p, t, u.params.y);
  let fB = flowField(p - vec2f(shift, 0.0), t, u.params.y);
  let col = vec3f(
    palette4(pow(clamp(fR, 0.0, 1.0), 0.92), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).r,
    palette4(pow(clamp(fG, 0.0, 1.0), 0.92), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).g,
    palette4(pow(clamp(fB, 0.0, 1.0), 0.92), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).b
  ) + mix(u.c2.rgb, vec3f(1.0), 0.45) * pow(smoothstep(0.54, 0.95, fG), 2.2) * 1.3;
  return vec4f(col, 1.0);
}
