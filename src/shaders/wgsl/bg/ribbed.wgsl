import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let ribs = mix(16.0, 52.0, u.params.z);
  let phase = vUv.x * ribs * 6.2831853;
  let refr = sin(phase) * 0.038 * u.params.y;
  let spec = pow(max(0.0, cos(phase)), 18.0) * 0.72;
  let r = palette4(flowField(getAspectPos(vec2f(vUv.x + refr * 1.24, vUv.y), u) * (1.65 * u.params.x), t, u.params.y), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).r;
  let g = palette4(flowField(getAspectPos(vec2f(vUv.x + refr, vUv.y), u) * (1.65 * u.params.x), t, u.params.y), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).g;
  let b = palette4(flowField(getAspectPos(vec2f(vUv.x + refr * 0.76, vUv.y), u) * (1.65 * u.params.x), t, u.params.y), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w).b;
  var col = vec3f(r, g, b) + vec3f(spec) * (0.65 + 0.35 * u.c3.rgb);
  col *= (0.88 + 0.14 * cos(phase - 0.6));
  return vec4f(col, 1.0);
}
