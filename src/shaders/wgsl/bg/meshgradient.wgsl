import { BgUniforms, getAspectPos, linearToSrgb, srgbToLinear } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * u.params.x;
  let w = 0.25 + 0.35 * u.params.y;
  let o1 = vec2f(sin(t * 0.42) * 0.55, cos(t * 0.34) * 0.35);
  let o2 = vec2f(cos(t * 0.38 + 1.8) * 0.62, sin(t * 0.46 + 0.7) * 0.38);
  let o3 = vec2f(sin(t * 0.31 + 3.4) * 0.48, cos(t * 0.52 + 2.2) * 0.42);
  let o4 = vec2f(cos(t * 0.27 + 4.9) * 0.52, sin(t * 0.29 + 3.9) * 0.30);

  let sharp = mix(2.2, 4.8, u.params.z);
  let w1 = exp(-dot(p - o1, p - o1) * sharp);
  let w2 = exp(-dot(p - o2, p - o2) * sharp * (0.9 + 0.1 * sin(t * 0.5)));
  let w3 = exp(-dot(p - o3, p - o3) * sharp * 1.15);
  let w4 = exp(-dot(p - o4, p - o4) * sharp * 0.85) * w;

  let lin = u.mouse.w;
  let bg = mix(u.bg.rgb, srgbToLinear(u.bg.rgb), lin);
  let c1 = mix(u.c1.rgb, srgbToLinear(u.c1.rgb), lin);
  let c2 = mix(u.c2.rgb, srgbToLinear(u.c2.rgb), lin);
  let c3 = mix(u.c3.rgb, srgbToLinear(u.c3.rgb), lin);

  let total = 0.48 + w1 + w2 + w3 + w4;
  let col = (bg * 0.48 + c1 * w1 * 1.35 + c2 * w2 * 1.35 + c3 * w3 * 1.45 + mix(c2, c3, 0.5) * w4) / total;
  let glow = c3 * pow(max(w3, 0.0), 2.2) * 0.35;
  return vec4f(mix(col, linearToSrgb(col), lin) + glow, 1.0);
}
