import { BgUniforms, fbm, getAspectPos } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let rawP = getAspectPos(vUv, u);
  let wave = sin(length(rawP) * 7.0 - t * 1.4) * 0.08 * u.params.y;
  let p = rawP * (1.0 + wave) * u.params.x;

  // Perspective plane + upper horizon grid
  let horizon = p.y - 0.05;
  let depth = 1.0 / (abs(horizon) + 0.18);
  let gp = vec2f(p.x * depth * 0.9, depth * 0.72 + t * 0.85 * sign(horizon + 0.0001));
  let density = mix(2.4, 5.5, u.params.z);
  let gridUv = gp * density;
  let g = abs(fract(gridUv - 0.5) - 0.5);
  let fw = max(fwidth(gridUv), vec2f(0.015));
  let lineX = 1.0 - smoothstep(fw.x * 0.4, fw.x * 1.9, g.x);
  let lineY = 1.0 - smoothstep(fw.y * 0.4, fw.y * 1.9, g.y);
  let line = max(lineX, lineY);
  let fade = exp(-abs(horizon) * 1.35) * smoothstep(0.01, 0.22, abs(horizon));
  let hzGlow = exp(-abs(horizon) * 10.0);

  let fog = fbm(vec2f(p.x * 2.2, horizon * 3.0 + t * 0.15));
  let gridCol = mix(u.c2.rgb, u.c3.rgb, clamp(depth * 0.25, 0.0, 1.0));
  var col = u.bg.rgb + u.c1.rgb * fog * 0.28;
  col += gridCol * line * fade * 1.45;
  col += mix(u.c2.rgb, u.c3.rgb, 0.65) * hzGlow * (0.65 + 0.45 * u.params.z);
  return vec4f(col, 1.0);
}
