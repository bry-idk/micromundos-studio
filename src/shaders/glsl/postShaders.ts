export const BLOOM_FRAG_300 = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uSrcTex;
uniform vec2 uDir;
uniform float uExtract;
uniform float uSpread;
vec3 extractBright(vec3 c) {
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float threshold = 0.88;
  float knee = 0.38;
  float soft = clamp((lum - threshold + knee) / (2.0 * knee), 0.0, 1.0);
  float contrib = max(lum - threshold, soft * soft * knee) / max(lum, 0.0001);
  return c * contrib;
}
void main() {
  vec3 c0 = texture(uSrcTex, vUv).rgb;
  vec3 acc = mix(c0, extractBright(c0), uExtract) * 0.227027;
  vec2 d1 = uDir * (1.8 * uSpread);
  vec2 d2 = uDir * (3.6 * uSpread);
  vec2 d3 = uDir * (5.4 * uSpread);
  vec2 d4 = uDir * (7.2 * uSpread);
  acc += (mix(texture(uSrcTex, clamp(vUv + d1, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv + d1, 0.0, 1.0)).rgb), uExtract)
        + mix(texture(uSrcTex, clamp(vUv - d1, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv - d1, 0.0, 1.0)).rgb), uExtract)) * 0.1945946;
  acc += (mix(texture(uSrcTex, clamp(vUv + d2, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv + d2, 0.0, 1.0)).rgb), uExtract)
        + mix(texture(uSrcTex, clamp(vUv - d2, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv - d2, 0.0, 1.0)).rgb), uExtract)) * 0.1216216;
  acc += (mix(texture(uSrcTex, clamp(vUv + d3, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv + d3, 0.0, 1.0)).rgb), uExtract)
        + mix(texture(uSrcTex, clamp(vUv - d3, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv - d3, 0.0, 1.0)).rgb), uExtract)) * 0.054054;
  acc += (mix(texture(uSrcTex, clamp(vUv + d4, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv + d4, 0.0, 1.0)).rgb), uExtract)
        + mix(texture(uSrcTex, clamp(vUv - d4, 0.0, 1.0)).rgb, extractBright(texture(uSrcTex, clamp(vUv - d4, 0.0, 1.0)).rgb), uExtract)) * 0.016216;
  fragColor = vec4(acc, 1.0);
}
`;

export const TEXT_BLUR_FRAG_300 = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uSrcTex;
uniform vec2 uDir;
void main() {
  float acc = texture(uSrcTex, vUv).a * 0.1964825;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 1.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 1.0, 0.0, 1.0)).a) * 0.175713;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 2.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 2.0, 0.0, 1.0)).a) * 0.121703;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 3.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 3.0, 0.0, 1.0)).a) * 0.065984;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 4.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 4.0, 0.0, 1.0)).a) * 0.028002;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 5.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 5.0, 0.0, 1.0)).a) * 0.0093;
  acc += (texture(uSrcTex, clamp(vUv + uDir * 6.0, 0.0, 1.0)).a + texture(uSrcTex, clamp(vUv - uDir * 6.0, 0.0, 1.0)).a) * 0.0024;
  fragColor = vec4(acc, acc, acc, acc);
}
`;

export const COMP_HEADER_300 = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform float uTime;
uniform float uTextTime;
uniform vec2 uRes;
uniform float uBrightness;
uniform float uContrast;
uniform float uSaturation;
uniform float uVignette;
uniform float uBloomAmt;
uniform float uSharpen;
uniform float uAberration;
uniform float uGrain;
uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform sampler2D uBloomWideTex;
uniform sampler2D uBgBlurTex;
uniform sampler2D uTextTex;
uniform sampler2D uTextBevelTex;
uniform sampler2D uTextShadowTex;
uniform float uTextEnabled;
uniform float uTextIntensity;
uniform vec3 uTextColor;
uniform vec3 uTextAccent;
uniform vec3 uShadowColor;
uniform int uShadowMode;
uniform vec2 uShadowOffset;
uniform float uShadowOpacity;
uniform int uProtectMode;
uniform float uProtectAmt;
uniform vec4 uTextBounds;
uniform vec3 uGlassParams;
uniform float uTransOnly;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 sampleScene(vec2 uv) { return texture(uSceneTex, clamp(uv, 0.0, 1.0)).rgb; }
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
vec3 getTextNormal3D(vec2 tUv, vec2 px, float strength) {
  vec2 s = px * 2.2;
  float tl = texture(uTextBevelTex, clamp(tUv + vec2(-s.x, -s.y), 0.0, 1.0)).a;
  float t  = texture(uTextBevelTex, clamp(tUv + vec2( 0.0, -s.y), 0.0, 1.0)).a;
  float tr = texture(uTextBevelTex, clamp(tUv + vec2( s.x, -s.y), 0.0, 1.0)).a;
  float l  = texture(uTextBevelTex, clamp(tUv + vec2(-s.x,  0.0), 0.0, 1.0)).a;
  float r  = texture(uTextBevelTex, clamp(tUv + vec2( s.x,  0.0), 0.0, 1.0)).a;
  float bl = texture(uTextBevelTex, clamp(tUv + vec2(-s.x,  s.y), 0.0, 1.0)).a;
  float b  = texture(uTextBevelTex, clamp(tUv + vec2( 0.0,  s.y), 0.0, 1.0)).a;
  float br = texture(uTextBevelTex, clamp(tUv + vec2( s.x,  s.y), 0.0, 1.0)).a;
  float dx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
  float dy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr);
  return normalize(vec3(-dx * strength, dy * strength, 1.0));
}
vec3 thinFilmSpectrum(float phase) { return 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67))); }
vec3 applyGrade(vec3 c) {
  c = (c - 0.5) * uContrast + 0.5;
  float lum = dot(max(c, vec3(0.0)), vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(lum), c, uSaturation), 0.0, 1.0);
}
`;

export const COMP_PRE_MAIN = `
void main() {
  vec2 uv = vUv;
  float t = uTextTime;
  vec2 px = 1.0 / max(uRes, vec2(1.0));
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 refPx = vec2(1.0 / (1080.0 * aspect), 1.0 / 1080.0);
  vec2 aspScale = vec2(1.0 / aspect, 1.0);
  bool transOnly = uTransOnly > 0.5;

  vec2 abDir = (uv - 0.5) * uAberration * 0.015;
  vec3 rawScene = vec3(sampleScene(uv + abDir).r, sampleScene(uv).g, sampleScene(uv - abDir).b);
  vec3 blur4 = (sampleScene(uv + vec2(px.x, 0.0)) + sampleScene(uv - vec2(px.x, 0.0))
              + sampleScene(uv + vec2(0.0, px.y)) + sampleScene(uv - vec2(0.0, px.y))) * 0.25;
  rawScene = max(rawScene + (rawScene - blur4) * (uSharpen * 1.45), 0.0);

  vec3 bloomWide = texture(uBloomWideTex, uv).rgb;
  vec3 bloom = texture(uBloomTex, uv).rgb * 0.65 + bloomWide * 0.85;
  vec3 col = transOnly ? vec3(0.0) : applyGrade(acesToneMap((rawScene + bloom * uBloomAmt) * uBrightness));
  float outAlpha = transOnly ? 0.0 : 1.0;

  if (uTextEnabled > 0.5) {
    vec2 tUv = vec2(uv.x, 1.0 - uv.y);
    float a = texture(uTextTex, clamp(tUv, 0.0, 1.0)).a;
    float shMask = texture(uTextShadowTex, clamp(tUv - uShadowOffset, 0.0, 1.0)).a;
    float haloMask = texture(uTextShadowTex, clamp(tUv, 0.0, 1.0)).a;
    float pAmt = clamp(uProtectAmt, 0.0, 1.0);

    if (!transOnly) {
      if (uProtectMode == 1 && pAmt > 0.01) {
        vec3 calmBg = mix(col, acesToneMap(bloom * 0.85), 0.32 * pAmt);
        col = mix(col, calmBg * (1.0 - 0.65 * pAmt), haloMask * 0.90);
      } else if (uProtectMode == 2 && pAmt > 0.01) {
        vec2 asp = vec2(aspect, 1.0);
        vec2 center = uTextBounds.xy;
        float cs = cos(-uGlassParams.z); float sn = sin(-uGlassParams.z);
        vec2 rel = (tUv - center) * asp;
        rel = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
        float d = sdRoundBox(rel, uTextBounds.zw * asp, uGlassParams.x);
        float cardMask = 1.0 - smoothstep(-0.002, 0.0025, d);
        float borderMask = (1.0 - smoothstep(0.0, 0.003, abs(d))) * 0.65;
        vec3 bgBlurred = acesToneMap((texture(uBgBlurTex, uv).rgb + bloomWide * 0.45) * uBrightness);
        vec3 frosted = mix(bgBlurred * (0.62 - 0.18 * pAmt), vec3(0.02, 0.08, 0.12), uGlassParams.y * 0.55);
        col *= (1.0 - exp(-max(d, 0.0) * 28.0) * 0.38 * (1.0 - cardMask) * pAmt);
        col = mix(col, frosted, cardMask * (0.45 + 0.50 * pAmt));
        col += mix(vec3(1.0), uTextAccent, 0.45) * borderMask * (0.25 + 0.55 * pAmt);
      }
    }

    if (uProtectMode == 3 && pAmt > 0.01) {
      float stroke = 0.0;
      float r = mix(1.6, 3.6, pAmt);
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816;
        stroke = max(stroke, texture(uTextTex, clamp(tUv + vec2(cos(ang), sin(ang)) * refPx * r, 0.0, 1.0)).a);
      }
      float sA = clamp(stroke - a, 0.0, 1.0) * 0.92 * pAmt;
      col = mix(col, vec3(0.01, 0.03, 0.05), sA);
      outAlpha = max(outAlpha, sA);
    }

    if (uShadowMode == 1 && uShadowOpacity > 0.01) {
      float tight = texture(uTextBevelTex, clamp(tUv - uShadowOffset * 0.45, 0.0, 1.0)).a;
      float s1 = shMask * uShadowOpacity * 0.45 * (1.0 - a);
      float s2 = tight * uShadowOpacity * 0.85 * (1.0 - a);
      col = mix(col, uShadowColor, s1);
      col = mix(col, uShadowColor, s2);
      outAlpha = max(outAlpha, max(s1, s2));
    } else if (uShadowMode == 2 && uShadowOpacity > 0.01) {
      float s = shMask * uShadowOpacity * (1.0 - a);
      col = mix(col, uShadowColor, s);
      outAlpha = max(outAlpha, s);
    } else if (uShadowMode == 3 && uShadowOpacity > 0.01) {
      float hardSh = texture(uTextTex, clamp(tUv - uShadowOffset, 0.0, 1.0)).a;
      float s = hardSh * uShadowOpacity * (1.0 - a);
      col = mix(col, mix(uShadowColor, uTextAccent * 0.35, 0.25), s);
      outAlpha = max(outAlpha, s);
    } else if (uShadowMode == 4 && uShadowOpacity > 0.01) {
      float g = shMask * uShadowOpacity * 1.15 * (1.0 - a * 0.45);
      col += uTextAccent * g;
      outAlpha = max(outAlpha, clamp(g * 0.85, 0.0, 1.0));
    }

    float inten = uTextIntensity;
    vec3 N = getTextNormal3D(tUv, refPx, 3.2 * inten);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L = normalize(vec3(sin(t * 0.7) * 0.65, cos(t * 0.55) * 0.55 + 0.3, 0.85));
    vec3 H = normalize(L + V);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    float spec = pow(max(dot(N, H), 0.0), 42.0);
    float diff = max(dot(N, L), 0.0);
`;

export const COMP_POST_MAIN = `
  }
  if (uTransOnly > 0.5) {
    fragColor = vec4(clamp(col, 0.0, 1.0), clamp(outAlpha, 0.0, 1.0));
    return;
  }
  float refScale = 1080.0 / max(uRes.y, 1.0);
  float gSeed = floor(uTime * 24.0) * 0.73;
  vec2 fc = floor(gl_FragCoord.xy * refScale);
  col += vec3((hash12(fc + vec2(gSeed * 19.1, gSeed * 37.3)) - 0.5) * uGrain);
  col *= clamp(1.0 - dot(uv - 0.5, uv - 0.5) * (uVignette * 1.45), 0.35, 1.0);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const TEXT_SHADER_SNIPPETS: Record<number, string> = {
  0: `
    if (a > 0.002) {
      col = mix(col, clamp(uTextColor * (0.92 + 0.14 * diff) + vec3(1.0) * spec * 0.25 * inten, 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  1: `
    if (a > 0.002) {
      vec3 env = acesToneMap(sampleScene(uv + N.xy * (0.06 * inten)) * uBrightness);
      float horizon = smoothstep(-0.35, 0.35, N.y + sin(uv.x * 4.0 - t * 1.6) * 0.18);
      vec3 metal = mix(mix(vec3(0.08, 0.10, 0.14), vec3(0.92, 0.96, 1.0), horizon), env * 1.35 + vec3(0.22), 0.45);
      metal = metal * mix(vec3(1.0), uTextColor, 0.35) + mix(vec3(1.0), uTextAccent, 0.50) * fresnel * 1.15 * inten + vec3(1.0) * spec * 1.45 * inten;
      col = mix(col, clamp(metal, 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  2: `
    if (a > 0.002) {
      vec2 refr = N.xy * (0.045 * inten);
      vec3 glass = acesToneMap(vec3(sampleScene(uv + refr * 1.25).r, sampleScene(uv + refr).g, sampleScene(uv + refr * 0.75).b) * uBrightness * 1.15);
      glass = mix(glass, uTextColor, 0.18) + mix(vec3(1.0), uTextAccent, 0.52) * fresnel * 1.25 * inten + vec3(1.0) * spec * 1.35 * inten;
      col = mix(col, clamp(glass, 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  3: `
    if (a > 0.002) {
      vec3 holo = thinFilmSpectrum((dot(N, V) * 2.2 + uv.x * 1.4 - uv.y * 0.8 + t * 0.35) * inten);
      float sp = pow(hash12(floor(gl_FragCoord.xy * (540.0 / max(uRes.y, 1.0))) + vec2(floor(t * 16.0) * 11.3, 5.7)), 18.0) * 2.2;
      col = mix(col, clamp(mix(uTextColor * 0.35, holo * 1.15, 0.78) * (0.55 + 0.55 * diff) + vec3(1.0) * (spec * 1.3 + fresnel * 0.8 + sp * inten), 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  4: `
    vec2 extDir = normalize(uShadowOffset + vec2(0.0001)) * 0.0034 * inten * aspScale;
    float extAlpha = 0.0; float extDepth = 0.0;
    for (int i = 1; i <= 10; i++) {
      float sa = texture(uTextTex, clamp(tUv - extDir * float(i), 0.0, 1.0)).a;
      if (sa > extAlpha) { extAlpha = sa; extDepth = float(i) / 10.0; }
    }
    if (extAlpha > 0.01 && a < 0.99) {
      col = mix(col, mix(uTextAccent * 0.85, vec3(0.04, 0.08, 0.12), extDepth * 0.82), extAlpha * (1.0 - a));
      outAlpha = max(outAlpha, extAlpha);
    }
    if (a > 0.002) {
      col = mix(col, clamp(uTextColor * (0.85 + 0.22 * diff) + vec3(1.0) * spec * 0.55, 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  5: `
    vec2 meltUv = tUv;
    float wave = sin(uv.x * 22.0 + t * 2.4) * cos(uv.y * 16.0 - t * 1.8);
    meltUv.y -= abs(wave) * 0.012 * inten;
    meltUv.x += sin(uv.y * 28.0 + t * 2.0) * 0.004 * inten * aspScale.x;
    float sharpMa = smoothstep(0.38, 0.55, texture(uTextTex, clamp(meltUv, 0.0, 1.0)).a);
    if (sharpMa > 0.002) {
      vec3 mN = getTextNormal3D(meltUv, refPx, 4.2 * inten);
      vec3 acid = mix(uTextAccent, uTextColor, 0.45 + 0.45 * sin(wave * 3.0 + t)) * (0.55 + 0.55 * max(dot(mN, L), 0.0))
        + vec3(1.0) * (pow(max(dot(mN, H), 0.0), 48.0) * 1.4 + pow(1.0 - max(dot(mN, V), 0.0), 2.8) * 0.8);
      col = mix(col, clamp(acid, 0.0, 1.0), sharpMa);
      outAlpha = max(outAlpha, sharpMa);
    }`,
  6: `
    float flicker = 0.94 + 0.06 * sin(t * 28.0) * sin(t * 7.3);
    float outerGlow = texture(uTextShadowTex, clamp(tUv, 0.0, 1.0)).a;
    float innerGlow = texture(uTextBevelTex, clamp(tUv, 0.0, 1.0)).a;
    float glowAdd = outerGlow * (1.25 * inten * flicker) + innerGlow * (0.75 * inten * flicker);
    col += uTextAccent * outerGlow * (1.25 * inten * flicker) + mix(uTextAccent, vec3(1.0), 0.55) * innerGlow * (0.75 * inten * flicker);
    outAlpha = max(outAlpha, clamp(glowAdd * 0.72, 0.0, 1.0));
    if (a > 0.002) {
      col = mix(col, clamp(mix(uTextAccent * 1.2, mix(uTextColor, vec3(1.0), 0.85), smoothstep(0.35, 0.85, innerGlow)) * flicker, 0.0, 1.0), a);
      outAlpha = max(outAlpha, a);
    }`,
  7: `
    float shift = 0.0065 * inten * (0.7 + 0.3 * sin(uv.y * 14.0 + t * 2.2)) * aspScale.x;
    float aR = texture(uTextTex, clamp(tUv + vec2(shift, 0.0), 0.0, 1.0)).a;
    float aB = texture(uTextTex, clamp(tUv - vec2(shift, 0.0), 0.0, 1.0)).a;
    float maxA = max(aR, max(a, aB));
    col = mix(col, clamp(col * 0.25 + vec3(aR, a, aB) * mix(vec3(1.0), uTextColor, 0.5) * 1.15, 0.0, 1.0), maxA);
    col = mix(col, uTextColor, a * 0.65);
    outAlpha = max(outAlpha, maxA);`,
  8: `
    float aInk2 = texture(uTextTex, clamp(tUv + vec2(refPx.x * 3.5, refPx.y * 2.5) * inten, 0.0, 1.0)).a;
    float dotMask = 1.0 - smoothstep(0.28, 0.36, length(fract((gl_FragCoord.xy * (1080.0 / max(uRes.y, 1.0))) / 5.0) - 0.5));
    if (aInk2 > 0.01) { col = mix(col, uTextAccent, aInk2 * 0.78 * (0.55 + 0.45 * dotMask)); outAlpha = max(outAlpha, aInk2 * 0.9); }
    if (a > 0.002) { col = mix(col, mix(uTextColor * 0.88, uTextColor, dotMask), a * 0.94); outAlpha = max(outAlpha, a); }`,
  9: `
    float rowId = floor(uv.y * 38.0);
    float rnd = hash12(vec2(rowId, floor(t * 12.0) * 1.7));
    float slice = step(0.86, rnd) * (rnd - 0.86) * 0.16 * inten * sign(sin(t * 19.0 + rowId)) * aspScale.x;
    vec2 gUv = vec2(tUv.x + slice, tUv.y);
    float chOff = 0.0045 * inten * aspScale.x;
    float gR = texture(uTextTex, clamp(gUv + vec2(chOff, 0.0), 0.0, 1.0)).a;
    float gG = texture(uTextTex, clamp(gUv, 0.0, 1.0)).a;
    float gB = texture(uTextTex, clamp(gUv - vec2(chOff, 0.0), 0.0, 1.0)).a;
    float maxG = max(gR, max(gG, gB));
    vec3 crt = vec3(gR, gG, gB) * uTextColor * (0.86 + 0.14 * sin((gl_FragCoord.y * (1080.0 / max(uRes.y, 1.0))) * 1.8));
    col = mix(col, clamp(crt + uTextAccent * abs(gR - gB) * 0.6, 0.0, 1.0), maxG);
    outAlpha = max(outAlpha, maxG);`
};
