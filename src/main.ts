import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import {
  COMBO_PRESETS,
  DEFAULT_SLIDER_VALUES,
  PALETTES,
  RATIOS,
  SHADERS,
  TEXT_SHADERS
} from './core/catalogs';
import { generateHarmonyPalette, invertPaletteLuminance, rotateColors } from './core/colors';
import {
  copyCanvasPngToClipboard,
  downloadBlob,
  estimateVideoSizeMB,
  fmtSec,
  getSupportedCodecs
} from './core/exporter';
import {
  createPresetRecord,
  exportPresetsAsJson,
  loadCollapsedCards,
  loadPresets,
  parseImportedPresets,
  saveCollapsedCards,
  savePresets
} from './core/presets';
import { applySnapshot, createInitialState, extractSnapshot, HistoryManager } from './core/state';
import { TextRasterizer } from './core/textRasterizer';
import type {
  EnginePreference,
  ExportResMode,
  GuideMode,
  HarmonyMode,
  PreviewQuality,
  RatioKey,
  RenderEngine,
  ShaderCategory
} from './core/types';
import { createRenderEngine } from './engine/RenderEngine';
import { renderAppShell } from './ui/appShell';
import { icons } from './ui/icons';
import { ModalController } from './ui/modals';

const appRoot = document.getElementById('app')!;
renderAppShell(appRoot);

const state = createInitialState();
const history = new HistoryManager();
const modals = new ModalController();
const rasterizer = new TextRasterizer();

let engine: RenderEngine | null = null;
let canvasEl = document.getElementById('gl-canvas') as HTMLCanvasElement;
let pendingTextRaster = true;

const stageMatEl = document.getElementById('stage-mat')!;
const frameEl = document.getElementById('canvas-frame')!;
const safeGuidesEl = document.getElementById('safe-guides')!;
const safeBoxEl = document.getElementById('safe-box')!;
const safeTagEl = document.getElementById('safe-tag')!;
const snapV = document.getElementById('snap-v')!;
const snapH = document.getElementById('snap-h')!;
const telLineEl = document.getElementById('tel-line')!;
const telDotEl = document.getElementById('tel-dot')!;
const badgeHdrEl = document.getElementById('badge-hdr-mode')!;
const engineActiveEl = document.getElementById('engine-active-label')!;
const fontPreviewEl = document.getElementById('font-preview-box')!;
const fontStatusEl = document.getElementById('font-status')!;

// =========================================================================
// HELPERS
// =========================================================================
function paintSliderFill(el: HTMLInputElement): void {
  const min = parseFloat(el.min) || 0;
  const max = parseFloat(el.max) || 100;
  const val = parseFloat(el.value) || 0;
  const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
  el.style.background = `linear-gradient(90deg, var(--slider-fill-start) 0%, var(--slider-fill-end) ${pct}%, var(--slider-track) ${pct}%, var(--slider-track) 100%)`;
}

function setRangeValue(id: string, valId: string, value: number, fmt: (v: number) => string): void {
  const el = document.getElementById(id) as HTMLInputElement | null;
  const out = document.getElementById(valId);
  if (el) {
    el.value = String(value);
    paintSliderFill(el);
  }
  if (out) out.textContent = fmt(value);
}

function markTextChanged(): void {
  pendingTextRaster = true;
  state.textDirty = true;
  state.frameDirty = true;
}

function updateTelemetryUI(): void {
  const tag = state.backend === 'webgpu' ? 'VGPU' : 'GL2';
  const hdr = state.isHDR ? 'HDR16F' : 'LDR8';
  const comp = state.lastCompileMs === -1 ? 'cache' : `${state.lastCompileMs}ms`;
  const run = state.playing ? `${state.lastFps}fps` : 'PAUSA';
  telLineEl.innerHTML = `${tag}<span class="hide-xs"> · ${hdr} · ${run} · ${comp}</span>`;
  telDotEl.className = `status-dot ${!state.playing ? 'paused' : state.backend === 'webgpu' ? 'webgpu' : ''}`;
  badgeHdrEl.textContent = state.isHDR ? '[ HDR 16F ]' : '[ LDR 8-BIT ]';
  engineActiveEl.textContent = engine ? engine.label : 'OFFLINE';
}

function updateUndoRedoButtons(): void {
  const canU = history.canUndo;
  const canR = history.canRedo;
  (['btn-undo', 'btn-undo-mob'] as const).forEach(id => {
    const el = document.getElementById(id) as HTMLButtonElement | null;
    if (el) el.disabled = !canU;
  });
  (['btn-redo', 'btn-redo-mob'] as const).forEach(id => {
    const el = document.getElementById(id) as HTMLButtonElement | null;
    if (el) el.disabled = !canR;
  });
}

function commitChange(immediate = false): void {
  if (immediate) history.commitImmediate(state);
  else history.scheduleCommit(state);
  window.setTimeout(updateUndoRedoButtons, immediate ? 0 : 300);
}

function getTargetResolution(mode: 'preview' | ExportResMode, dispW: number, dispH: number): { w: number; h: number } {
  const spec = RATIOS[state.ratio];
  if (mode === '4k') return { w: spec.w4k, h: spec.h4k };
  if (mode === '2k') return { w: spec.w2k, h: spec.h2k };
  if (mode === '1080p') return { w: spec.w1080, h: spec.h1080 };

  if (state.previewQual === '2k') return { w: spec.w2k, h: spec.h2k };
  if (state.previewQual === 'fluido') {
    const maxEdge = 960;
    return spec.aspect >= 1
      ? { w: maxEdge, h: Math.round(maxEdge / spec.aspect) }
      : { w: Math.round(maxEdge * spec.aspect), h: maxEdge };
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const maxEdge = Math.min(1920, Math.max(1280, Math.round(Math.max(dispW, dispH) * dpr)));
  return spec.aspect >= 1
    ? { w: maxEdge, h: Math.round(maxEdge / spec.aspect) }
    : { w: Math.round(maxEdge * spec.aspect), h: maxEdge };
}

function updateSafeGuidesLayout(): void {
  safeGuidesEl.dataset.mode = state.guideMode;
  safeGuidesEl.classList.toggle('visible', state.guideMode !== 'off');
  const lbl = document.getElementById('guides-label');
  const btn = document.getElementById('btn-guides')!;
  btn.classList.toggle('active-state', state.guideMode !== 'off');
  if (lbl) {
    lbl.textContent =
      state.guideMode === 'safe' ? 'SEGURA' :
      state.guideMode === 'thirds' ? 'TERCIOS' :
      state.guideMode === 'center' ? 'CENTRO' : 'GUIAS';
  }

  if (state.ratio === '9:16') {
    safeBoxEl.style.top = '13%'; safeBoxEl.style.bottom = '20%';
    safeBoxEl.style.left = '6%'; safeBoxEl.style.right = '14%';
    safeTagEl.textContent = 'ZONA SEGURA REELS (9:16)';
  } else if (state.ratio === '4:5') {
    safeBoxEl.style.top = '8%'; safeBoxEl.style.bottom = '8%';
    safeBoxEl.style.left = '8%'; safeBoxEl.style.right = '8%';
    safeTagEl.textContent = 'ZONA SEGURA FEED (4:5)';
  } else if (state.ratio === '1:1') {
    safeBoxEl.style.top = '8%'; safeBoxEl.style.bottom = '8%';
    safeBoxEl.style.left = '8%'; safeBoxEl.style.right = '8%';
    safeTagEl.textContent = 'ZONA SEGURA 1:1';
  } else if (state.ratio === '21:9') {
    safeBoxEl.style.top = '10%'; safeBoxEl.style.bottom = '10%';
    safeBoxEl.style.left = '12%'; safeBoxEl.style.right = '12%';
    safeTagEl.textContent = 'ZONA SEGURA 21:9';
  } else {
    safeBoxEl.style.top = '8%'; safeBoxEl.style.bottom = '10%';
    safeBoxEl.style.left = '7%'; safeBoxEl.style.right = '7%';
    safeTagEl.textContent = 'ZONA SEGURA 16:9';
  }
}

function updateExportBadges(): void {
  const spec = RATIOS[state.ratio];
  const m = state.exportResMode;
  const w = m === '4k' ? spec.w4k : m === '2k' ? spec.w2k : spec.w1080;
  const h = m === '4k' ? spec.h4k : m === '2k' ? spec.h2k : spec.h1080;
  document.getElementById('export-res-display')!.textContent = `${w} × ${h} PX`;
  document.getElementById('export-ratio-desc')!.textContent = spec.desc;

  const bitrate = parseInt((document.getElementById('exp-bitrate') as HTMLSelectElement).value, 10);
  const duration = parseInt((document.getElementById('exp-duration') as HTMLSelectElement).value, 10);
  document.getElementById('exp-est-size')!.textContent = `~${estimateVideoSizeMB(bitrate, duration)} MB`;
}

function resizeStage(exportMode?: ExportResMode): void {
  const spec = RATIOS[state.ratio];
  const rect = stageMatEl.getBoundingClientRect();
  const padX = window.innerWidth < 960 ? 24 : 48;
  const padY = window.innerWidth < 600 ? 60 : window.innerWidth < 960 ? 24 : 48;
  const availW = Math.max(120, rect.width - padX);
  const availH = Math.max(110, rect.height - padY);

  let dispW = availW;
  let dispH = dispW / spec.aspect;
  if (dispH > availH) {
    dispH = availH;
    dispW = dispH * spec.aspect;
  }

  frameEl.style.width = `${Math.round(dispW)}px`;
  frameEl.style.height = `${Math.round(dispH)}px`;

  const { w, h } = getTargetResolution(exportMode ?? 'preview', dispW, dispH);
  if (canvasEl.width !== w || canvasEl.height !== h) {
    canvasEl.width = w;
    canvasEl.height = h;
    engine?.resize(w, h);
    markTextChanged();
  }
  state.frameDirty = true;
  updateSafeGuidesLayout();
  updateExportBadges();
}

function flushTextTexture(): void {
  if (!pendingTextRaster || !engine) return;
  const c = rasterizer.rasterize(state.text, canvasEl.width, canvasEl.height);
  engine.uploadTextCanvas(c);
  pendingTextRaster = false;
  state.textDirty = true;
}

function getShaderTime(): number {
  if (state.isExporting && state.exportLoop) {
    const elapsed = (performance.now() - state.exportStartTime) / 1000;
    const phase = (elapsed / state.exportDuration) * Math.PI * 2.0;
    return state.exportBaseTime + Math.sin(phase) * (state.exportDuration * 0.28 * state.speed);
  }
  return state.time;
}

function renderOnce(): void {
  if (!engine) return;
  flushTextTexture();
  engine.render(state, getShaderTime(), canvasEl.width, canvasEl.height);
  state.frameDirty = false;
}

// =========================================================================
// CANVAS-SAFE ENGINE INITIALIZATION & SWITCHING
// =========================================================================
let draggingText = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

function bindCanvasPointerEvents(targetCanvas: HTMLCanvasElement): void {
  targetCanvas.addEventListener('pointerdown', e => {
    if (!state.text.enabled) return;
    const r = targetCanvas.getBoundingClientRect();
    const ux = (e.clientX - r.left) / r.width;
    const uy = (e.clientY - r.top) / r.height;
    const [bx, by, bw, bh] = state.text.bounds;
    const hitPad = 0.08;
    if (Math.abs(ux - bx) <= bw + hitPad && Math.abs(uy - by) <= bh + hitPad) {
      draggingText = true;
      dragOffsetX = state.text.posX - ux;
      dragOffsetY = state.text.posY - uy;
      targetCanvas.classList.add('dragging');
      targetCanvas.setPointerCapture?.(e.pointerId);
    } else if (state.mouseEnabled) {
      state.mouse.tx = ux;
      state.mouse.ty = 1 - uy;
      state.frameDirty = true;
    }
  });

  targetCanvas.addEventListener('pointermove', e => {
    const r = targetCanvas.getBoundingClientRect();
    const ux = (e.clientX - r.left) / r.width;
    const uy = (e.clientY - r.top) / r.height;
    state.mouse.tx = ux;
    state.mouse.ty = 1 - uy;
    if (state.mouseEnabled) state.frameDirty = true;

    if (draggingText) {
      let nx = Math.min(0.92, Math.max(0.08, ux + dragOffsetX));
      let ny = Math.min(0.92, Math.max(0.08, uy + dragOffsetY));
      const sx = Math.abs(nx - 0.5) < 0.025;
      const sy = Math.abs(ny - 0.5) < 0.025;
      if (sx) nx = 0.5;
      if (sy) ny = 0.5;
      snapV.classList.toggle('active', sx);
      snapH.classList.toggle('active', sy);
      state.text.posX = nx;
      state.text.posY = ny;
      setRangeValue('txt-pos-x', 'val-pos-x', nx, v => `${Math.round(v * 100)}%`);
      setRangeValue('txt-pos-y', 'val-pos-y', ny, v => `${Math.round(v * 100)}%`);
      markTextChanged();
    }
  });

  const endDrag = () => {
    if (draggingText) {
      draggingText = false;
      targetCanvas.classList.remove('dragging');
      snapV.classList.remove('active');
      snapH.classList.remove('active');
      commitChange(true);
    }
  };
  targetCanvas.addEventListener('pointerup', endDrag);
  targetCanvas.addEventListener('pointercancel', endDrag);
}

function replaceCanvasElement(): HTMLCanvasElement {
  const fresh = document.createElement('canvas');
  fresh.id = 'gl-canvas';
  fresh.width = canvasEl.width || 1280;
  fresh.height = canvasEl.height || 720;
  canvasEl.replaceWith(fresh);
  canvasEl = fresh;
  bindCanvasPointerEvents(canvasEl);
  return fresh;
}

async function initEngine(pref: EnginePreference, notify = false): Promise<void> {
  if (engine) {
    engine.dispose();
    engine = null;
  }
  const fresh = replaceCanvasElement();
  const res = await createRenderEngine(fresh, pref, () => {
    state.playing = false;
    updateTelemetryUI();
    modals.openAlert({
      title: 'SYSTEM ALERT // GPU CONTEXT',
      msg: 'El contexto gráfico se detuvo temporalmente.',
      sub: 'Recarga la página si el lienzo no se recupera.'
    });
  });

  // Note: If WebGPU threw AFTER touching canvas context, recreate clean canvas for WebGL2
  engine = res.engine;
  state.backend = engine.kind;
  state.isHDR = engine.isHDR;
  state.lastCompileMs = engine.precompile(state.shaderId, state.text.shader);
  resizeStage();
  markTextChanged();
  renderOnce();
  updateTelemetryUI();

  if (notify) {
    modals.toast(`Motor activo: ${engine.label}`);
  } else if (pref === 'auto' && res.fallbackReason) {
    console.info('[Micromundos v3] WebGPU no disponible, usando WebGL2:', res.fallbackReason);
  }
}

// =========================================================================
// UI RENDERERS & COMPLETE SYNC
// =========================================================================
const shaderStripEl = document.getElementById('shader-strip')!;

function renderShaderStrip(): void {
  const filtered = state.shaderCategory === 'all'
    ? SHADERS
    : SHADERS.filter(s => s.category.includes(state.shaderCategory as Exclude<ShaderCategory, 'all'>));
  shaderStripEl.innerHTML = '';
  for (const sh of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${sh.id === state.shaderId ? ' active' : ''}${sh.isNew ? ' new-badge' : ''}`;
    btn.dataset.id = sh.id;
    btn.innerHTML = `<span class="chip-num">${sh.num}</span>${sh.name}`;
    btn.addEventListener('click', () => {
      selectShader(sh.id);
      commitChange(true);
    });
    shaderStripEl.appendChild(btn);
  }
}

function selectShader(id: string): void {
  state.shaderId = id;
  if (engine) {
    state.lastCompileMs = engine.precompile(id, state.text.shader);
    updateTelemetryUI();
  }
  const sh = SHADERS.find(s => s.id === id) ?? SHADERS[0];
  document.getElementById('badge-shader-id')!.textContent = `[ #${sh.num} ${sh.name.toUpperCase()} ]`;
  shaderStripEl.querySelectorAll<HTMLButtonElement>('.chip').forEach(el => {
    el.classList.toggle('active', el.dataset.id === id);
  });
  state.frameDirty = true;
}

function selectTextShader(id: number): void {
  state.text.shader = id;
  if (engine) {
    state.lastCompileMs = engine.precompile(state.shaderId, id);
    updateTelemetryUI();
  }
  document.querySelectorAll<HTMLButtonElement>('#text-shader-chips .chip').forEach(el => {
    el.classList.toggle('active', Number(el.dataset.id) === id);
  });
  state.frameDirty = true;
}

function applyPalette(bg: string, c1: string, c2: string, c3: string): void {
  state.colors = { bg, c1, c2, c3 };
  (['bg', 'c1', 'c2', 'c3'] as const).forEach(k => {
    (document.getElementById(`ctrl-${k}`) as HTMLInputElement).value = state.colors[k];
    document.getElementById(`hex-${k}`)!.textContent = state.colors[k].toUpperCase();
  });
  state.frameDirty = true;
}

function loadAndApplyFont(fontName: string): void {
  state.text.font = fontName;
  fontPreviewEl.style.fontFamily = `"${fontName}", sans-serif`;
  fontPreviewEl.textContent = (state.text.title.replace(/\n/g, ' ').trim() || 'CYAN STUDIO').slice(0, 22);
  fontStatusEl.textContent = 'cargando...';
  fontStatusEl.className = 'font-status';

  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load(`800 64px "${fontName}"`),
      document.fonts.load(`700 64px "${fontName}"`)
    ])
      .then(() => {
        const loaded = document.fonts.check(`800 32px "${fontName}"`) || document.fonts.check(`700 32px "${fontName}"`);
        fontStatusEl.textContent = loaded ? 'OK · webfont' : 'fallback sistema';
        fontStatusEl.className = `font-status ${loaded ? 'ok' : 'warn'}`;
        markTextChanged();
      })
      .catch(() => {
        fontStatusEl.textContent = 'offline / fallback';
        fontStatusEl.className = 'font-status warn';
        markTextChanged();
      });
  } else {
    fontStatusEl.textContent = 'sistema';
    markTextChanged();
  }
}

function syncUIFromState(): void {
  // Ratios
  document.querySelectorAll<HTMLButtonElement>('.ratio-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.ratio === state.ratio);
  });

  // Shaders
  selectShader(state.shaderId);
  selectTextShader(state.text.shader);

  // Ranges
  setRangeValue('ctrl-sharpen', 'val-sharpen', state.sharpen, v => v.toFixed(2));
  setRangeValue('ctrl-speed', 'val-speed', state.speed, v => `${v.toFixed(2)}x`);
  setRangeValue('ctrl-scale', 'val-scale', state.scale, v => v.toFixed(2));
  setRangeValue('ctrl-warp', 'val-warp', state.warp, v => v.toFixed(2));
  setRangeValue('ctrl-detail', 'val-detail', state.detail, v => v.toFixed(2));
  setRangeValue('ctrl-seed', 'val-seed', state.seed, v => v.toFixed(1));
  setRangeValue('ctrl-bloom', 'val-bloom', state.bloom, v => v.toFixed(2));
  setRangeValue('ctrl-brightness', 'val-brightness', state.brightness, v => v.toFixed(2));
  setRangeValue('ctrl-contrast', 'val-contrast', state.contrast, v => v.toFixed(2));
  setRangeValue('ctrl-saturation', 'val-saturation', state.saturation, v => v.toFixed(2));
  setRangeValue('ctrl-vignette', 'val-vignette', state.vignette, v => v.toFixed(2));
  setRangeValue('ctrl-aberration', 'val-aberration', state.aberration, v => v.toFixed(2));
  setRangeValue('ctrl-grain', 'val-grain', state.grain, v => v.toFixed(2));

  (document.getElementById('ctrl-linear') as HTMLInputElement).checked = state.linearBlend;
  (document.getElementById('ctrl-mouse') as HTMLInputElement).checked = state.mouseEnabled;
  (document.getElementById('ctrl-preview-qual') as HTMLSelectElement).value = state.previewQual;

  applyPalette(state.colors.bg, state.colors.c1, state.colors.c2, state.colors.c3);

  // Text
  (document.getElementById('txt-enabled') as HTMLInputElement).checked = state.text.enabled;
  const btnTxt = document.getElementById('btn-toggle-text')!;
  btnTxt.classList.toggle('active-state', state.text.enabled);
  btnTxt.setAttribute('aria-pressed', String(state.text.enabled));
  (document.getElementById('txt-upper') as HTMLInputElement).checked = state.text.uppercase;
  (document.getElementById('txt-kicker-on') as HTMLInputElement).checked = state.text.kickerEnabled;
  (document.getElementById('txt-title-on') as HTMLInputElement).checked = state.text.titleEnabled;
  (document.getElementById('txt-sub-on') as HTMLInputElement).checked = state.text.subEnabled;
  (document.getElementById('txt-kicker') as HTMLInputElement).value = state.text.kicker;
  (document.getElementById('txt-title') as HTMLTextAreaElement).value = state.text.title;
  (document.getElementById('txt-sub') as HTMLInputElement).value = state.text.sub;
  (document.getElementById('txt-font') as HTMLSelectElement).value = state.text.font;
  (document.getElementById('txt-color') as HTMLInputElement).value = state.text.color;
  document.getElementById('hex-txt')!.textContent = state.text.color.toUpperCase();
  (document.getElementById('txt-accent') as HTMLInputElement).value = state.text.accent;
  document.getElementById('hex-txt-accent')!.textContent = state.text.accent.toUpperCase();
  (document.getElementById('txt-sh-color') as HTMLInputElement).value = state.text.shadowColor;
  document.getElementById('hex-sh')!.textContent = state.text.shadowColor.toUpperCase();
  (document.getElementById('txt-shadow-mode') as HTMLSelectElement).value = String(state.text.shadowMode);
  (document.getElementById('txt-protect-mode') as HTMLSelectElement).value = String(state.text.protectMode);

  document.querySelectorAll<HTMLButtonElement>('.align-btn').forEach(b => {
    b.classList.toggle('primary', b.dataset.align === state.text.align);
  });

  setRangeValue('txt-intensity', 'val-txt-intensity', state.text.intensity, v => v.toFixed(2));
  setRangeValue('txt-anim-speed', 'val-txt-anim', state.text.animSpeed, v => `${v.toFixed(2)}x`);
  setRangeValue('txt-size', 'val-txt-size', state.text.size, v => v.toFixed(2));
  setRangeValue('txt-sec-scale', 'val-txt-sec', state.text.secondaryScale, v => v.toFixed(2));
  setRangeValue('txt-tracking', 'val-txt-tracking', state.text.tracking, v => v.toFixed(2));
  setRangeValue('txt-lh', 'val-txt-lh', state.text.lineHeight, v => v.toFixed(2));
  setRangeValue('txt-gap', 'val-txt-gap', state.text.gap, v => v.toFixed(2));
  setRangeValue('txt-max-w', 'val-txt-maxw', state.text.maxWidth, v => `${Math.round(v)}%`);
  setRangeValue('txt-rotation', 'val-txt-rot', state.text.rotation, v => `${Math.round(v)}°`);
  setRangeValue('txt-pos-x', 'val-pos-x', state.text.posX, v => `${Math.round(v * 100)}%`);
  setRangeValue('txt-pos-y', 'val-pos-y', state.text.posY, v => `${Math.round(v * 100)}%`);
  setRangeValue('txt-sh-blur', 'val-sh-blur', state.text.shadowBlur, v => v.toFixed(2));
  setRangeValue('txt-sh-op', 'val-sh-op', state.text.shadowOpacity, v => `${Math.round(v * 100)}%`);
  setRangeValue('txt-sh-angle', 'val-sh-angle', state.text.shadowAngle, v => `${Math.round(v)}°`);
  setRangeValue('txt-sh-dist', 'val-sh-dist', state.text.shadowDist, v => v.toFixed(3));
  setRangeValue('txt-protect-amt', 'val-txt-protect', state.text.protectAmount, v => `${Math.round(v * 100)}%`);
  setRangeValue('txt-glass-rad', 'val-glass-rad', state.text.glassRadius, v => v.toFixed(3));
  setRangeValue('txt-glass-op', 'val-glass-op', state.text.glassOpacity, v => `${Math.round(v * 100)}%`);

  loadAndApplyFont(state.text.font);
  resizeStage();
  markTextChanged();
  updateUndoRedoButtons();
}

// =========================================================================
// BUILD CATALOG GRIDS (SHADERS, TEXT SHADERS, PALETTES, COMBOS, PRESETS)
// =========================================================================
renderShaderStrip();

document.querySelectorAll<HTMLButtonElement>('#shader-cats .cat-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.shaderCategory = btn.dataset.cat as ShaderCategory;
    document.querySelectorAll('#shader-cats .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderShaderStrip();
  });
});

const textShaderChipsEl = document.getElementById('text-shader-chips')!;
for (const ts of TEXT_SHADERS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chip';
  btn.dataset.id = String(ts.id);
  btn.textContent = ts.name;
  btn.addEventListener('click', () => {
    selectTextShader(ts.id);
    commitChange(true);
  });
  textShaderChipsEl.appendChild(btn);
}

const paletteGridEl = document.getElementById('palette-grid')!;
for (const p of PALETTES) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'palette-btn';
  btn.innerHTML = `
    <span class="palette-name">${p.name}</span>
    <div class="palette-bar">
      <span style="background:${p.bg}"></span>
      <span style="background:${p.c1}"></span>
      <span style="background:${p.c2}"></span>
      <span style="background:${p.c3}"></span>
    </div>`;
  btn.addEventListener('click', () => {
    applyPalette(p.bg, p.c1, p.c2, p.c3);
    commitChange(true);
    modals.toast(`Paleta: ${p.name}`);
  });
  paletteGridEl.appendChild(btn);
}

const comboGridEl = document.getElementById('combo-grid')!;
for (const c of COMBO_PRESETS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'combo-btn';
  btn.innerHTML = `
    <span class="combo-name">${c.name}</span>
    <span class="combo-meta">${c.tag}</span>
    <div class="palette-bar">
      <span style="background:${c.colors.bg}"></span>
      <span style="background:${c.colors.c1}"></span>
      <span style="background:${c.colors.c2}"></span>
      <span style="background:${c.colors.c3}"></span>
    </div>`;
  btn.addEventListener('click', () => {
    applySnapshot(state, { ...c.data, colors: c.colors });
    syncUIFromState();
    commitChange(true);
    modals.toast(`Combo: ${c.name}`);
  });
  comboGridEl.appendChild(btn);
}

const savedPresetsEl = document.getElementById('saved-presets-list')!;
function renderPresets(): void {
  const list = loadPresets();
  savedPresetsEl.innerHTML = '';
  if (!list.length) {
    savedPresetsEl.innerHTML = '<div class="hint-inline">[ Sin estilos guardados ]</div>';
    return;
  }
  list.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'preset-item';
    const shName = SHADERS.find(s => s.id === p.data.shaderId)?.name ?? p.data.shaderId;
    row.innerHTML = `
      <button type="button" class="preset-load">${p.name}<span class="preset-sub">${shName} · ${p.data.ratio || '16:9'}</span></button>
      <button type="button" class="bp-btn mini danger" title="Eliminar">${icons.trash('bp-icon-sm')}</button>`;
    row.querySelector('.preset-load')!.addEventListener('click', () => {
      applySnapshot(state, p.data);
      syncUIFromState();
      commitChange(true);
      modals.toast(`Cargado: ${p.name}`);
    });
    row.querySelector('.danger')!.addEventListener('click', () => {
      const next = loadPresets();
      next.splice(idx, 1);
      savePresets(next);
      renderPresets();
    });
    savedPresetsEl.appendChild(row);
  });
}
renderPresets();

document.getElementById('btn-save-preset')!.addEventListener('click', () => {
  const list = loadPresets();
  const input = document.getElementById('preset-name-input') as HTMLInputElement;
  const sh = SHADERS.find(s => s.id === state.shaderId) ?? SHADERS[0];
  const existingNums = list.length + 1;
  const name = input.value.trim() || `${sh.name.toUpperCase()} #${existingNums}`;
  list.unshift(createPresetRecord(name, extractSnapshot(state)));
  if (savePresets(list)) {
    input.value = '';
    renderPresets();
    modals.toast(`Guardado: ${name}`);
  } else {
    modals.toast('Almacenamiento local restringido');
  }
});

document.getElementById('btn-export-json')!.addEventListener('click', () => {
  const list = loadPresets();
  if (!list.length) {
    modals.toast('No hay estilos para exportar');
    return;
  }
  downloadBlob(exportPresetsAsJson(list), 'micromundos-v3-presets.json');
  modals.toast(`Exportados ${list.length} estilos (.json)`);
});

const importInput = document.getElementById('input-import-json') as HTMLInputElement;
document.getElementById('btn-import-json')!.addEventListener('click', () => importInput.click());
importInput.addEventListener('change', async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  const text = await file.text();
  const imported = parseImportedPresets(text);
  importInput.value = '';
  if (!imported || !imported.length) {
    modals.toast('Archivo JSON inválido');
    return;
  }
  const merged = [...imported, ...loadPresets()].slice(0, 24);
  savePresets(merged);
  renderPresets();
  modals.toast(`Importados ${imported.length} estilos`);
});

// =========================================================================
// COLLAPSIBLE SPEC CARDS
// =========================================================================
const collapsedMap = loadCollapsedCards();
document.querySelectorAll<HTMLElement>('.spec-card[data-card]').forEach(card => {
  const key = card.dataset.card!;
  const head = card.querySelector('.spec-card-header') as HTMLElement;
  if (collapsedMap[key]) {
    card.classList.add('collapsed');
    head.setAttribute('aria-expanded', 'false');
  }
  const toggleCard = () => {
    card.classList.toggle('collapsed');
    const isCollapsed = card.classList.contains('collapsed');
    head.setAttribute('aria-expanded', String(!isCollapsed));
    collapsedMap[key] = isCollapsed;
    saveCollapsedCards(collapsedMap);
  };
  head.addEventListener('click', e => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;
    toggleCard();
  });
  head.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === head) {
      e.preventDefault();
      toggleCard();
    }
  });
});

// =========================================================================
// EVENT WIRING — SLIDERS, DOUBLE-CLICK RESET, COLOR, TEXT, ACTIONS
// =========================================================================
function bindRange(id: string, valId: string, fmt: (v: number) => string, cb: (v: number) => void): void {
  const el = document.getElementById(id) as HTMLInputElement;
  el.addEventListener('input', () => {
    const v = parseFloat(el.value);
    document.getElementById(valId)!.textContent = fmt(v);
    paintSliderFill(el);
    cb(v);
    state.frameDirty = true;
    commitChange(false);
  });
  const badge = document.getElementById(valId);
  badge?.addEventListener('dblclick', () => {
    const def = DEFAULT_SLIDER_VALUES[id];
    if (typeof def === 'number') {
      el.value = String(def);
      el.dispatchEvent(new Event('input'));
      modals.toast(`Reset: ${fmt(def)}`);
    }
  });
}

bindRange('ctrl-sharpen', 'val-sharpen', v => v.toFixed(2), v => { state.sharpen = v; });
bindRange('ctrl-speed', 'val-speed', v => `${v.toFixed(2)}x`, v => { state.speed = v; });
bindRange('ctrl-scale', 'val-scale', v => v.toFixed(2), v => { state.scale = v; });
bindRange('ctrl-warp', 'val-warp', v => v.toFixed(2), v => { state.warp = v; });
bindRange('ctrl-detail', 'val-detail', v => v.toFixed(2), v => { state.detail = v; });
bindRange('ctrl-seed', 'val-seed', v => v.toFixed(1), v => { state.seed = v; });
bindRange('ctrl-bloom', 'val-bloom', v => v.toFixed(2), v => { state.bloom = v; });
bindRange('ctrl-brightness', 'val-brightness', v => v.toFixed(2), v => { state.brightness = v; });
bindRange('ctrl-contrast', 'val-contrast', v => v.toFixed(2), v => { state.contrast = v; });
bindRange('ctrl-saturation', 'val-saturation', v => v.toFixed(2), v => { state.saturation = v; });
bindRange('ctrl-vignette', 'val-vignette', v => v.toFixed(2), v => { state.vignette = v; });
bindRange('ctrl-aberration', 'val-aberration', v => v.toFixed(2), v => { state.aberration = v; });
bindRange('ctrl-grain', 'val-grain', v => v.toFixed(2), v => { state.grain = v; });

bindRange('txt-intensity', 'val-txt-intensity', v => v.toFixed(2), v => { state.text.intensity = v; });
bindRange('txt-anim-speed', 'val-txt-anim', v => `${v.toFixed(2)}x`, v => { state.text.animSpeed = v; });
bindRange('txt-size', 'val-txt-size', v => v.toFixed(2), v => { state.text.size = v; markTextChanged(); });
bindRange('txt-sec-scale', 'val-txt-sec', v => v.toFixed(2), v => { state.text.secondaryScale = v; markTextChanged(); });
bindRange('txt-tracking', 'val-txt-tracking', v => v.toFixed(2), v => { state.text.tracking = v; markTextChanged(); });
bindRange('txt-lh', 'val-txt-lh', v => v.toFixed(2), v => { state.text.lineHeight = v; markTextChanged(); });
bindRange('txt-gap', 'val-txt-gap', v => v.toFixed(2), v => { state.text.gap = v; markTextChanged(); });
bindRange('txt-max-w', 'val-txt-maxw', v => `${Math.round(v)}%`, v => { state.text.maxWidth = v; markTextChanged(); });
bindRange('txt-rotation', 'val-txt-rot', v => `${Math.round(v)}°`, v => { state.text.rotation = v; markTextChanged(); });
bindRange('txt-pos-x', 'val-pos-x', v => `${Math.round(v * 100)}%`, v => { state.text.posX = v; markTextChanged(); });
bindRange('txt-pos-y', 'val-pos-y', v => `${Math.round(v * 100)}%`, v => { state.text.posY = v; markTextChanged(); });
bindRange('txt-sh-blur', 'val-sh-blur', v => v.toFixed(2), v => { state.text.shadowBlur = v; state.textDirty = true; });
bindRange('txt-sh-op', 'val-sh-op', v => `${Math.round(v * 100)}%`, v => { state.text.shadowOpacity = v; });
bindRange('txt-sh-angle', 'val-sh-angle', v => `${Math.round(v)}°`, v => { state.text.shadowAngle = v; });
bindRange('txt-sh-dist', 'val-sh-dist', v => v.toFixed(3), v => { state.text.shadowDist = v; });
bindRange('txt-protect-amt', 'val-txt-protect', v => `${Math.round(v * 100)}%`, v => { state.text.protectAmount = v; });
bindRange('txt-glass-rad', 'val-glass-rad', v => v.toFixed(3), v => { state.text.glassRadius = v; });
bindRange('txt-glass-op', 'val-glass-op', v => `${Math.round(v * 100)}%`, v => { state.text.glassOpacity = v; });

document.getElementById('btn-rand-seed')!.addEventListener('click', () => {
  state.seed = Math.round((Math.random() * 40 - 20) * 2) / 2;
  setRangeValue('ctrl-seed', 'val-seed', state.seed, v => v.toFixed(1));
  state.frameDirty = true;
  commitChange(true);
});

document.querySelectorAll<HTMLButtonElement>('.btn-reset-card').forEach(btn => {
  btn.addEventListener('click', () => {
    const scope = btn.dataset.reset;
    if (scope === 'shader') {
      state.sharpen = 0.35; state.speed = 1.0; state.scale = 1.0;
      state.warp = 1.0; state.detail = 0.62; state.seed = 0;
    } else if (scope === 'postfx') {
      state.bloom = 0.58; state.brightness = 1.05; state.contrast = 1.06;
      state.saturation = 1.08; state.vignette = 0.24; state.aberration = 0.12; state.grain = 0.04;
    } else if (scope === 'text') {
      state.text.size = 1.0; state.text.secondaryScale = 1.0; state.text.tracking = 0.04;
      state.text.lineHeight = 1.05; state.text.gap = 0.9; state.text.maxWidth = 88;
      state.text.rotation = 0; state.text.posX = 0.5; state.text.posY = 0.5;
    }
    syncUIFromState();
    commitChange(true);
    modals.toast(`Reseteado: ${scope}`);
  });
});

document.getElementById('ctrl-linear')!.addEventListener('change', e => {
  state.linearBlend = (e.target as HTMLInputElement).checked;
  state.frameDirty = true;
  commitChange(true);
});

document.getElementById('ctrl-mouse')!.addEventListener('change', e => {
  state.mouseEnabled = (e.target as HTMLInputElement).checked;
  state.frameDirty = true;
});

document.getElementById('ctrl-preview-qual')!.addEventListener('change', e => {
  state.previewQual = (e.target as HTMLSelectElement).value as PreviewQuality;
  resizeStage();
});

document.getElementById('ctrl-engine-pref')!.addEventListener('change', e => {
  state.enginePref = (e.target as HTMLSelectElement).value as EnginePreference;
  void initEngine(state.enginePref, true);
});

// Color pickers & harmony
(['bg', 'c1', 'c2', 'c3'] as const).forEach(k => {
  document.getElementById(`ctrl-${k}`)!.addEventListener('input', e => {
    const val = (e.target as HTMLInputElement).value;
    state.colors[k] = val;
    document.getElementById(`hex-${k}`)!.textContent = val.toUpperCase();
    state.frameDirty = true;
    commitChange(false);
  });
});

document.querySelectorAll<HTMLButtonElement>('.btn-harmony').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode as HarmonyMode;
    const pal = generateHarmonyPalette(mode);
    applyPalette(pal.bg, pal.c1, pal.c2, pal.c3);
    commitChange(true);
    modals.toast(`Armonía: ${mode}`);
  });
});

document.getElementById('btn-rotate-colors')!.addEventListener('click', () => {
  const pal = rotateColors(state.colors);
  applyPalette(pal.bg, pal.c1, pal.c2, pal.c3);
  commitChange(true);
});

document.getElementById('btn-invert-colors')!.addEventListener('click', () => {
  const pal = invertPaletteLuminance(state.colors);
  applyPalette(pal.bg, pal.c1, pal.c2, pal.c3);
  commitChange(true);
  modals.toast('Luminancia invertida');
});

// Text controls
function toggleTextVisible(): void {
  state.text.enabled = !state.text.enabled;
  (document.getElementById('txt-enabled') as HTMLInputElement).checked = state.text.enabled;
  const btnTxt = document.getElementById('btn-toggle-text')!;
  btnTxt.classList.toggle('active-state', state.text.enabled);
  btnTxt.setAttribute('aria-pressed', String(state.text.enabled));
  markTextChanged();
  commitChange(true);
}

document.getElementById('btn-toggle-text')!.addEventListener('click', toggleTextVisible);
document.getElementById('txt-enabled')!.addEventListener('change', e => {
  state.text.enabled = (e.target as HTMLInputElement).checked;
  const btnTxt = document.getElementById('btn-toggle-text')!;
  btnTxt.classList.toggle('active-state', state.text.enabled);
  btnTxt.setAttribute('aria-pressed', String(state.text.enabled));
  markTextChanged();
  commitChange(true);
});
document.getElementById('txt-upper')!.addEventListener('change', e => {
  state.text.uppercase = (e.target as HTMLInputElement).checked;
  markTextChanged();
  commitChange(true);
});
document.getElementById('txt-kicker-on')!.addEventListener('change', e => { state.text.kickerEnabled = (e.target as HTMLInputElement).checked; markTextChanged(); commitChange(true); });
document.getElementById('txt-title-on')!.addEventListener('change', e => { state.text.titleEnabled = (e.target as HTMLInputElement).checked; markTextChanged(); commitChange(true); });
document.getElementById('txt-sub-on')!.addEventListener('change', e => { state.text.subEnabled = (e.target as HTMLInputElement).checked; markTextChanged(); commitChange(true); });
document.getElementById('txt-kicker')!.addEventListener('input', e => { state.text.kicker = (e.target as HTMLInputElement).value; markTextChanged(); commitChange(false); });
document.getElementById('txt-title')!.addEventListener('input', e => {
  state.text.title = (e.target as HTMLTextAreaElement).value;
  fontPreviewEl.textContent = (state.text.title.replace(/\n/g, ' ').trim() || 'CYAN STUDIO').slice(0, 22);
  markTextChanged();
  commitChange(false);
});
document.getElementById('txt-sub')!.addEventListener('input', e => { state.text.sub = (e.target as HTMLInputElement).value; markTextChanged(); commitChange(false); });
document.getElementById('txt-font')!.addEventListener('change', e => { loadAndApplyFont((e.target as HTMLSelectElement).value); commitChange(true); });
document.getElementById('txt-color')!.addEventListener('input', e => {
  const v = (e.target as HTMLInputElement).value;
  state.text.color = v;
  document.getElementById('hex-txt')!.textContent = v.toUpperCase();
  state.frameDirty = true;
  commitChange(false);
});
document.getElementById('txt-accent')!.addEventListener('input', e => {
  const v = (e.target as HTMLInputElement).value;
  state.text.accent = v;
  document.getElementById('hex-txt-accent')!.textContent = v.toUpperCase();
  state.frameDirty = true;
  commitChange(false);
});
document.getElementById('txt-sh-color')!.addEventListener('input', e => {
  const v = (e.target as HTMLInputElement).value;
  state.text.shadowColor = v;
  document.getElementById('hex-sh')!.textContent = v.toUpperCase();
  state.frameDirty = true;
  commitChange(false);
});
document.getElementById('txt-shadow-mode')!.addEventListener('change', e => {
  state.text.shadowMode = parseInt((e.target as HTMLSelectElement).value, 10);
  state.frameDirty = true;
  commitChange(true);
});
document.getElementById('txt-protect-mode')!.addEventListener('change', e => {
  state.text.protectMode = parseInt((e.target as HTMLSelectElement).value, 10);
  state.frameDirty = true;
  commitChange(true);
});

document.querySelectorAll<HTMLButtonElement>('.align-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.text.align = btn.dataset.align as typeof state.text.align;
    document.querySelectorAll('.align-btn').forEach(b => b.classList.toggle('primary', b === btn));
    markTextChanged();
    commitChange(true);
  });
});

function centerText(): void {
  state.text.posX = 0.5;
  state.text.posY = 0.5;
  setRangeValue('txt-pos-x', 'val-pos-x', 0.5, v => `${Math.round(v * 100)}%`);
  setRangeValue('txt-pos-y', 'val-pos-y', 0.5, v => `${Math.round(v * 100)}%`);
  markTextChanged();
  commitChange(true);
  modals.toast('Texto centrado');
}
document.getElementById('btn-center-text')!.addEventListener('click', centerText);

// Hold-to-compare background only
const compareBtn = document.getElementById('btn-compare')!;
let compareSavedEnabled = true;
compareBtn.addEventListener('pointerdown', () => {
  compareSavedEnabled = state.text.enabled;
  state.text.enabled = false;
  state.frameDirty = true;
  compareBtn.classList.add('active-state');
});
const endCompare = () => {
  if (!compareBtn.classList.contains('active-state')) return;
  state.text.enabled = compareSavedEnabled;
  state.frameDirty = true;
  compareBtn.classList.remove('active-state');
};
compareBtn.addEventListener('pointerup', endCompare);
compareBtn.addEventListener('pointerleave', endCompare);
compareBtn.addEventListener('pointercancel', endCompare);

// Tabs
function openTab(tabName: string): void {
  document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach(b => {
    const active = b.dataset.tab === tabName;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll<HTMLElement>('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${tabName}`));
}
document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach(b => b.addEventListener('click', () => openTab(b.dataset.tab!)));
document.getElementById('btn-header-export')!.addEventListener('click', () => openTab('exportar'));

// Ratio buttons (header + export tab stay synced)
document.querySelectorAll<HTMLButtonElement>('.ratio-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.ratio = btn.dataset.ratio as RatioKey;
    document.querySelectorAll<HTMLButtonElement>('.ratio-btn').forEach(b => {
      const active = b.dataset.ratio === state.ratio;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    resizeStage();
    commitChange(true);
  });
});

// Light / Dark Mint Theme Toggle (persisted)
const THEME_KEY = 'micromundos_studio_v3_theme';
const themeBtn = document.getElementById('btn-theme')!;
let currentTheme: 'light' | 'dark' = 'light';

function applyTheme(theme: 'light' | 'dark', save = true): void {
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  themeBtn.innerHTML = theme === 'dark' ? icons.sun() : icons.moon();
  themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
  themeBtn.title = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#061411' : '#E6F5EF');
  document.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach(paintSliderFill);
  if (save) {
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  }
}

try {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') currentTheme = saved;
} catch { /* ignore */ }
applyTheme(currentTheme, false);

themeBtn.addEventListener('click', () => {
  applyTheme(currentTheme === 'light' ? 'dark' : 'light', true);
  modals.toast(currentTheme === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
});

// Header actions
function togglePlay(): void {
  state.playing = !state.playing;
  const btn = document.getElementById('btn-play')!;
  btn.innerHTML = state.playing
    ? `${icons.pause('bp-icon-sm')} <span class="hide-xs">PAUSA</span>`
    : `${icons.play('bp-icon-sm')} <span class="hide-xs">PLAY</span>`;
  updateTelemetryUI();
}
document.getElementById('btn-play')!.addEventListener('click', togglePlay);

function cycleGuides(): void {
  const order: GuideMode[] = ['off', 'safe', 'thirds', 'center'];
  state.guideMode = order[(order.indexOf(state.guideMode) + 1) % order.length];
  updateSafeGuidesLayout();
}
document.getElementById('btn-guides')!.addEventListener('click', cycleGuides);

function toggleFullscreenPreview(): void {
  document.body.classList.toggle('fullscreen-preview');
  window.setTimeout(() => resizeStage(), 60);
}
document.getElementById('btn-full')!.addEventListener('click', toggleFullscreenPreview);
document.getElementById('btn-exit-full')!.addEventListener('click', toggleFullscreenPreview);
document.getElementById('btn-shortcuts')!.addEventListener('click', () => modals.toggleShortcuts());

function doUndo(): void {
  if (history.undo(state)) {
    syncUIFromState();
    modals.toast('Deshecho');
  }
}
function doRedo(): void {
  if (history.redo(state)) {
    syncUIFromState();
    modals.toast('Rehecho');
  }
}
function doSurprise(): void {
  const sh = SHADERS[Math.floor(Math.random() * SHADERS.length)];
  const ts = TEXT_SHADERS[Math.floor(Math.random() * TEXT_SHADERS.length)];
  const modes: HarmonyMode[] = ['analogous', 'complementary', 'triadic', 'monochromatic'];
  const pal = generateHarmonyPalette(modes[Math.floor(Math.random() * modes.length)]);
  state.shaderId = sh.id;
  state.colors = pal;
  state.seed = Math.round((Math.random() * 20 - 10) * 2) / 2;
  state.text.shader = ts.id;
  state.text.accent = pal.c3;
  syncUIFromState();
  commitChange(true);
  modals.toast(`Surprise: ${sh.name} + ${ts.name}`);
}

document.getElementById('btn-undo')!.addEventListener('click', doUndo);
document.getElementById('btn-redo')!.addEventListener('click', doRedo);
document.getElementById('btn-surprise')!.addEventListener('click', doSurprise);
document.getElementById('btn-undo-mob')?.addEventListener('click', doUndo);
document.getElementById('btn-redo-mob')?.addEventListener('click', doRedo);
document.getElementById('btn-surprise-mob')?.addEventListener('click', doSurprise);

const stageColEl = document.getElementById('stage-column')!;
document.getElementById('btn-stage-size')?.addEventListener('click', e => {
  const btn = e.currentTarget as HTMLButtonElement;
  const tall = stageColEl.classList.toggle('mobile-tall');
  btn.classList.toggle('active-state', tall);
  btn.setAttribute('aria-pressed', String(tall));
  window.setTimeout(() => resizeStage(), 190);
});

// Keyboard shortcuts
window.addEventListener('keydown', e => {
  const tag = document.activeElement?.tagName;
  if (e.key === '?' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
    modals.toggleShortcuts();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
    e.preventDefault();
    if (e.shiftKey) {
      if (history.redo(state)) { syncUIFromState(); modals.toast('Rehecho'); }
    } else {
      if (history.undo(state)) { syncUIFromState(); modals.toast('Deshecho'); }
    }
    return;
  }
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (k === 'g') cycleGuides();
  else if (k === 'h') toggleFullscreenPreview();
  else if (k === 't') toggleTextVisible();
  else if (k === 'r') centerText();
  else if (k === 's') { e.preventDefault(); capturePng('full'); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const idx = SHADERS.findIndex(s => s.id === state.shaderId);
    const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + SHADERS.length) % SHADERS.length;
    selectShader(SHADERS[nextIdx].id);
    commitChange(true);
  }
});

// =========================================================================
// EXPORT — PNG FULL / ALPHA / BG / CLIPBOARD / CLEAN MEDIARECORDER
// =========================================================================
const codecs = getSupportedCodecs();
const codecSelect = document.getElementById('exp-codec') as HTMLSelectElement;
for (const c of codecs) {
  const opt = document.createElement('option');
  opt.value = c.value;
  opt.textContent = c.supported ? c.label : `${c.label} (No soportado)`;
  opt.disabled = !c.supported;
  codecSelect.appendChild(opt);
}

document.getElementById('exp-res-mode')!.addEventListener('change', e => {
  state.exportResMode = (e.target as HTMLSelectElement).value as ExportResMode;
  updateExportBadges();
});
document.getElementById('exp-bitrate')!.addEventListener('change', updateExportBadges);
document.getElementById('exp-duration')!.addEventListener('change', updateExportBadges);
document.getElementById('exp-include-text')!.addEventListener('change', e => {
  state.exportIncludeText = (e.target as HTMLInputElement).checked;
});

function capturePng(mode: 'full' | 'alpha' | 'bg'): void {
  if (!engine) return;
  const prevTextEnabled = state.text.enabled;
  const prevTrans = state.textOnlyTransparent;
  const resMode = state.exportResMode;

  state.textOnlyTransparent = mode === 'alpha';
  if (mode === 'bg') state.text.enabled = false;
  if (mode === 'alpha') state.text.enabled = true;

  resizeStage(resMode);
  markTextChanged();
  renderOnce();

  canvasEl.toBlob(blob => {
    state.text.enabled = prevTextEnabled;
    state.textOnlyTransparent = prevTrans;
    resizeStage();
    markTextChanged();
    renderOnce();
    if (blob) {
      const suffix = mode === 'alpha' ? 'text-alpha' : mode === 'bg' ? 'bg-only' : state.shaderId;
      downloadBlob(blob, `micromundos-v3-${resMode}-${state.ratio.replace(':', 'x')}-${suffix}.png`);
      modals.toast(`PNG ${resMode.toUpperCase()} guardado (${mode === 'alpha' ? 'α transparente' : mode === 'bg' ? 'solo fondo' : 'completo'})`);
    }
  }, 'image/png');
}

async function copyPng(): Promise<void> {
  if (!engine) return;
  renderOnce();
  const ok = await copyCanvasPngToClipboard(canvasEl);
  modals.toast(ok ? 'PNG copiado al portapapeles' : 'Portapapeles no disponible en este contexto');
}

document.getElementById('btn-png-full')!.addEventListener('click', () => capturePng('full'));
document.getElementById('btn-quick-png')!.addEventListener('click', () => capturePng('full'));
document.getElementById('btn-png-alpha')!.addEventListener('click', () => capturePng('alpha'));
document.getElementById('btn-png-bg')!.addEventListener('click', () => capturePng('bg'));
document.getElementById('btn-copy-png')!.addEventListener('click', () => void copyPng());
document.getElementById('btn-copy-png-tab')!.addEventListener('click', () => void copyPng());

let mediaRecorder: MediaRecorder | null = null;
let recStream: MediaStream | null = null;
let chunks: BlobPart[] = [];
let recInterval: number | null = null;
let recCancelled = false;

function stopStreamTracks(): void {
  if (recStream) {
    recStream.getTracks().forEach(t => t.stop());
    recStream = null;
  }
}

document.getElementById('btn-record-video')!.addEventListener('click', () => {
  if (typeof MediaRecorder === 'undefined' || !canvasEl.captureStream) {
    modals.openAlert({
      title: 'SYSTEM ALERT // CODEC',
      msg: 'Este navegador no soporta MediaRecorder para grabar video.',
      sub: 'Usa PNG o abre en Chrome / Edge / Brave.'
    });
    return;
  }

  const duration = parseInt((document.getElementById('exp-duration') as HTMLSelectElement).value, 10);
  const fps = parseInt((document.getElementById('exp-fps') as HTMLSelectElement).value, 10);
  const bitrate = parseInt((document.getElementById('exp-bitrate') as HTMLSelectElement).value, 10);
  const selectedCodec = codecs.find(c => c.value === codecSelect.value) ?? codecs[0];
  const resMode = state.exportResMode;
  const { w, h } = getTargetResolution(resMode, 1920, 1080);

  state.isExporting = true;
  state.exportLoop = (document.getElementById('exp-loop') as HTMLInputElement).checked;
  state.exportIncludeText = (document.getElementById('exp-include-text') as HTMLInputElement).checked;
  state.exportDuration = duration;
  state.exportBaseTime = state.time;
  state.exportStartTime = performance.now();
  recCancelled = false;
  chunks = [];

  resizeStage(resMode);
  markTextChanged();
  renderOnce();

  recStream = canvasEl.captureStream(fps);
  const opts: MediaRecorderOptions = { videoBitsPerSecond: bitrate };
  if (selectedCodec.mime) opts.mimeType = selectedCodec.mime;

  try {
    mediaRecorder = new MediaRecorder(recStream, opts);
  } catch {
    mediaRecorder = new MediaRecorder(recStream);
  }

  mediaRecorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  mediaRecorder.onstop = () => {
    if (recInterval !== null) {
      window.clearInterval(recInterval);
      recInterval = null;
    }
    stopStreamTracks();
    modals.closeAlert();
    state.isExporting = false;
    resizeStage();
    markTextChanged();
    renderOnce();
    if (!recCancelled && chunks.length > 0) {
      const blob = new Blob(chunks, { type: selectedCodec.mime || 'video/webm' });
      downloadBlob(blob, `micromundos-v3-${resMode}-${state.ratio.replace(':', 'x')}-${state.shaderId}.${selectedCodec.ext}`);
      modals.toast(`Video ${resMode.toUpperCase()} guardado (.${selectedCodec.ext.toUpperCase()})`);
    } else {
      modals.toast('Grabación cancelada');
    }
  };

  modals.updateProgress(0, `00:00.0 / ${fmtSec(duration)}`);
  modals.openAlert({
    title: `SYSTEM ALERT // REC ${w}×${h}`,
    msg: `Codificando video ${resMode.toUpperCase()} (${fps} FPS · ${selectedCodec.ext.toUpperCase()})...`,
    sub: 'Mantén esta pestaña activa hasta finalizar.',
    showProgress: true,
    showActions: true,
    lockClose: true
  });

  mediaRecorder.start(250);
  recInterval = window.setInterval(() => {
    const elapsed = (performance.now() - state.exportStartTime) / 1000;
    const pct = Math.min(100, (elapsed / duration) * 100);
    modals.updateProgress(pct, `${fmtSec(Math.min(elapsed, duration))} / ${fmtSec(duration)}`);
    if (elapsed >= duration && mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    }
  }, 100);
});

document.getElementById('btn-stop-rec')!.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
});

document.getElementById('btn-cancel-rec')!.addEventListener('click', () => {
  recCancelled = true;
  if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
});

// =========================================================================
// MAIN LOOP — SMART PAUSE-IDLE RENDERING
// =========================================================================
let lastTs = performance.now();
let fpsFrames = 0;
let fpsLastCheck = lastTs;

function loop(now: number): void {
  const dt = Math.min((now - lastTs) / 1000, 0.05);
  lastTs = now;

  const isActive = state.playing || state.isExporting;
  if (isActive) {
    fpsFrames++;
    if (now - fpsLastCheck >= 500) {
      state.lastFps = Math.round((fpsFrames * 1000) / (now - fpsLastCheck));
      updateTelemetryUI();
      fpsFrames = 0;
      fpsLastCheck = now;
    }
    state.time += dt * state.speed;
    state.frameDirty = true;
  }

  const dx = state.mouse.tx - state.mouse.x;
  const dy = state.mouse.ty - state.mouse.y;
  if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
    state.mouse.x += dx * 0.08;
    state.mouse.y += dy * 0.08;
    if (state.mouseEnabled) state.frameDirty = true;
  }

  if (engine && (state.frameDirty || pendingTextRaster || state.textDirty)) {
    renderOnce();
  }

  requestAnimationFrame(loop);
}

// =========================================================================
// BOOTSTRAP
// =========================================================================
window.addEventListener('resize', () => {
  if (!state.isExporting) resizeStage();
});

async function bootstrap(): Promise<void> {
  syncUIFromState();
  history.seed(state);
  updateUndoRedoButtons();
  await initEngine(state.enginePref, false);
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => markTextChanged());
  }
  requestAnimationFrame(loop);
}

void bootstrap();
