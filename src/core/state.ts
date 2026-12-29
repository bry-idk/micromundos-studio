import type { AppState, SnapshotData, TextState } from './types';

const isMobileInit = typeof window !== 'undefined' && window.innerWidth < 768;

export function createInitialState(): AppState {
  return {
    ratio: '16:9',
    previewQual: isMobileInit ? 'fluido' : 'hidpi',
    exportResMode: '2k',
    enginePref: 'auto',
    shaderId: 'caustics',
    shaderCategory: 'all',
    playing: true,
    time: 0,
    seed: 0,
    sharpen: 0.35,
    speed: 1.0,
    scale: 1.0,
    warp: 1.0,
    detail: 0.62,
    bloom: 0.58,
    brightness: 1.05,
    contrast: 1.06,
    saturation: 1.08,
    vignette: 0.24,
    aberration: 0.12,
    grain: 0.04,
    linearBlend: true,
    mouseEnabled: true,
    mouse: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 },
    colors: { bg: '#04120F', c1: '#0B5D4B', c2: '#00C49A', c3: '#7CFFE0' },
    text: {
      enabled: true,
      shader: 1,
      intensity: 0.85,
      animSpeed: 1.0,
      kickerEnabled: true,
      kicker: 'STYLEGUIDE // V3',
      titleEnabled: true,
      title: 'MINT\nSTUDIO',
      subEnabled: true,
      sub: 'MOTOR DUAL WEBGPU + GL2',
      uppercase: false,
      font: 'Syne',
      color: '#F2FCF8',
      accent: '#2AF5C5',
      align: 'center',
      size: 1.0,
      secondaryScale: 1.0,
      tracking: 0.04,
      lineHeight: 1.05,
      gap: 0.9,
      maxWidth: 88,
      rotation: 0,
      posX: 0.5,
      posY: 0.5,
      shadowMode: 1,
      shadowColor: '#04120F',
      shadowBlur: 0.45,
      shadowOpacity: 0.75,
      shadowAngle: 90,
      shadowDist: 0.009,
      protectMode: 1,
      protectAmount: 0.55,
      glassRadius: 0.028,
      glassOpacity: 0.52,
      bounds: [0.5, 0.5, 0.25, 0.12]
    },
    guideMode: 'off',
    isExporting: false,
    exportLoop: true,
    exportStartTime: 0,
    exportDuration: 8,
    exportBaseTime: 0,
    exportIncludeText: true,
    textOnlyTransparent: false,
    backend: 'webgl2',
    isHDR: false,
    lastCompileMs: 0,
    lastFps: 60,
    textDirty: true,
    frameDirty: true
  };
}

export function extractSnapshot(state: AppState): SnapshotData {
  return {
    ratio: state.ratio,
    shaderId: state.shaderId,
    seed: state.seed,
    sharpen: state.sharpen,
    speed: state.speed,
    scale: state.scale,
    warp: state.warp,
    detail: state.detail,
    bloom: state.bloom,
    brightness: state.brightness,
    contrast: state.contrast,
    saturation: state.saturation,
    vignette: state.vignette,
    aberration: state.aberration,
    grain: state.grain,
    linearBlend: state.linearBlend,
    mouseEnabled: state.mouseEnabled,
    colors: { ...state.colors },
    text: {
      ...state.text,
      bounds: [...state.text.bounds] as [number, number, number, number]
    }
  };
}

export function applySnapshot(
  state: AppState,
  snap: Partial<Omit<SnapshotData, 'text'>> & { text?: Partial<TextState> }
): void {
  if (snap.ratio) state.ratio = snap.ratio;
  if (snap.shaderId) state.shaderId = snap.shaderId;
  if (typeof snap.seed === 'number') state.seed = snap.seed;
  if (typeof snap.sharpen === 'number') state.sharpen = snap.sharpen;
  if (typeof snap.speed === 'number') state.speed = snap.speed;
  if (typeof snap.scale === 'number') state.scale = snap.scale;
  if (typeof snap.warp === 'number') state.warp = snap.warp;
  if (typeof snap.detail === 'number') state.detail = snap.detail;
  if (typeof snap.bloom === 'number') state.bloom = snap.bloom;
  if (typeof snap.brightness === 'number') state.brightness = snap.brightness;
  if (typeof snap.contrast === 'number') state.contrast = snap.contrast;
  if (typeof snap.saturation === 'number') state.saturation = snap.saturation;
  if (typeof snap.vignette === 'number') state.vignette = snap.vignette;
  if (typeof snap.aberration === 'number') state.aberration = snap.aberration;
  if (typeof snap.grain === 'number') state.grain = snap.grain;
  if (typeof snap.linearBlend === 'boolean') state.linearBlend = snap.linearBlend;
  if (typeof snap.mouseEnabled === 'boolean') state.mouseEnabled = snap.mouseEnabled;
  if (snap.colors) state.colors = { ...state.colors, ...snap.colors };
  if (snap.text) {
    state.text = {
      ...state.text,
      ...snap.text,
      bounds: snap.text.bounds
        ? ([...snap.text.bounds] as [number, number, number, number])
        : state.text.bounds
    };
  }
  state.textDirty = true;
  state.frameDirty = true;
}

export class HistoryManager {
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private readonly maxSize = 30;
  private lastSerialized = '';
  private timer: number | null = null;

  seed(state: AppState): void {
    this.lastSerialized = JSON.stringify(extractSnapshot(state));
    this.undoStack = [];
    this.redoStack = [];
  }

  commitImmediate(state: AppState): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    const serialized = JSON.stringify(extractSnapshot(state));
    if (serialized === this.lastSerialized) return;
    if (this.lastSerialized) {
      this.undoStack.push(this.lastSerialized);
      if (this.undoStack.length > this.maxSize) this.undoStack.shift();
    }
    this.lastSerialized = serialized;
    this.redoStack = [];
  }

  scheduleCommit(state: AppState, delayMs = 280): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.timer = null;
      this.commitImmediate(state);
    }, delayMs);
  }

  undo(state: AppState): boolean {
    if (!this.undoStack.length) return false;
    const current = JSON.stringify(extractSnapshot(state));
    const prev = this.undoStack.pop()!;
    this.redoStack.push(current);
    this.lastSerialized = prev;
    applySnapshot(state, JSON.parse(prev) as SnapshotData);
    return true;
  }

  redo(state: AppState): boolean {
    if (!this.redoStack.length) return false;
    const current = JSON.stringify(extractSnapshot(state));
    const next = this.redoStack.pop()!;
    this.undoStack.push(current);
    this.lastSerialized = next;
    applySnapshot(state, JSON.parse(next) as SnapshotData);
    return true;
  }

  get canUndo(): boolean { return this.undoStack.length > 0; }
  get canRedo(): boolean { return this.redoStack.length > 0; }
}
