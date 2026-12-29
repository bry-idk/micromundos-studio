import { BgUniforms, getAspectPos, palette4, vnoise } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

fn smoothMetalField(p: vec2f, t: f32, warp: f32) -> f32 {
  let q = vec2f(
    vnoise(p * 1.15 + vec2f(t * 0.20, -t * 0.14)),
    vnoise(p * 1.15 + vec2f(4.2 - t * 0.16, 1.7 + t * 0.18))
  );
  let r = p + (1.35 * warp) * (q - 0.5);
  let v = vnoise(r * 1.45 + vec2f(t * 0.12, t * 0.09)) * 0.65
    + vnoise(r * 2.65 - vec2f(t * 0.15, -t * 0.11)) * 0.35;
  return smoothstep(0.12, 0.88, v);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let p = getAspectPos(vUv, u) * (1.55 * u.params.x);
  let eps = 0.02;
  let h0 = smoothMetalField(p, t, u.params.y);
  let hx = smoothMetalField(p + vec2f(eps, 0.0), t, u.params.y);
  let hy = smoothMetalField(p + vec2f(0.0, eps), t, u.params.y);
  let N = normalize(vec3f((h0 - hx) * 12.0 * u.params.y, (h0 - hy) * 12.0 * u.params.y, 1.0));
  let V = vec3f(0.0, 0.0, 1.0);
  let L1 = normalize(vec3f(sin(t * 0.45) * 0.7, cos(t * 0.38) * 0.7, 0.9));
  let diff = max(dot(N, L1), 0.0);
  let fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
  let spec = pow(max(dot(N, normalize(L1 + V)), 0.0), mix(24.0, 76.0, u.params.z));
  let baseP = palette4(h0, u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w);
  let col = mix(u.bg.rgb * 1.15, baseP, 0.72) * (0.34 + 0.58 * diff)
    + mix(u.c2.rgb, u.c3.rgb, 0.5) * fresnel * 0.78
    + mix(u.c3.rgb, vec3f(1.0), 0.68) * spec * 1.42;
  return vec4f(col, 1.0);
}
