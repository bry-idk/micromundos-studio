import {
  effect,
  frame,
  init,
  sampler,
  surface,
  target,
  texture,
  type Effect,
  type Gpu,
  type Surface,
  type Target,
  type Texture
} from 'vgpu';
import { hexToVec3 } from '../core/colors';
import { SHADERS } from '../core/catalogs';
import type { AppState, RenderEngine } from '../core/types';
import { WGSL_BG_SHADERS } from '../shaders/wgsl/bgRegistry';
import bloomWgsl from '../shaders/wgsl/bloom.wgsl';
import textBlurWgsl from '../shaders/wgsl/text_blur.wgsl';
import compositeWgsl from '../shaders/wgsl/composite.wgsl';

export class VgpuEngine implements RenderEngine {
  readonly kind = 'webgpu' as const;
  readonly isHDR: boolean;
  readonly label: string;

  private readonly gpu: Gpu;
  private readonly surf: Surface;
  private readonly linearSampler: GPUSampler;
  private readonly bgEffects = new Map<string, Effect>();
  private readonly bloomH: Effect;
  private readonly bloomV: Effect;
  private readonly bloomWideH: Effect;
  private readonly bloomWideV: Effect;
  private readonly bgBlurH: Effect;
  private readonly bgBlurV: Effect;
  private readonly bevelH: Effect;
  private readonly bevelV: Effect;
  private readonly shadowH: Effect;
  private readonly shadowV: Effect;
  private readonly comp: Effect;

  private readonly rtScene: Target;
  private readonly rtBloomA: Target;
  private readonly rtBloomB: Target;
  private readonly rtBloomC: Target;
  private readonly rtBloomD: Target;
  private readonly rtBgBlurA: Target;
  private readonly rtBgBlurB: Target;
  private readonly rtBevelA: Target;
  private readonly rtBevelB: Target;
  private readonly rtShadowA: Target;
  private readonly rtShadowB: Target;

  private textTex: Texture;
  private textW = 0;
  private textH = 0;
  private lastW = 0;
  private lastH = 0;
  private disposed = false;

  private constructor(gpu: Gpu, canvas: HTMLCanvasElement, hdrFormat: GPUTextureFormat, isHDR: boolean) {
    this.gpu = gpu;
    this.isHDR = isHDR;
    this.label = isHDR ? 'WEBGPU · VGPU · HDR16F' : 'WEBGPU · VGPU · LDR8';

    const w = Math.max(1, canvas.width || 1280);
    const h = Math.max(1, canvas.height || 720);
    const hw = Math.max(1, w >> 1);
    const hh = Math.max(1, h >> 1);
    const qw = Math.max(1, w >> 2);
    const qh = Math.max(1, h >> 2);

    this.surf = surface(gpu, canvas, {
      autoResize: false,
      size: [w, h],
      alphaMode: 'premultiplied',
      clearColor: [0, 0, 0, 0],
      label: 'micromundos-surface'
    });

    this.linearSampler = sampler(gpu, {
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge'
    });

    this.rtScene = target(gpu, { size: [w, h], format: hdrFormat, label: 'rt-scene' });
    this.rtBloomA = target(gpu, { size: [hw, hh], format: hdrFormat, label: 'rt-bloom-a' });
    this.rtBloomB = target(gpu, { size: [hw, hh], format: hdrFormat, label: 'rt-bloom-b' });
    this.rtBloomC = target(gpu, { size: [qw, qh], format: hdrFormat, label: 'rt-bloom-c' });
    this.rtBloomD = target(gpu, { size: [qw, qh], format: hdrFormat, label: 'rt-bloom-d' });
    this.rtBgBlurA = target(gpu, { size: [qw, qh], format: hdrFormat, label: 'rt-bgblur-a' });
    this.rtBgBlurB = target(gpu, { size: [qw, qh], format: hdrFormat, label: 'rt-bgblur-b' });
    this.rtBevelA = target(gpu, { size: [hw, hh], format: 'rgba8unorm', label: 'rt-bevel-a' });
    this.rtBevelB = target(gpu, { size: [hw, hh], format: 'rgba8unorm', label: 'rt-bevel-b' });
    this.rtShadowA = target(gpu, { size: [hw, hh], format: 'rgba8unorm', label: 'rt-shadow-a' });
    this.rtShadowB = target(gpu, { size: [hw, hh], format: 'rgba8unorm', label: 'rt-shadow-b' });

    this.textTex = texture(gpu, {
      kind: '2d',
      size: [w, h],
      format: 'rgba8unorm',
      usage: ['texture_binding', 'copy_dst', 'render_attachment'],
      label: 'text-source'
    });
    this.textW = w;
    this.textH = h;
    this.lastW = w;
    this.lastH = h;

    this.bloomH = effect(gpu, bloomWgsl, { label: 'bloom-h', set: { uSrcTex: this.rtScene, uSamp: this.linearSampler } });
    this.bloomV = effect(gpu, bloomWgsl, { label: 'bloom-v', set: { uSrcTex: this.rtBloomA, uSamp: this.linearSampler } });
    this.bloomWideH = effect(gpu, bloomWgsl, { label: 'bloom-wide-h', set: { uSrcTex: this.rtBloomB, uSamp: this.linearSampler } });
    this.bloomWideV = effect(gpu, bloomWgsl, { label: 'bloom-wide-v', set: { uSrcTex: this.rtBloomC, uSamp: this.linearSampler } });

    this.bgBlurH = effect(gpu, bloomWgsl, { label: 'bg-blur-h', set: { uSrcTex: this.rtScene, uSamp: this.linearSampler } });
    this.bgBlurV = effect(gpu, bloomWgsl, { label: 'bg-blur-v', set: { uSrcTex: this.rtBgBlurA, uSamp: this.linearSampler } });

    this.bevelH = effect(gpu, textBlurWgsl, { label: 'bevel-h', set: { uSrcTex: this.textTex, uSamp: this.linearSampler } });
    this.bevelV = effect(gpu, textBlurWgsl, { label: 'bevel-v', set: { uSrcTex: this.rtBevelA, uSamp: this.linearSampler } });
    this.shadowH = effect(gpu, textBlurWgsl, { label: 'shadow-h', set: { uSrcTex: this.textTex, uSamp: this.linearSampler } });
    this.shadowV = effect(gpu, textBlurWgsl, { label: 'shadow-v', set: { uSrcTex: this.rtShadowA, uSamp: this.linearSampler } });

    this.comp = effect(gpu, compositeWgsl, {
      label: 'composite',
      set: {
        uSceneTex: this.rtScene,
        uBloomTex: this.rtBloomB,
        uBloomWideTex: this.rtBloomD,
        uBgBlurTex: this.rtBgBlurB,
        uTextTex: this.textTex,
        uTextBevelTex: this.rtBevelB,
        uTextShadowTex: this.rtShadowB,
        uSamp: this.linearSampler
      }
    });
  }

  static async create(canvas: HTMLCanvasElement): Promise<VgpuEngine> {
    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      throw new Error('WebGPU no está disponible en este navegador.');
    }
    const gpu = await init({ powerPreference: 'high-performance', label: 'micromundos-vgpu' });
    let isHDR = false;
    let hdrFormat: GPUTextureFormat = 'rgba8unorm';
    try {
      const probe = target(gpu, { size: [4, 4], format: 'rgba16float', label: 'hdr-probe' });
      probe.color.destroy();
      isHDR = true;
      hdrFormat = 'rgba16float';
    } catch {
      isHDR = false;
      hdrFormat = 'rgba8unorm';
    }
    return new VgpuEngine(gpu, canvas, hdrFormat, isHDR);
  }

  private getBgEffect(shaderId: string): Effect {
    const existing = this.bgEffects.get(shaderId);
    if (existing) return existing;
    const src = WGSL_BG_SHADERS[shaderId] ?? WGSL_BG_SHADERS.caustics;
    const eff = effect(this.gpu, src, { label: `bg-${shaderId}` });
    this.bgEffects.set(shaderId, eff);
    return eff;
  }

  precompile(shaderId: string, _textShaderId: number): number {
    if (this.bgEffects.has(shaderId)) return -1;
    const t0 = performance.now();
    this.getBgEffect(shaderId);
    return Math.max(1, Math.round(performance.now() - t0));
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    if (w === this.lastW && h === this.lastH) return;
    this.lastW = w;
    this.lastH = h;
    const hw = Math.max(1, w >> 1);
    const hh = Math.max(1, h >> 1);
    const qw = Math.max(1, w >> 2);
    const qh = Math.max(1, h >> 2);

    this.surf.resize([w, h]);
    this.rtScene.resize([w, h]);
    this.rtBloomA.resize([hw, hh]);
    this.rtBloomB.resize([hw, hh]);
    this.rtBloomC.resize([qw, qh]);
    this.rtBloomD.resize([qw, qh]);
    this.rtBgBlurA.resize([qw, qh]);
    this.rtBgBlurB.resize([qw, qh]);
    this.rtBevelA.resize([hw, hh]);
    this.rtBevelB.resize([hw, hh]);
    this.rtShadowA.resize([hw, hh]);
    this.rtShadowB.resize([hw, hh]);
  }

  uploadTextCanvas(canvas: HTMLCanvasElement): void {
    if (this.disposed) return;
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);

    if (w !== this.textW || h !== this.textH) {
      const nextTex = texture(this.gpu, {
        kind: '2d',
        size: [w, h],
        format: 'rgba8unorm',
        usage: ['texture_binding', 'copy_dst', 'render_attachment'],
        label: 'text-source'
      });
      this.bevelH.set({ uSrcTex: nextTex });
      this.shadowH.set({ uSrcTex: nextTex });
      this.comp.set({ uTextTex: nextTex });
      this.textTex.destroy();
      this.textTex = nextTex;
      this.textW = w;
      this.textH = h;
    }

    this.gpu.gpu.queue.copyExternalImageToTexture(
      { source: canvas, flipY: false },
      { texture: this.textTex.gpu },
      [w, h]
    );
  }

  render(state: AppState, time: number, width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    if (w !== this.lastW || h !== this.lastH) {
      this.resize(w, h);
    }

    const bg = hexToVec3(state.colors.bg);
    const c1 = hexToVec3(state.colors.c1);
    const c2 = hexToVec3(state.colors.c2);
    const c3 = hexToVec3(state.colors.c3);
    const tc = hexToVec3(state.text.color);
    const ta = hexToVec3(state.text.accent);
    const sc = hexToVec3(state.text.shadowColor);

    const activeShader = SHADERS.find(s => s.id === state.shaderId);
    const smartProtect = activeShader && activeShader.highFreq
      ? Math.min(1.0, state.text.protectAmount * 1.18 + 0.10)
      : state.text.protectAmount;

    const transOnly = state.textOnlyTransparent;
    const showText = state.text.enabled && (!state.isExporting || state.exportIncludeText || transOnly);
    const needBgBlur = showText && state.text.protectMode === 2 && !transOnly;
    const angRad = (state.text.shadowAngle * Math.PI) / 180;
    const aspect = w / h;
    const shOffX = Math.cos(angRad) * state.text.shadowDist * (1.0 / aspect);
    const shOffY = Math.sin(angRad) * state.text.shadowDist;

    const bgEff = this.getBgEffect(state.shaderId);
    bgEff.set({
      u: {
        timeResSeed: [time, w, h, state.seed],
        params: [state.scale, state.warp, state.detail, state.brightness],
        mouse: [state.mouse.x, state.mouse.y, state.mouseEnabled ? 1.0 : 0.0, state.linearBlend ? 1.0 : 0.0],
        bg: [bg[0], bg[1], bg[2], 1.0],
        c1: [c1[0], c1[1], c1[2], 1.0],
        c2: [c2[0], c2[1], c2[2], 1.0],
        c3: [c3[0], c3[1], c3[2], 1.0]
      }
    });

    const hw = this.rtBloomA.size[0];
    const hh = this.rtBloomA.size[1];
    const qw = this.rtBloomC.size[0];
    const qh = this.rtBloomC.size[1];

    if (!transOnly) {
      this.bloomH.set({ u: { dirExtract: [1 / hw, 0, 1.0, 1.0] } });
      this.bloomV.set({ u: { dirExtract: [0, 1 / hh, 0.0, 1.0] } });
      this.bloomWideH.set({ u: { dirExtract: [1 / qw, 0, 0.0, 1.45] } });
      this.bloomWideV.set({ u: { dirExtract: [0, 1 / qh, 0.0, 1.45] } });
    }

    if (needBgBlur) {
      this.bgBlurH.set({ u: { dirExtract: [1 / qw, 0, 0.0, 1.7] } });
      this.bgBlurV.set({ u: { dirExtract: [0, 1 / qh, 0.0, 1.7] } });
    }

    const doTextBlur = showText && state.textDirty;
    if (doTextBlur) {
      const bevelStep = Math.max(1.0, Math.min(hw, hh) * 0.0022);
      const shStep = Math.max(1.2, Math.min(hw, hh) * 0.0095 * state.text.shadowBlur);
      this.bevelH.set({ u: { dir: [bevelStep / hw, 0, 0, 0] } });
      this.bevelV.set({ u: { dir: [0, bevelStep / hh, 0, 0] } });
      this.shadowH.set({ u: { dir: [shStep / hw, 0, 0, 0] } });
      this.shadowV.set({ u: { dir: [0, shStep / hh, 0, 0] } });
    }

    this.comp.set({
      u: {
        timeRes: [time, w, h, time * state.text.animSpeed],
        post: [state.brightness, state.bloom, state.sharpen, state.aberration],
        grade: [state.contrast, state.saturation, state.vignette, state.grain],
        textFlags: [showText ? 1.0 : 0.0, state.text.intensity, state.text.shadowMode, state.text.protectMode],
        textColor: [tc[0], tc[1], tc[2], 1.0],
        textAccent: [ta[0], ta[1], ta[2], 1.0],
        shadowColor: [sc[0], sc[1], sc[2], state.text.shadowOpacity],
        shadowParams: [shOffX, shOffY, smartProtect, transOnly ? 1.0 : 0.0],
        textBounds: state.text.bounds,
        glassParams: [state.text.glassRadius, state.text.glassOpacity, (state.text.rotation * Math.PI) / 180, state.text.shader]
      }
    });

    frame(this.gpu, f => {
      if (!transOnly) {
        f.pass(this.rtScene, bgEff);
        f.pass(this.rtBloomA, this.bloomH);
        f.pass(this.rtBloomB, this.bloomV);
        f.pass(this.rtBloomC, this.bloomWideH);
        f.pass(this.rtBloomD, this.bloomWideV);
      }
      if (needBgBlur) {
        f.pass(this.rtBgBlurA, this.bgBlurH);
        f.pass(this.rtBgBlurB, this.bgBlurV);
      }
      if (doTextBlur) {
        f.pass(this.rtBevelA, this.bevelH);
        f.pass(this.rtBevelB, this.bevelV);
        f.pass(this.rtShadowA, this.shadowH);
        f.pass(this.rtShadowB, this.shadowV);
      }
      f.pass({ target: this.surf, clear: [0, 0, 0, 0] }, p => {
        p.draw(this.comp);
      });
    });

    if (doTextBlur) state.textDirty = false;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.bgEffects.forEach(eff => eff.dispose());
    this.bgEffects.clear();
    this.bloomH.dispose();
    this.bloomV.dispose();
    this.bloomWideH.dispose();
    this.bloomWideV.dispose();
    this.bgBlurH.dispose();
    this.bgBlurV.dispose();
    this.bevelH.dispose();
    this.bevelV.dispose();
    this.shadowH.dispose();
    this.shadowV.dispose();
    this.comp.dispose();
    this.textTex.destroy();
    this.surf.dispose();
    // All offscreen Target textures belong to `gpu` and are released by `gpu.dispose()`.
    this.gpu.dispose();
  }
}
