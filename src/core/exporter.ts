export interface CodecOption {
  label: string;
  value: 'auto' | 'vp9' | 'vp8' | 'mp4';
  mime: string;
  ext: string;
  supported: boolean;
}

export function getSupportedCodecs(): CodecOption[] {
  const can = (m: string) =>
    typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m);

  const mp4 = can('video/mp4;codecs=avc1') ? 'video/mp4;codecs=avc1' : can('video/mp4') ? 'video/mp4' : '';
  const vp9 = can('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : '';
  const vp8 = can('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : can('video/webm') ? 'video/webm' : '';

  const autoMime = vp9 || mp4 || vp8 || '';
  const autoExt = autoMime.startsWith('video/mp4') ? 'mp4' : 'webm';

  return [
    { label: `Auto (${autoExt.toUpperCase()})`, value: 'auto', mime: autoMime, ext: autoExt, supported: Boolean(autoMime || typeof MediaRecorder !== 'undefined') },
    { label: 'WebM (VP9 • Recomendado)', value: 'vp9', mime: vp9, ext: 'webm', supported: Boolean(vp9) },
    { label: 'WebM (VP8 • Ligero)', value: 'vp8', mime: vp8, ext: 'webm', supported: Boolean(vp8) },
    { label: 'MP4 (H.264)', value: 'mp4', mime: mp4, ext: 'mp4', supported: Boolean(mp4) }
  ];
}

export function estimateVideoSizeMB(bitrateBps: number, durationSec: number): string {
  const bytes = (bitrateBps * durationSec) / 8;
  return (bytes / (1024 * 1024)).toFixed(1);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function copyCanvasPngToClipboard(canvas: HTMLCanvasElement): Promise<boolean> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return false;
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export function fmtSec(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
}
