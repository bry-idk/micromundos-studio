import type {
  ComboPreset,
  FontMeta,
  PalettePreset,
  RatioKey,
  RatioSpec,
  ShaderMeta,
  TextShaderMeta
} from './types';

export const SHADERS: ShaderMeta[] = [
  { id: 'caustics',     name: 'Caustics',     num: '01', category: ['glass', 'smooth'], highFreq: false },
  { id: 'clean',        name: 'Clean',        num: '02', category: ['smooth'],          highFreq: false },
  { id: 'grain',        name: 'Grain',        num: '03', category: ['smooth', 'retro'], highFreq: false },
  { id: 'dither',       name: 'Dither',       num: '04', category: ['retro'],           highFreq: true  },
  { id: 'halftone',     name: 'Halftone',     num: '05', category: ['retro'],           highFreq: true  },
  { id: 'smoke',        name: 'Smoke',        num: '06', category: ['smooth'],          highFreq: false },
  { id: 'ribbed',       name: 'Ribbed Glass', num: '07', category: ['glass'],           highFreq: false },
  { id: 'silk',         name: 'Silk',         num: '08', category: ['smooth'],          highFreq: false },
  { id: 'pixel',        name: 'Pixel',        num: '09', category: ['retro'],           highFreq: true  },
  { id: 'liquidmetal',  name: 'Liquid Metal', num: '10', category: ['glass'],           highFreq: true  },
  { id: 'thread',       name: 'Thread',       num: '11', category: ['retro', 'smooth'], highFreq: false },
  { id: 'contour',      name: 'Contour',      num: '12', category: ['retro'],           highFreq: true  },
  { id: 'prism',        name: 'Prism',        num: '13', category: ['glass'],           highFreq: false },
  { id: 'auroraglass',  name: 'Aurora Glass', num: '14', category: ['glass', 'smooth'], highFreq: false },
  { id: 'meshgradient', name: 'Mesh Glow',    num: '15', category: ['smooth', 'new'],   highFreq: false, isNew: true },
  { id: 'nebula',       name: 'Nebula',       num: '16', category: ['smooth', 'new'],   highFreq: false, isNew: true },
  { id: 'kineticgrid',  name: 'Cyber Grid',   num: '17', category: ['retro', 'new'],    highFreq: true,  isNew: true },
  { id: 'chromefluid',  name: 'Chrome Fluid', num: '18', category: ['glass', 'new'],    highFreq: false, isNew: true }
];

export const TEXT_SHADERS: TextShaderMeta[] = [
  { id: 0, name: 'Editorial Pro' },
  { id: 1, name: 'Cromo 3D' },
  { id: 2, name: 'Cristal 3D' },
  { id: 3, name: 'Holo Prisma' },
  { id: 4, name: 'Extrusión 3D' },
  { id: 5, name: 'Metal Fundido' },
  { id: 6, name: 'Neón Gas' },
  { id: 7, name: 'Dispersión RGB' },
  { id: 8, name: 'Risografía' },
  { id: 9, name: 'Glitch CRT' }
];

export const PALETTES: PalettePreset[] = [
  { name: 'Mint Lab',      bg: '#04120F', c1: '#0B5D4B', c2: '#00C49A', c3: '#7CFFE0' },
  { name: 'Cyan Lab',      bg: '#030A0E', c1: '#074C66', c2: '#00B8D9', c3: '#5EEAD4' },
  { name: 'Spectrum',      bg: '#050508', c1: '#7C3AED', c2: '#EC4899', c3: '#FF6B00' },
  { name: 'Ember',         bg: '#060303', c1: '#991B1B', c2: '#EA580C', c3: '#FBBF24' },
  { name: 'Aurora',        bg: '#040812', c1: '#312E81', c2: '#10B981', c3: '#22D3EE' },
  { name: 'Chrome Acid',   bg: '#05090B', c1: '#155E75', c2: '#06B6D4', c3: '#A3E635' },
  { name: 'Arctic Pearl',  bg: '#081822', c1: '#0E7490', c2: '#67E8F9', c3: '#E0F2FE' },
  { name: 'Mono Ink',      bg: '#060709', c1: '#272C36', c2: '#8A96A8', c3: '#F4F7FC' }
];

export const RATIOS: Record<RatioKey, RatioSpec> = {
  '16:9': { w4k: 3840, h4k: 2160, w2k: 2560, h2k: 1440, w1080: 1920, h1080: 1080, aspect: 16 / 9, desc: '16:9 Horizontal • YouTube / Web' },
  '9:16': { w4k: 2160, h4k: 3840, w2k: 1440, h2k: 2560, w1080: 1080, h1080: 1920, aspect: 9 / 16, desc: '9:16 Vertical • Reels / TikTok / Shorts' },
  '4:5':  { w4k: 2880, h4k: 3600, w2k: 2048, h2k: 2560, w1080: 1080, h1080: 1350, aspect: 4 / 5,  desc: '4:5 Retrato • Feed / Portadas' },
  '1:1':  { w4k: 2880, h4k: 2880, w2k: 2048, h2k: 2048, w1080: 1080, h1080: 1080, aspect: 1,      desc: '1:1 Cuadrado • Carruseles / Cover Art' },
  '21:9': { w4k: 3840, h4k: 1646, w2k: 2560, h2k: 1098, w1080: 1920, h1080: 822,  aspect: 21 / 9, desc: '21:9 Ultrawide • Banners / Cine' }
};

export const FONTS: FontMeta[] = [
  { name: 'Syne',                label: 'Syne (Ultra Display)',     group: 'Display & Impacto' },
  { name: 'Unbounded',           label: 'Unbounded (Neo Geometric)',group: 'Display & Impacto' },
  { name: 'Bricolage Grotesque', label: 'Bricolage Grotesque',      group: 'Display & Impacto' },
  { name: 'Climate Crisis',      label: 'Climate Crisis (Heavy)',   group: 'Display & Impacto' },
  { name: 'Archivo Black',       label: 'Archivo Black',            group: 'Display & Impacto' },
  { name: 'Anton',               label: 'Anton (Póster Bold)',      group: 'Display & Impacto' },
  { name: 'Bebas Neue',          label: 'Bebas Neue',               group: 'Display & Impacto' },
  { name: 'Instrument Serif',    label: 'Instrument Serif',         group: 'Editorial & Serif' },
  { name: 'Bodoni Moda',         label: 'Bodoni Moda (Alta Moda)',  group: 'Editorial & Serif' },
  { name: 'Fraunces',            label: 'Fraunces (Soft Serif)',    group: 'Editorial & Serif' },
  { name: 'Cormorant Garamond',  label: 'Cormorant Garamond',       group: 'Editorial & Serif' },
  { name: 'Playfair Display',    label: 'Playfair Display',         group: 'Editorial & Serif' },
  { name: 'DM Serif Display',    label: 'DM Serif Display',         group: 'Editorial & Serif' },
  { name: 'Space Grotesk',       label: 'Space Grotesk',            group: 'Tech & Mono' },
  { name: 'Oswald',              label: 'Oswald',                   group: 'Tech & Mono' },
  { name: 'Inter',               label: 'Inter (Studio Sans)',      group: 'Tech & Mono' },
  { name: 'Orbitron',            label: 'Orbitron (Sci-Fi)',        group: 'Tech & Mono' },
  { name: 'Syncopate',           label: 'Syncopate (Wide Tech)',    group: 'Tech & Mono' },
  { name: 'JetBrains Mono',      label: 'JetBrains Mono',           group: 'Tech & Mono' },
  { name: 'Silkscreen',          label: 'Silkscreen (Pixel Art)',   group: 'Experimental & Pixel' },
  { name: 'Rubik Mono One',      label: 'Rubik Mono One',           group: 'Experimental & Pixel' }
];

export const COMBO_PRESETS: ComboPreset[] = [
  {
    name: 'Mint Blueprint',
    tag: 'Cyber Grid · Neón Gas',
    colors: { bg: '#04120F', c1: '#0B5D4B', c2: '#00C49A', c3: '#7CFFE0' },
    data: {
      shaderId: 'kineticgrid', bloom: 0.68, contrast: 1.12, saturation: 1.14, aberration: 0.14, grain: 0.03,
      text: { shader: 6, font: 'Orbitron', color: '#F2FCF8', accent: '#2AF5C5', kicker: 'STYLEGUIDE // V3', title: 'MINT\nSTUDIO', sub: 'MOTOR DUAL WEBGPU + GL2', shadowMode: 4, protectMode: 1, protectAmount: 0.55 }
    }
  },
  {
    name: 'Chrome Fluid',
    tag: 'Liquid · Cromo 3D',
    colors: { bg: '#04090D', c1: '#155E75', c2: '#22D3EE', c3: '#F0F9FF' },
    data: {
      shaderId: 'chromefluid', bloom: 0.65, sharpen: 0.45, contrast: 1.14, saturation: 1.05, aberration: 0.14,
      text: { shader: 1, font: 'Syne', color: '#FFFFFF', accent: '#00F0FF', kicker: 'RENDER 2K', title: 'LIQUID\nCHROME', sub: 'REFLEJOS ÓPTICOS EN TIEMPO REAL', shadowMode: 1, protectMode: 1, protectAmount: 0.48 }
    }
  },
  {
    name: 'Glass Reels',
    tag: 'Mesh Glow · Cristal 3D',
    colors: { bg: '#06131C', c1: '#0E7490', c2: '#38BDF8', c3: '#5EEAD4' },
    data: {
      shaderId: 'meshgradient', bloom: 0.50, contrast: 1.04, saturation: 1.18, grain: 0.04,
      text: { shader: 2, font: 'Unbounded', color: '#FFFFFF', accent: '#67E8F9', kicker: 'REELS EDITION', title: 'GLASS\nTYPE', sub: 'DESENFOQUE REAL EN GPU', shadowMode: 2, protectMode: 2, protectAmount: 0.72, glassOpacity: 0.42 }
    }
  },
  {
    name: 'Editorial Vogue',
    tag: 'Silk · Editorial Pro',
    colors: { bg: '#07090C', c1: '#1E293B', c2: '#64748B', c3: '#E2E8F0' },
    data: {
      shaderId: 'silk', bloom: 0.32, contrast: 1.08, saturation: 0.92, grain: 0.06,
      text: { shader: 0, font: 'Bodoni Moda', color: '#F8FAFC', accent: '#38BDF8', kicker: 'ISSUE 09', title: 'SILENCE\nIN MOTION', sub: 'EDITORIAL DIGITAL CONTEMPORÁNEO', shadowMode: 2, protectMode: 1, protectAmount: 0.45 }
    }
  },
  {
    name: 'Cosmic Nebula',
    tag: 'Nebula · Holo Prisma',
    colors: { bg: '#030612', c1: '#312E81', c2: '#0891B2', c3: '#67E8F9' },
    data: {
      shaderId: 'nebula', bloom: 0.85, contrast: 1.12, saturation: 1.22, aberration: 0.18, grain: 0.04,
      text: { shader: 3, font: 'Bricolage Grotesque', color: '#FFFFFF', accent: '#00F0FF', kicker: 'DEEP SPACE', title: 'NUEVO\nHORIZONTE', sub: 'SIMULACIÓN PROCEDURAL', shadowMode: 4, protectMode: 1, protectAmount: 0.50 }
    }
  },
  {
    name: 'Retro Riso',
    tag: 'Halftone · Risografía',
    colors: { bg: '#081014', c1: '#0F766E', c2: '#F43F5E', c3: '#FDE047' },
    data: {
      shaderId: 'halftone', bloom: 0.25, contrast: 1.10, saturation: 1.12, grain: 0.08,
      text: { shader: 8, font: 'Archivo Black', color: '#F8FAFC', accent: '#00F0FF', kicker: 'PRINT LAB', title: 'TINTA\nDIGITAL', sub: 'TRAMA BAYER + SEMIONTO', shadowMode: 3, shadowDist: 0.012, shadowAngle: 45, protectMode: 3, protectAmount: 0.65 }
    }
  },
  {
    name: 'CRT Signal',
    tag: 'Dither · Glitch CRT',
    colors: { bg: '#02080B', c1: '#004E64', c2: '#00A8C6', c3: '#A5F3FC' },
    data: {
      shaderId: 'dither', bloom: 0.58, contrast: 1.18, aberration: 0.30, grain: 0.06,
      text: { shader: 9, font: 'Silkscreen', color: '#E6FAFF', accent: '#00F0FF', kicker: 'SIGNAL // 60HZ', title: 'SYSTEM\nONLINE', sub: 'TRANSMISIÓN ACTIVA', shadowMode: 4, protectMode: 3, protectAmount: 0.55 }
    }
  },
  {
    name: 'Ember Cinema',
    tag: 'Smoke · Extrusión 3D',
    colors: { bg: '#080303', c1: '#7F1D1D', c2: '#EA580C', c3: '#FCD34D' },
    data: {
      shaderId: 'smoke', bloom: 0.72, contrast: 1.15, saturation: 1.10, grain: 0.07,
      text: { shader: 4, font: 'Anton', color: '#FFFBEB', accent: '#F97316', kicker: 'PREMIERE 2026', title: 'FUEGO\nEN VIVO', sub: 'VOLUMETRÍA EN TIEMPO REAL', shadowMode: 2, shadowAngle: 120, protectMode: 1, protectAmount: 0.52 }
    }
  }
];

export const DEFAULT_SLIDER_VALUES: Record<string, number> = {
  'ctrl-sharpen': 0.35,
  'ctrl-speed': 1.0,
  'ctrl-scale': 1.0,
  'ctrl-warp': 1.0,
  'ctrl-detail': 0.62,
  'ctrl-seed': 0.0,
  'ctrl-bloom': 0.58,
  'ctrl-brightness': 1.05,
  'ctrl-contrast': 1.06,
  'ctrl-saturation': 1.08,
  'ctrl-vignette': 0.24,
  'ctrl-aberration': 0.12,
  'ctrl-grain': 0.04,
  'txt-intensity': 0.85,
  'txt-anim-speed': 1.0,
  'txt-size': 1.0,
  'txt-sec-scale': 1.0,
  'txt-tracking': 0.04,
  'txt-lh': 1.05,
  'txt-gap': 0.9,
  'txt-max-w': 88,
  'txt-rotation': 0,
  'txt-pos-x': 0.5,
  'txt-pos-y': 0.5,
  'txt-sh-blur': 0.45,
  'txt-sh-op': 0.75,
  'txt-sh-angle': 90,
  'txt-sh-dist': 0.009,
  'txt-protect-amt': 0.55,
  'txt-glass-rad': 0.028,
  'txt-glass-op': 0.52
};
