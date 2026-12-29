import { BgUniforms, getAspectPos, hash22 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

fn voronoiEdge(p: vec2f, t: f32) -> f32 {
  let n = floor(p);
  let f = fract(p);
  var md1 = 8.0;
  var md2 = 8.0;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let g = vec2f(f32(i), f32(j));
      let o = 0.5 + 0.44 * sin(t * 0.85 + 6.28318 * hash22(n + g));
      let r = g + o - f;
      let d = dot(r, r);
      if (d < md1) {
        md2 = md1;
        md1 = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return sqrt(md2) - sqrt(md1);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  var p = getAspectPos(vUv, u) * (2.5 * u.params.x);
  p += 0.20 * u.params.y * vec2f(sin(p.y * 1.3 + t * 0.65), cos(p.x * 1.3 - t * 0.55));
  let sharp = mix(14.0, 42.0, u.params.z);
  let eR = voronoiEdge(p + vec2f(0.012, 0.0), t);
  let eG = voronoiEdge(p, t);
  let eB = voronoiEdge(p - vec2f(0.012, 0.0), t);
  let fw = max(fwidth(eG), 0.002);
  let core = vec3f(exp(-eR * sharp), exp(-eG * sharp), exp(-eB * sharp));
  let ridge = smoothstep(0.06, 0.0, eG - fw);
  let glow = exp(-eG * (sharp * 0.24)) * 0.55;
  let grad = clamp(vUv.x * 0.72 + vUv.y * 0.28 + 0.12 * sin(t * 0.4), 0.0, 1.0);
  let tint = mix(mix(u.c1.rgb, u.c2.rgb, smoothstep(0.0, 0.55, grad)), u.c3.rgb, smoothstep(0.45, 1.0, grad));
  let col = u.bg.rgb + tint * (core * 2.2 + glow) + vec3f(1.0) * (pow(core.g, 3.0) * 0.85 + ridge * 0.35);
  return vec4f(col, 1.0);
}
