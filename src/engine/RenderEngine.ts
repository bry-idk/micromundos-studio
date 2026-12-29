import type { EnginePreference, RenderEngine } from '../core/types';
import { VgpuEngine } from './VgpuEngine';
import { WebGL2Engine } from './WebGL2Engine';

export interface EngineInitResult {
  engine: RenderEngine;
  fallbackReason?: string;
}

export async function createRenderEngine(
  canvas: HTMLCanvasElement,
  preference: EnginePreference,
  onContextLost?: () => void
): Promise<EngineInitResult> {
  if (preference === 'auto') {
    try {
      const engine = await VgpuEngine.create(canvas);
      return { engine };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      const fallback = new WebGL2Engine(canvas, onContextLost);
      return { engine: fallback, fallbackReason: reason };
    }
  }
  return { engine: new WebGL2Engine(canvas, onContextLost) };
}
