import type { ColorSet, HarmonyMode } from './types';

export function hexToVec3(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const color = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToVec3(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
      case g: h = ((b - r) / d + 2) * 60; break;
      default: h = ((r - g) / d + 4) * 60; break;
    }
  }
  return [h, s * 100, l * 100];
}

export function generateHarmonyPalette(mode: HarmonyMode, baseHue?: number): ColorSet {
  const h = baseHue ?? Math.floor(Math.random() * 360);
  if (mode === 'analogous') {
    return {
      bg: hslToHex(h - 15, 58, 5),
      c1: hslToHex(h - 24, 72, 26),
      c2: hslToHex(h + 8, 92, 48),
      c3: hslToHex(h + 34, 88, 72)
    };
  }
  if (mode === 'complementary') {
    return {
      bg: hslToHex(h, 52, 4),
      c1: hslToHex(h, 76, 28),
      c2: hslToHex(h + 180, 88, 52),
      c3: hslToHex(h + 170, 92, 74)
    };
  }
  if (mode === 'triadic') {
    return {
      bg: hslToHex(h, 48, 4),
      c1: hslToHex(h, 78, 34),
      c2: hslToHex(h + 120, 85, 50),
      c3: hslToHex(h + 240, 92, 68)
    };
  }
  return {
    bg: hslToHex(h, 55, 4),
    c1: hslToHex(h, 68, 22),
    c2: hslToHex(h, 88, 46),
    c3: hslToHex(h, 90, 82)
  };
}

export function rotateColors(colors: ColorSet): ColorSet {
  return { bg: colors.bg, c1: colors.c2, c2: colors.c3, c3: colors.c1 };
}

export function invertPaletteLuminance(colors: ColorSet): ColorSet {
  const flip = (hex: string) => {
    const [h, s, l] = hexToHsl(hex);
    return hslToHex(h, Math.max(12, s * 0.85), Math.max(4, Math.min(96, 100 - l)));
  };
  return {
    bg: flip(colors.bg),
    c1: flip(colors.c1),
    c2: flip(colors.c2),
    c3: flip(colors.c3)
  };
}
