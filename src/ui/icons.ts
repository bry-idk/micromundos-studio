import {
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Grid3x3,
  Keyboard,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Shuffle,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
  X
} from 'lucide';

function renderIcon(iconNode: unknown, className = 'bp-icon'): string {
  const children = iconNode as Array<[string, Record<string, string | number>]>;
  const body = children
    .map(([tag, attrs]) => {
      const attrStr = Object.entries(attrs)
        .filter(([k]) => k !== 'key')
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(' ');
      return `<${tag} ${attrStr} />`;
    })
    .join('');
  return `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const icons = {
  chevronDown: (cls?: string) => renderIcon(ChevronDown, cls ?? 'spec-chevron'),
  copy: (cls?: string) => renderIcon(Copy, cls),
  download: (cls?: string) => renderIcon(Download, cls),
  eye: (cls?: string) => renderIcon(Eye, cls),
  eyeOff: (cls?: string) => renderIcon(EyeOff, cls),
  fileJson: (cls?: string) => renderIcon(FileJson, cls),
  grid: (cls?: string) => renderIcon(Grid3x3, cls),
  keyboard: (cls?: string) => renderIcon(Keyboard, cls),
  layers: (cls?: string) => renderIcon(Layers, cls),
  maximize: (cls?: string) => renderIcon(Maximize2, cls),
  minimize: (cls?: string) => renderIcon(Minimize2, cls),
  moon: (cls?: string) => renderIcon(Moon, cls),
  palette: (cls?: string) => renderIcon(Palette, cls),
  pause: (cls?: string) => renderIcon(Pause, cls),
  play: (cls?: string) => renderIcon(Play, cls),
  plus: (cls?: string) => renderIcon(Plus, cls),
  redo: (cls?: string) => renderIcon(Redo2, cls),
  reset: (cls?: string) => renderIcon(RotateCcw, cls),
  save: (cls?: string) => renderIcon(Save, cls),
  shuffle: (cls?: string) => renderIcon(Shuffle, cls),
  sliders: (cls?: string) => renderIcon(Sliders, cls),
  sparkles: (cls?: string) => renderIcon(Sparkles, cls),
  sun: (cls?: string) => renderIcon(Sun, cls),
  trash: (cls?: string) => renderIcon(Trash2, cls),
  type: (cls?: string) => renderIcon(Type, cls),
  undo: (cls?: string) => renderIcon(Undo2, cls),
  upload: (cls?: string) => renderIcon(Upload, cls),
  video: (cls?: string) => renderIcon(Video, cls),
  close: (cls?: string) => renderIcon(X, cls)
};
