struct TextBlurUniforms {
  dir: vec4f, // xy: step dir
};

@group(0) @binding(0) var<uniform> u: TextBlurUniforms;
@group(0) @binding(1) var uSrcTex: texture_2d<f32>;
@group(0) @binding(2) var uSamp: sampler;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let d = u.dir.xy;
  var acc = textureSampleLevel(uSrcTex, uSamp, uv, 0.0).a * 0.1964825;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 1.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 1.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.175713;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 2.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 2.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.121703;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 3.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 3.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.065984;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 4.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 4.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.028002;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 5.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 5.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.0093;
  acc += (textureSampleLevel(uSrcTex, uSamp, clamp(uv + d * 6.0, vec2f(0.0), vec2f(1.0)), 0.0).a
        + textureSampleLevel(uSrcTex, uSamp, clamp(uv - d * 6.0, vec2f(0.0), vec2f(1.0)), 0.0).a) * 0.0024;
  return vec4f(acc, acc, acc, acc);
}
