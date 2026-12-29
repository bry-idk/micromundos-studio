import { BgUniforms, fbm, getAspectPos } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let freq = mix(8.0, 26.0, u.params.z);
  let glassWave = sin(vUv.x * freq + t * 0.35) * 0.016 * u.params.y;
  let p = getAspectPos(vec2f(vUv.x + glassWave, vUv.y), u) * (1.45 * u.params.x);
  let c1 = sin(p.x * 2.6 + fbm(vec2f(p.x * 1.4, t * 0.22)) * 3.8 * u.params.y + t * 0.4);
  let c2 = sin(p.x * 1.8 - fbm(vec2f(p.x * 1.1 + 3.1, -t * 0.18)) * 3.2 * u.params.y - t * 0.3);
  let b1 = exp(-abs(p.y * 1.9 + c1 * 0.38) * 3.4);
  let b2 = exp(-abs(p.y * 1.6 - 0.18 + c2 * 0.42) * 3.0);
  let rays = 0.68 + 0.32 * sin(p.x * 18.0 + c1 * 4.0);
  let aurora = (u.c1.rgb * b1 * 1.25 + u.c2.rgb * b2 * 1.15 + u.c3.rgb * (b1 * b2) * 1.6) * rays;
  let frost = pow(max(0.0, cos(vUv.x * freq + t * 0.35)), 12.0) * 0.18;
  return vec4f(u.bg.rgb + aurora + vec3f(frost) * mix(u.c2.rgb, vec3f(1.0), 0.5), 1.0);
}
