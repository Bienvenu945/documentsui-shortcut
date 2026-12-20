import JSZip from 'jszip';
import { getFileFromNode } from './fileGateway';
import type { FileNode } from '../types/folda';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadFileNode(node: FileNode): Promise<boolean> {
  const file = await getFileFromNode(node);
  if (!file) return false;
  triggerBlobDownload(file, node.name);
  return true;
}

export async function shareFileNode(node: FileNode): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function') {
    const file = await getFileFromNode(node);
    try {
      if (file && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: node.name,
          files: [file],
        });
        return 'shared';
      }
      await nav.share({
        title: node.name,
        text: `${node.name} (${node.path})`,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  const copied = await copyToClipboard(node.path || node.name);
  return copied ? 'copied' : 'failed';
}

export async function shareAppUrl(title: string, text: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = window.location.href;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }
  const copied = await copyToClipboard(url);
  return copied ? 'copied' : 'failed';
}

export async function exportNodesAsZip(
  nodes: FileNode[],
  archiveName: string,
  onProgress?: (percent: number) => void
): Promise<{ count: number; ok: boolean }> {
  const fileNodes = nodes.filter((n) => n.kind === 'file');
  if (fileNodes.length === 0) return { count: 0, ok: false };

  const zip = new JSZip();
  let added = 0;

  for (const node of fileNodes) {
    const file = await getFileFromNode(node);
    if (file) {
      zip.file(node.path || node.name, file);
      added++;
    }
    if (onProgress) {
      onProgress(Math.round((added / fileNodes.length) * 50));
    }
  }

  if (added === 0) return { count: 0, ok: false };

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (meta) => {
      if (onProgress) {
        onProgress(50 + Math.round(meta.percent * 0.5));
      }
    }
  );

  const safeName = archiveName.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'folda-archive';
  triggerBlobDownload(blob, safeName.endsWith('.zip') ? safeName : `${safeName}.zip`);
  return { count: added, ok: true };
}
