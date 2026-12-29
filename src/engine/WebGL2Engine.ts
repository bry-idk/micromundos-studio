import { hexToVec3 } from '../core/colors';
import { SHADERS } from '../core/catalogs';
import type { AppState, RenderEngine } from '../core/types';
import { BG_BODIES_300, BG_COMMON_300, VERT_300 } from '../shaders/glsl/bgShaders';
import {
  BLOOM_FRAG_300,
  COMP_HEADER_300,
  COMP_POST_MAIN,
  COMP_PRE_MAIN,
  TEXT_BLUR_FRAG_300,
  TEXT_SHADER_SNIPPETS
} from '../shaders/glsl/postShaders';

interface RT {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

interface BgEntry {
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

export class WebGL2Engine implements RenderEngine {
  readonly kind = 'webgl2' as const;
  isHDR = false;
  label = 'WEBGL2 · LDR8';

  private readonly gl: WebGL2RenderingContext;
  private readonly emptyVao: WebGLVertexArrayObject;
  private readonly sharedVert: WebGLShader;
  private readonly bloomProg: WebGLProgram;
  private readonly bloomU: Record<string, WebGLUniformLocation | null>;
  private readonly textBlurProg: WebGLProgram;
  private readonly textBlurU: Record<string, WebGLUniformLocation | null>;
  private readonly bgCache = new Map<string, BgEntry>();
  private readonly compCache = new Map<number, BgEntry>();
  private readonly textTex: WebGLTexture;

  private readonly rtScene: RT;
  private readonly rtBloomA: RT;
  private readonly rtBloomB: RT;
  private readonly rtBloomC: RT;
  private readonly rtBloomD: RT;
  private readonly rtBgBlurA: RT;
  private readonly rtBgBlurB: RT;
  private readonly rtBevelA: RT;
  private readonly rtBevelB: RT;
  private readonly rtShadowA: RT;
  private readonly rtShadowB: RT;

  private useFloatFbo: boolean;
  private onContextLost?: () => void;

  constructor(canvas: HTMLCanvasElement, onContextLost?: () => void) {
    this.onContextLost = onContextLost;
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    if (!gl) {
      throw new Error('WebGL2 no está disponible en este navegador.');
    }
    this.gl = gl;

    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.onContextLost?.();
    });

    this.emptyVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.emptyVao);

    this.sharedVert = this.compileShader(gl.VERTEX_SHADER, VERT_300, 'VERTEX');
    this.bloomProg = this.buildProgram(BLOOM_FRAG_300, 'BLOOM');
    this.bloomU = {
      srcTex: gl.getUniformLocation(this.bloomProg, 'uSrcTex'),
      dir: gl.getUniformLocation(this.bloomProg, 'uDir'),
      extract: gl.getUniformLocation(this.bloomProg, 'uExtract'),
      spread: gl.getUniformLocation(this.bloomProg, 'uSpread')
    };

    this.textBlurProg = this.buildProgram(TEXT_BLUR_FRAG_300, 'TEXT_BLUR');
    this.textBlurU = {
      srcTex: gl.getUniformLocation(this.textBlurProg, 'uSrcTex'),
      dir: gl.getUniformLocation(this.textBlurProg, 'uDir')
    };

    this.useFloatFbo = Boolean(
      gl.getExtension('EXT_color_buffer_float') &&
      gl.getExtension('OES_texture_float_linear')
    );

    this.rtScene = this.createRT();
    this.rtBloomA = this.createRT();
    this.rtBloomB = this.createRT();
    this.rtBloomC = this.createRT();
    this.rtBloomD = this.createRT();
    this.rtBgBlurA = this.createRT();
    this.rtBgBlurB = this.createRT();
    this.rtBevelA = this.createRT();
    this.rtBevelB = this.createRT();
    this.rtShadowA = this.createRT();
    this.rtShadowB = this.createRT();

    this.textTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

    this.resize(Math.max(1, canvas.width || 1280), Math.max(1, canvas.height || 720));
  }

  private compileShader(type: number, src: string, label: string): WebGLShader {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || 'Error sin detalles';
      gl.deleteShader(sh);
      throw new Error(`[${label}] Error GLSL:\n${log}`);
    }
    return sh;
  }

  private buildProgram(fsSrc: string, label: string): WebGLProgram {
    const gl = this.gl;
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSrc, label);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, this.sharedVert);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'Error de enlace';
      gl.deleteProgram(prog);
      throw new Error(`[${label}] Link error:\n${log}`);
    }
    return prog;
  }

  private createRT(): RT {
    const gl = this.gl;
    const fbo = gl.createFramebuffer()!;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { fbo, tex, w: 0, h: 0 };
  }

  private allocateRT(rt: RT, w: number, h: number, wantHDR: boolean): boolean {
    const gl = this.gl;
    rt.w = w;
    rt.h = h;
    gl.bindTexture(gl.TEXTURE_2D, rt.tex);
    if (wantHDR) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok;
  }

  private getBgEntry(id: string): BgEntry {
    const hit = this.bgCache.get(id);
    if (hit) return hit;
    const gl = this.gl;
    let prog: WebGLProgram;
    try {
      prog = this.buildProgram(BG_COMMON_300 + (BG_BODIES_300[id] ?? BG_BODIES_300.fallback), `BG:${id}`);
    } catch {
      prog = this.buildProgram(BG_COMMON_300 + BG_BODIES_300.fallback, 'BG:fallback');
    }
    const entry: BgEntry = {
      prog,
      u: {
        time: gl.getUniformLocation(prog, 'uTime'),
        res: gl.getUniformLocation(prog, 'uRes'),
        seed: gl.getUniformLocation(prog, 'uSeed'),
        params: gl.getUniformLocation(prog, 'uParams'),
        mouse: gl.getUniformLocation(prog, 'uMouse'),
        bg: gl.getUniformLocation(prog, 'uBg'),
        c1: gl.getUniformLocation(prog, 'uC1'),
        c2: gl.getUniformLocation(prog, 'uC2'),
        c3: gl.getUniformLocation(prog, 'uC3')
      }
    };
    this.bgCache.set(id, entry);
    return entry;
  }

  private getCompEntry(textShaderId: number): BgEntry {
    const hit = this.compCache.get(textShaderId);
    if (hit) return hit;
    const gl = this.gl;
    const snippet = TEXT_SHADER_SNIPPETS[textShaderId] ?? TEXT_SHADER_SNIPPETS[0];
    const prog = this.buildProgram(COMP_HEADER_300 + COMP_PRE_MAIN + snippet + COMP_POST_MAIN, `TEXT:${textShaderId}`);
    const entry: BgEntry = {
      prog,
      u: {
        time: gl.getUniformLocation(prog, 'uTime'),
        textTime: gl.getUniformLocation(prog, 'uTextTime'),
        res: gl.getUniformLocation(prog, 'uRes'),
        brightness: gl.getUniformLocation(prog, 'uBrightness'),
        contrast: gl.getUniformLocation(prog, 'uContrast'),
        saturation: gl.getUniformLocation(prog, 'uSaturation'),
        vignette: gl.getUniformLocation(prog, 'uVignette'),
        bloomAmt: gl.getUniformLocation(prog, 'uBloomAmt'),
        sharpen: gl.getUniformLocation(prog, 'uSharpen'),
        aberration: gl.getUniformLocation(prog, 'uAberration'),
        grain: gl.getUniformLocation(prog, 'uGrain'),
        sceneTex: gl.getUniformLocation(prog, 'uSceneTex'),
        bloomTex: gl.getUniformLocation(prog, 'uBloomTex'),
        bloomWideTex: gl.getUniformLocation(prog, 'uBloomWideTex'),
        bgBlurTex: gl.getUniformLocation(prog, 'uBgBlurTex'),
        textTex: gl.getUniformLocation(prog, 'uTextTex'),
        textBevelTex: gl.getUniformLocation(prog, 'uTextBevelTex'),
        textShadowTex: gl.getUniformLocation(prog, 'uTextShadowTex'),
        textEnabled: gl.getUniformLocation(prog, 'uTextEnabled'),
        textIntensity: gl.getUniformLocation(prog, 'uTextIntensity'),
        textColor: gl.getUniformLocation(prog, 'uTextColor'),
        textAccent: gl.getUniformLocation(prog, 'uTextAccent'),
        shadowColor: gl.getUniformLocation(prog, 'uShadowColor'),
        shadowMode: gl.getUniformLocation(prog, 'uShadowMode'),
        shadowOffset: gl.getUniformLocation(prog, 'uShadowOffset'),
        shadowOpacity: gl.getUniformLocation(prog, 'uShadowOpacity'),
        protectMode: gl.getUniformLocation(prog, 'uProtectMode'),
        protectAmt: gl.getUniformLocation(prog, 'uProtectAmt'),
        textBounds: gl.getUniformLocation(prog, 'uTextBounds'),
        glassParams: gl.getUniformLocation(prog, 'uGlassParams'),
        transOnly: gl.getUniformLocation(prog, 'uTransOnly')
      }
    };
    this.compCache.set(textShaderId, entry);
    return entry;
  }

  precompile(shaderId: string, textShaderId: number): number {
    const bgCached = this.bgCache.has(shaderId);
    const compCached = this.compCache.has(textShaderId);
    if (bgCached && compCached) return -1;
    const t0 = performance.now();
    this.getBgEntry(shaderId);
    this.getCompEntry(textShaderId);
    return Math.max(1, Math.round(performance.now() - t0));
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const hw = Math.max(1, w >> 1);
    const hh = Math.max(1, h >> 1);
    const qw = Math.max(1, w >> 2);
    const qh = Math.max(1, h >> 2);

    if (this.useFloatFbo) {
      const ok =
        this.allocateRT(this.rtScene, w, h, true) &&
        this.allocateRT(this.rtBloomA, hw, hh, true) &&
        this.allocateRT(this.rtBloomB, hw, hh, true) &&
        this.allocateRT(this.rtBloomC, qw, qh, true) &&
        this.allocateRT(this.rtBloomD, qw, qh, true) &&
        this.allocateRT(this.rtBgBlurA, qw, qh, true) &&
        this.allocateRT(this.rtBgBlurB, qw, qh, true);
      if (!ok) this.useFloatFbo = false;
    }

    if (!this.useFloatFbo) {
      this.allocateRT(this.rtScene, w, h, false);
      this.allocateRT(this.rtBloomA, hw, hh, false);
      this.allocateRT(this.rtBloomB, hw, hh, false);
      this.allocateRT(this.rtBloomC, qw, qh, false);
      this.allocateRT(this.rtBloomD, qw, qh, false);
      this.allocateRT(this.rtBgBlurA, qw, qh, false);
      this.allocateRT(this.rtBgBlurB, qw, qh, false);
    }

    this.allocateRT(this.rtBevelA, hw, hh, false);
    this.allocateRT(this.rtBevelB, hw, hh, false);
    this.allocateRT(this.rtShadowA, hw, hh, false);
    this.allocateRT(this.rtShadowB, hw, hh, false);

    this.isHDR = this.useFloatFbo;
    this.label = this.isHDR ? 'WEBGL2 · HDR16F' : 'WEBGL2 · LDR8';
  }

  uploadTextCanvas(canvas: HTMLCanvasElement): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  private runTextGaussianPasses(shadowBlur: number): void {
    const gl = this.gl;
    const bw = this.rtBevelA.w;
    const bh = this.rtBevelA.h;
    gl.useProgram(this.textBlurProg);
    gl.uniform1i(this.textBlurU.srcTex, 0);
    gl.viewport(0, 0, bw, bh);

    const bevelStep = Math.max(1.0, Math.min(bw, bh) * 0.0022);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBevelA.fbo);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.uniform2f(this.textBlurU.dir, bevelStep / bw, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBevelB.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.rtBevelA.tex);
    gl.uniform2f(this.textBlurU.dir, 0.0, bevelStep / bh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const shStep = Math.max(1.2, Math.min(bw, bh) * 0.0095 * shadowBlur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtShadowA.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.textTex);
    gl.uniform2f(this.textBlurU.dir, shStep / bw, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtShadowB.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.rtShadowA.tex);
    gl.uniform2f(this.textBlurU.dir, 0.0, shStep / bh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(state: AppState, time: number, width: number, height: number): void {
    const gl = this.gl;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    if (this.rtScene.w !== w || this.rtScene.h !== h) {
      this.resize(w, h);
    }

    const bg = hexToVec3(state.colors.bg);
    const c1 = hexToVec3(state.colors.c1);
    const c2 = hexToVec3(state.colors.c2);
    const c3 = hexToVec3(state.colors.c3);
    const tc = hexToVec3(state.text.color);
    const ta = hexToVec3(state.text.accent);
    const sc = hexToVec3(state.text.shadowColor);

    const transOnly = state.textOnlyTransparent;
    const showText = state.text.enabled && (!state.isExporting || state.exportIncludeText || transOnly);
    const needBgBlur = showText && state.text.protectMode === 2 && !transOnly;

    gl.bindVertexArray(this.emptyVao);

    if (showText && state.textDirty) {
      this.runTextGaussianPasses(state.text.shadowBlur);
      state.textDirty = false;
    }

    if (!transOnly) {
      // Background pass
      const bgEntry = this.getBgEntry(state.shaderId);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtScene.fbo);
      gl.viewport(0, 0, w, h);
      gl.useProgram(bgEntry.prog);
      gl.uniform1f(bgEntry.u.time, time);
      gl.uniform2f(bgEntry.u.res, w, h);
      gl.uniform1f(bgEntry.u.seed, state.seed);
      gl.uniform4f(bgEntry.u.params, state.scale, state.warp, state.detail, state.brightness);
      gl.uniform4f(bgEntry.u.mouse, state.mouse.x, state.mouse.y, state.mouseEnabled ? 1.0 : 0.0, state.linearBlend ? 1.0 : 0.0);
      gl.uniform3f(bgEntry.u.bg, bg[0], bg[1], bg[2]);
      gl.uniform3f(bgEntry.u.c1, c1[0], c1[1], c1[2]);
      gl.uniform3f(bgEntry.u.c2, c2[0], c2[1], c2[2]);
      gl.uniform3f(bgEntry.u.c3, c3[0], c3[1], c3[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Bloom dual-mip
      gl.useProgram(this.bloomProg);
      gl.uniform1i(this.bloomU.srcTex, 0);
      gl.activeTexture(gl.TEXTURE0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBloomA.fbo);
      gl.viewport(0, 0, this.rtBloomA.w, this.rtBloomA.h);
      gl.bindTexture(gl.TEXTURE_2D, this.rtScene.tex);
      gl.uniform2f(this.bloomU.dir, 1.0 / this.rtBloomA.w, 0.0);
      gl.uniform1f(this.bloomU.extract, 1.0);
      gl.uniform1f(this.bloomU.spread, 1.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBloomB.fbo);
      gl.bindTexture(gl.TEXTURE_2D, this.rtBloomA.tex);
      gl.uniform2f(this.bloomU.dir, 0.0, 1.0 / this.rtBloomB.h);
      gl.uniform1f(this.bloomU.extract, 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBloomC.fbo);
      gl.viewport(0, 0, this.rtBloomC.w, this.rtBloomC.h);
      gl.bindTexture(gl.TEXTURE_2D, this.rtBloomB.tex);
      gl.uniform2f(this.bloomU.dir, 1.0 / this.rtBloomC.w, 0.0);
      gl.uniform1f(this.bloomU.spread, 1.45);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBloomD.fbo);
      gl.bindTexture(gl.TEXTURE_2D, this.rtBloomC.tex);
      gl.uniform2f(this.bloomU.dir, 0.0, 1.0 / this.rtBloomD.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (needBgBlur) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBgBlurA.fbo);
        gl.viewport(0, 0, this.rtBgBlurA.w, this.rtBgBlurA.h);
        gl.bindTexture(gl.TEXTURE_2D, this.rtScene.tex);
        gl.uniform2f(this.bloomU.dir, 1.0 / this.rtBgBlurA.w, 0.0);
        gl.uniform1f(this.bloomU.extract, 0.0);
        gl.uniform1f(this.bloomU.spread, 1.7);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtBgBlurB.fbo);
        gl.bindTexture(gl.TEXTURE_2D, this.rtBgBlurA.tex);
        gl.uniform2f(this.bloomU.dir, 0.0, 1.0 / this.rtBgBlurB.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }

    const compEntry = this.getCompEntry(state.text.shader);
    const cu = compEntry.u;
    const activeShader = SHADERS.find(s => s.id === state.shaderId);
    const smartProtect = activeShader && activeShader.highFreq
      ? Math.min(1.0, state.text.protectAmount * 1.18 + 0.10)
      : state.text.protectAmount;

    const angRad = (state.text.shadowAngle * Math.PI) / 180;
    const aspect = w / h;
    const shOffX = Math.cos(angRad) * state.text.shadowDist * (1.0 / aspect);
    const shOffY = Math.sin(angRad) * state.text.shadowDist;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    if (transOnly) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.useProgram(compEntry.prog);

    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.rtScene.tex); gl.uniform1i(cu.sceneTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rtBloomB.tex); gl.uniform1i(cu.bloomTex, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.rtBloomD.tex); gl.uniform1i(cu.bloomWideTex, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.rtBgBlurB.tex); gl.uniform1i(cu.bgBlurTex, 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.textTex); gl.uniform1i(cu.textTex, 4);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.rtBevelB.tex); gl.uniform1i(cu.textBevelTex, 5);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.rtShadowB.tex); gl.uniform1i(cu.textShadowTex, 6);

    gl.uniform1f(cu.time, time);
    gl.uniform1f(cu.textTime, time * state.text.animSpeed);
    gl.uniform2f(cu.res, w, h);
    gl.uniform1f(cu.brightness, state.brightness);
    gl.uniform1f(cu.contrast, state.contrast);
    gl.uniform1f(cu.saturation, state.saturation);
    gl.uniform1f(cu.vignette, state.vignette);
    gl.uniform1f(cu.bloomAmt, state.bloom);
    gl.uniform1f(cu.sharpen, state.sharpen);
    gl.uniform1f(cu.aberration, state.aberration);
    gl.uniform1f(cu.grain, state.grain);
    gl.uniform1f(cu.textEnabled, showText ? 1.0 : 0.0);
    gl.uniform1f(cu.textIntensity, state.text.intensity);
    gl.uniform3f(cu.textColor, tc[0], tc[1], tc[2]);
    gl.uniform3f(cu.textAccent, ta[0], ta[1], ta[2]);
    gl.uniform3f(cu.shadowColor, sc[0], sc[1], sc[2]);
    gl.uniform1i(cu.shadowMode, state.text.shadowMode);
    gl.uniform2f(cu.shadowOffset, shOffX, shOffY);
    gl.uniform1f(cu.shadowOpacity, state.text.shadowOpacity);
    gl.uniform1i(cu.protectMode, state.text.protectMode);
    gl.uniform1f(cu.protectAmt, smartProtect);
    gl.uniform4f(cu.textBounds, state.text.bounds[0], state.text.bounds[1], state.text.bounds[2], state.text.bounds[3]);
    gl.uniform3f(cu.glassParams, state.text.glassRadius, state.text.glassOpacity, (state.text.rotation * Math.PI) / 180);
    gl.uniform1f(cu.transOnly, transOnly ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    const gl = this.gl;
    this.bgCache.forEach(e => gl.deleteProgram(e.prog));
    this.compCache.forEach(e => gl.deleteProgram(e.prog));
    gl.deleteProgram(this.bloomProg);
    gl.deleteProgram(this.textBlurProg);
    gl.deleteShader(this.sharedVert);
    gl.deleteVertexArray(this.emptyVao);
    gl.deleteTexture(this.textTex);
    [
      this.rtScene, this.rtBloomA, this.rtBloomB, this.rtBloomC, this.rtBloomD,
      this.rtBgBlurA, this.rtBgBlurB, this.rtBevelA, this.rtBevelB, this.rtShadowA, this.rtShadowB
    ].forEach(rt => {
      gl.deleteTexture(rt.tex);
      gl.deleteFramebuffer(rt.fbo);
    });
  }
}
