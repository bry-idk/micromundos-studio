import { BgUniforms, flowField, getAspectPos, hash12, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f, @builtin(position) fragPos: vec4f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let refScale = 1080.0 / max(u.timeResSeed.z, 1.0);
  let p = getAspectPos(vUv, u) * (1.65 * u.params.x);
  let seed = floor(t * 24.0) * 0.37;
  let fc = floor(fragPos.xy * refScale);
  let n1 = hash12(fc + vec2f(seed * 17.3, seed * 31.7));
  let n2 = hash12(fc + vec2f(seed * 41.1 + 19.0, seed * 13.3 + 7.0));
  let gAmt = mix(0.08, 0.26, u.params.z);
  let jitter = (vec2f(n1, n2) - 0.5) * gAmt * 0.34;
  let arc = sin(p.x * 1.55 + p.y * 1.15 + t * 0.38) * 0.5 + 0.5;
  let f = mix(flowField(p + jitter, t, u.params.y), arc, 0.36);
  let col = palette4(smoothstep(0.14, 0.88, f), u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w)
    + vec3f((n1 - 0.5) * gAmt * 1.25);
  return vec4f(max(col, vec3f(0.0)), 1.0);
}
