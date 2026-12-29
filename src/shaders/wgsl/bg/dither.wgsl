import { BgUniforms, flowField, getAspectPos, palette4 } from "../common.wgsl";

@group(0) @binding(0) var<uniform> u: BgUniforms;

fn bayer8x8(pos: vec2f) -> f32 {
  let x = u32(abs(pos.x)) & 7u;
  let y = u32(abs(pos.y)) & 7u;
  let xc = x ^ y;
  let idx = ((y & 1u) << 5u) | ((xc & 1u) << 4u) | ((y & 2u) << 2u) | ((xc & 2u) << 1u) | ((y & 4u) >> 1u) | ((xc & 4u) >> 2u);
  return (f32(idx) + 0.5) / 64.0;
}

@fragment
fn fs_main(@location(0) uv: vec2f, @builtin(position) fragPos: vec4f) -> @location(0) vec4f {
  let vUv = vec2f(uv.x, 1.0 - uv.y);
  let t = u.timeResSeed.x;
  let res = max(vec2f(u.timeResSeed.y, u.timeResSeed.z), vec2f(1.0));
  let refScale = res.y / 1080.0;
  let px = max(1.0, mix(2.0, 8.0, u.params.z) * refScale);
  let cell = floor(vec2f(fragPos.x, res.y - fragPos.y) / px);
  let qUv = (cell * px) / res;
  let f = flowField(getAspectPos(qUv, u) * (1.65 * u.params.x), t, u.params.y);
  let q = floor(f * 4.0 + bayer8x8(cell)) / 4.0;
  return vec4f(palette4(q, u.bg.rgb, u.c1.rgb, u.c2.rgb, u.c3.rgb, u.mouse.w), 1.0);
}
