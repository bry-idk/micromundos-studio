import type { SavedPreset, SnapshotData } from './types';

const STORAGE_KEY = 'micromundos_studio_v3_presets';
const COLLAPSE_KEY = 'micromundos_studio_v3_collapsed';

export function loadPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePresets(list: SavedPreset[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 24)));
    return true;
  } catch {
    return false;
  }
}

export function createPresetRecord(name: string, data: SnapshotData): SavedPreset {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'ESTILO',
    createdAt: Date.now(),
    data
  };
}

export function exportPresetsAsJson(list: SavedPreset[]): Blob {
  return new Blob([JSON.stringify({ version: 3, presets: list }, null, 2)], {
    type: 'application/json'
  });
}

export function parseImportedPresets(text: string): SavedPreset[] | null {
  try {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : parsed?.presets;
    if (!Array.isArray(arr)) return null;
    return arr
      .filter((item): item is SavedPreset => Boolean(item && item.data && item.name))
      .map(item => ({
        id: item.id || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(item.name).slice(0, 48),
        createdAt: Number(item.createdAt) || Date.now(),
        data: item.data
      }));
  } catch {
    return null;
  }
}

export function loadCollapsedCards(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(COLLAPSE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function saveCollapsedCards(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(COLLAPSE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage restrictions in private / file:/// mode
  }
}
