import type { TextState } from './types';

export class TextRasterizer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo inicializar Canvas 2D para tipografía.');
    this.ctx = ctx;
  }

  private measureTracked(str: string, trackingPx: number): number {
    if (!str) return 0;
    const chars = Array.from(str);
    let w = 0;
    for (let i = 0; i < chars.length; i++) {
      w += this.ctx.measureText(chars[i]).width;
    }
    return w + trackingPx * Math.max(0, chars.length - 1);
  }

  private drawTracked(str: string, anchorX: number, y: number, trackingPx: number, align: TextState['align']): number {
    if (!str) return 0;
    const totalW = this.measureTracked(str, trackingPx);
    let curX = anchorX;
    if (align === 'center') curX = anchorX - totalW * 0.5;
    else if (align === 'right') curX = anchorX - totalW;
    this.ctx.textAlign = 'left';
    const chars = Array.from(str);
    for (let i = 0; i < chars.length; i++) {
      this.ctx.fillText(chars[i], curX, y);
      curX += this.ctx.measureText(chars[i]).width + trackingPx;
    }
    return totalW;
  }

  private wrapLines(rawLines: string[], maxPxWidth: number, trackingPx: number): string[] {
    const out: string[] = [];
    for (const raw of rawLines) {
      if (!raw.trim()) {
        out.push('');
        continue;
      }
      if (this.measureTracked(raw, trackingPx) <= maxPxWidth) {
        out.push(raw);
        continue;
      }
      const words = raw.split(/\s+/);
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (this.measureTracked(candidate, trackingPx) <= maxPxWidth || !line) {
          line = candidate;
        } else {
          out.push(line);
          line = word;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }

  rasterize(text: TextState, width: number, height: number): HTMLCanvasElement {
    const w = Math.max(1, width);
    const h = Math.max(1, height);

    // Fix v2 perf bug: only reallocate backing store when dimensions actually change
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!text.enabled) {
      return this.canvas;
    }

    const minDim = Math.min(w, h);
    const anchorX = w * text.posX;
    const centerY = h * text.posY;
    const align = text.align;
    const maxPxWidth = w * Math.max(0.25, Math.min(0.96, text.maxWidth / 100));

    const fmt = (s: string) => (text.uppercase ? s.toUpperCase() : s);
    const kickerStr = text.kickerEnabled ? fmt(text.kicker.trim()) : '';
    const titleRaw = text.titleEnabled ? fmt(text.title) : '';
    const subStr = text.subEnabled ? fmt(text.sub.trim()) : '';

    const secMul = Math.min(1.45, Math.max(0.75, text.size)) * text.secondaryScale;
    const kickerSize = Math.round(minDim * 0.024 * secMul);
    const mainSize = Math.round(minDim * 0.11 * text.size);
    const subSize = Math.round(minDim * 0.026 * secMul);
    const lineStep = mainSize * text.lineHeight;
    const gapPx = minDim * 0.018 * text.gap;

    ctx.font = `800 ${mainSize}px "${text.font}", sans-serif`;
    const mainTrackingPx = mainSize * text.tracking;
    const titleLines = titleRaw ? this.wrapLines(titleRaw.split('\n'), maxPxWidth, mainTrackingPx) : [];

    const kickerH = kickerStr ? kickerSize * 1.25 : 0;
    const titleH = titleLines.length * lineStep;
    const subH = subStr ? subSize * 1.25 : 0;

    let totalBlockH = titleH;
    if (kickerH > 0) totalBlockH += kickerH + (titleH > 0 || subH > 0 ? gapPx : 0);
    if (subH > 0) totalBlockH += subH + (titleH > 0 ? gapPx : 0);

    let maxW = 0;

    ctx.save();
    ctx.translate(anchorX, centerY);
    if (Math.abs(text.rotation) > 0.01) {
      ctx.rotate((text.rotation * Math.PI) / 180);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';

    let cursorY = -totalBlockH * 0.5;

    if (kickerStr) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      maxW = Math.max(maxW, this.drawTracked(kickerStr.toUpperCase(), 0, cursorY + kickerH * 0.5, kickerSize * 0.16, align));
      cursorY += kickerH + (titleH > 0 || subH > 0 ? gapPx : 0);
    }

    if (titleLines.length > 0) {
      ctx.font = `800 ${mainSize}px "${text.font}", sans-serif`;
      for (let i = 0; i < titleLines.length; i++) {
        maxW = Math.max(maxW, this.drawTracked(titleLines[i], 0, cursorY + lineStep * 0.5, mainTrackingPx, align));
        cursorY += lineStep;
      }
      if (subH > 0) cursorY += gapPx;
    }

    if (subStr) {
      ctx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
      maxW = Math.max(maxW, this.drawTracked(subStr, 0, cursorY + subH * 0.5, subSize * 0.06, align));
    }

    ctx.restore();

    const padX = minDim * 0.055;
    const padY = minDim * 0.042;
    const boxW = Math.min(w * 0.94, maxW + padX * 2);
    const boxH = Math.min(h * 0.88, Math.max(minDim * 0.08, totalBlockH) + padY * 2);

    let localCx = 0;
    if (align === 'left') localCx = maxW * 0.5;
    else if (align === 'right') localCx = -maxW * 0.5;

    const rad = (text.rotation * Math.PI) / 180;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const boxCx = anchorX + localCx * cosR;
    const boxCy = centerY + localCx * sinR;

    text.bounds = [
      boxCx / w,
      boxCy / h,
      (boxW * 0.5) / w,
      (boxH * 0.5) / h
    ];

    return this.canvas;
  }
}
