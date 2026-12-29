export type RatioKey = '16:9' | '9:16' | '4:5' | '1:1' | '21:9';
export type PreviewQuality = 'fluido' | 'hidpi' | '2k';
export type ExportResMode = '1080p' | '2k' | '4k';
export type EnginePreference = 'auto' | 'webgl2';
export type BackendKind = 'webgpu' | 'webgl2';
export type GuideMode = 'off' | 'safe' | 'thirds' | 'center';
export type TextAlignMode = 'left' | 'center' | 'right';
export type ShaderCategory = 'all' | 'smooth' | 'retro' | 'glass' | 'new';
export type HarmonyMode = 'analogous' | 'complementary' | 'triadic' | 'monochromatic';

export interface ShaderMeta {
  id: string;
  name: string;
  num: string;
  category: Exclude<ShaderCategory, 'all'>[];
  highFreq: boolean;
  isNew?: boolean;
}

export interface TextShaderMeta {
  id: number;
  name: string;
}

export interface PalettePreset {
  name: string;
  bg: string;
  c1: string;
  c2: string;
  c3: string;
}

export interface RatioSpec {
  w4k: number;
  h4k: number;
  w2k: number;
  h2k: number;
  w1080: number;
  h1080: number;
  aspect: number;
  desc: string;
}

export interface ColorSet {
  bg: string;
  c1: string;
  c2: string;
  c3: string;
}

export interface TextState {
  enabled: boolean;
  shader: number;
  intensity: number;
  animSpeed: number;
  kickerEnabled: boolean;
  kicker: string;
  titleEnabled: boolean;
  title: string;
  subEnabled: boolean;
  sub: string;
  uppercase: boolean;
  font: string;
  color: string;
  accent: string;
  align: TextAlignMode;
  size: number;
  secondaryScale: number;
  tracking: number;
  lineHeight: number;
  gap: number;
  maxWidth: number;
  rotation: number;
  posX: number;
  posY: number;
  shadowMode: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOpacity: number;
  shadowAngle: number;
  shadowDist: number;
  protectMode: number;
  protectAmount: number;
  glassRadius: number;
  glassOpacity: number;
  bounds: [number, number, number, number];
}

export interface AppState {
  ratio: RatioKey;
  previewQual: PreviewQuality;
  exportResMode: ExportResMode;
  enginePref: EnginePreference;
  shaderId: string;
  shaderCategory: ShaderCategory;
  playing: boolean;
  time: number;
  seed: number;
  sharpen: number;
  speed: number;
  scale: number;
  warp: number;
  detail: number;
  bloom: number;
  brightness: number;
  contrast: number;
  saturation: number;
  vignette: number;
  aberration: number;
  grain: number;
  linearBlend: boolean;
  mouseEnabled: boolean;
  mouse: { x: number; y: number; tx: number; ty: number };
  colors: ColorSet;
  text: TextState;
  guideMode: GuideMode;
  isExporting: boolean;
  exportLoop: boolean;
  exportStartTime: number;
  exportDuration: number;
  exportBaseTime: number;
  exportIncludeText: boolean;
  textOnlyTransparent: boolean;
  backend: BackendKind;
  isHDR: boolean;
  lastCompileMs: number;
  lastFps: number;
  textDirty: boolean;
  frameDirty: boolean;
}

export interface SnapshotData {
  ratio: RatioKey;
  shaderId: string;
  seed: number;
  sharpen: number;
  speed: number;
  scale: number;
  warp: number;
  detail: number;
  bloom: number;
  brightness: number;
  contrast: number;
  saturation: number;
  vignette: number;
  aberration: number;
  grain: number;
  linearBlend: boolean;
  mouseEnabled: boolean;
  colors: ColorSet;
  text: TextState;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: number;
  data: SnapshotData;
}

export interface ComboPreset {
  name: string;
  tag: string;
  colors: ColorSet;
  data: Partial<Omit<SnapshotData, 'text'>> & { text?: Partial<TextState> };
}

export interface FontMeta {
  name: string;
  label: string;
  group: string;
}

export interface EngineTelemetry {
  backend: BackendKind;
  isHDR: boolean;
  lastCompileMs: number;
  label: string;
}

export interface RenderEngine {
  readonly kind: BackendKind;
  readonly isHDR: boolean;
  readonly label: string;
  resize(width: number, height: number): void;
  precompile(shaderId: string, textShaderId: number): number;
  uploadTextCanvas(canvas: HTMLCanvasElement): void;
  render(state: AppState, time: number, width: number, height: number): void;
  dispose(): void;
}
