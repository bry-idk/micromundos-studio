import { BgUniforms, fbm, getAspectPos, hash12, rot2 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.85 * u.params.x);
  let q = vec2f(
    fbm(p + vec2f(t * 0.08, -t * 0.05)),
    fbm(rot2(0.8) * p + vec2f(-t * 0.06, t * 0.07))
  );
  let cloud = fbm(p + q * (1.8 * u.params.y));
  let dust = fbm(p * 2.2 - q * 1.2 + vec2f(t * 0.04, 0.0));
  let core = smoothstep(0.28, 0.92, cloud * 0.65 + dust * 0.35);

  let sg = floor((getAspectPos(vUv, u) + vec2f(t * 0.008, 0.0)) * 90.0);
  let sr = hash12(sg);
  let twinkle = 0.65 + 0.35 * sin(t * 3.0 + sr * 40.0);
  let stars = smoothstep(0.992, 0.999, sr) * twinkle * mix(0.4, 1.2, u.params.z);

  var col = mix(u.bg.rgb, u.c1.rgb * 1.15, smoothstep(0.12, 0.58, cloud));
  col = mix(col, u.c2.rgb * 1.1, smoothstep(0.38, 0.80, core));
  col += u.c3.rgb * pow(core, 3.0) * (0.9 + 0.6 * u.params.z);
  col += mix(u.c3.rgb, vec3f(1.0), 0.7) * stars;
  return vec4f(col, 1.0);
}
