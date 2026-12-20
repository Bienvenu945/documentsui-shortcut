import { useEffect, useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  File as FileIcon,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatBytes, formatDate, getFileFromNode, getPreviewKind } from '../lib/fileGateway';
import { copyToClipboard, downloadFileNode, shareFileNode } from '../lib/actions';
import type { FoldaStrings } from '../lib/i18n';
import type { FileNode } from '../types/folda';

interface PreviewPanelProps {
  node: FileNode | null;
  locale: string;
  strings: FoldaStrings;
  onClose: () => void;
  onNotify: (message: string) => void;
  onZipSingle: (node: FileNode) => void;
}

const MAX_TEXT_PREVIEW_BYTES = 1024 * 1024; // 1 MB inline reader cap

export function PreviewPanel({
  node,
  locale,
  strings,
  onClose,
  onNotify,
  onZipSingle,
}: PreviewPanelProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const previewKind = node ? getPreviewKind(node) : 'none';

  useEffect(() => {
    setZoomed(false);
    setTextContent(null);
    setError(null);

    if (!node || node.kind !== 'file') {
      setBlobUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    async function loadPreview() {
      if (!node) return;
      if (previewKind === 'none') {
        setBlobUrl(null);
        return;
      }

      setLoading(true);
      try {
        const file = await getFileFromNode(node);
        if (cancelled) return;
        if (!file) {
          setError(strings.preview_load_error);
          return;
        }

        if (previewKind === 'text') {
          if (file.size > MAX_TEXT_PREVIEW_BYTES) {
            setError(strings.preview_too_large);
            return;
          }
          const text = await file.text();
          if (!cancelled) {
            setTextContent(text);
          }
          return;
        }

        createdUrl = URL.createObjectURL(file);
        if (!cancelled) {
          setBlobUrl(createdUrl);
        } else {
          URL.revokeObjectURL(createdUrl);
          createdUrl = null;
        }
      } catch {
        if (!cancelled) {
          setError(strings.preview_load_error);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
      setBlobUrl(null);
    };
  }, [node, previewKind, strings.preview_load_error, strings.preview_too_large]);

  useEffect(() => {
    if (!node) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [node, onClose]);

  if (!node) return null;

  const handleCopy = async (value: string) => {
    const ok = await copyToClipboard(value);
    onNotify(ok ? strings.preview_copied : strings.preview_copy_failed);
  };

  const handleDownload = async () => {
    const ok = await downloadFileNode(node);
    if (!ok) onNotify(strings.preview_load_error);
  };

  const handleShare = async () => {
    const outcome = await shareFileNode(node);
    if (outcome === 'shared') onNotify(strings.preview_shared);
    else if (outcome === 'copied') onNotify(strings.preview_copied);
    else if (outcome === 'failed') onNotify(strings.preview_copy_failed);
  };

  const panelBody = (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-[var(--foreground)]" title={node.name}>
            {node.name}
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs text-[var(--muted)] tabular-nums">
            <span>{formatBytes(node.size)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDate(node.lastModified, locale)}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {previewKind === 'image' && blobUrl ? (
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? strings.preview_zoom_out : strings.preview_zoom_in}
              className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.preview_close}
            className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Preview area */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--background)]">
            <span className="text-xs text-[var(--muted)]">{strings.explorer_loading}</span>
          </div>
        ) : error ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-6 text-center">
            <FileIcon className="h-8 w-8 text-[var(--subtle)]" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[var(--muted)]">{error}</p>
          </div>
        ) : previewKind === 'image' && blobUrl ? (
          <div className="overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-2">
            <img
              src={blobUrl}
              alt={node.name}
              onClick={() => setZoomed((z) => !z)}
              className={`mx-auto cursor-zoom-in rounded-lg object-contain transition-transform ${
                zoomed ? 'max-w-none cursor-zoom-out scale-100' : 'max-h-[420px] w-full'
              }`}
              style={zoomed ? { width: '160%' } : undefined}
            />
          </div>
        ) : previewKind === 'pdf' && blobUrl ? (
          <iframe
            src={blobUrl}
            title={node.name}
            className="h-[440px] w-full rounded-xl border border-[var(--border-subtle)] bg-white"
          />
        ) : previewKind === 'video' && blobUrl ? (
          <video
            src={blobUrl}
            controls
            className="max-h-[360px] w-full rounded-xl border border-[var(--border-subtle)] bg-black"
          />
        ) : previewKind === 'audio' && blobUrl ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-4 py-10">
            <FileIcon className="h-8 w-8 text-[var(--muted)]" aria-hidden="true" />
            <audio src={blobUrl} controls className="w-full" />
          </div>
        ) : previewKind === 'text' && textContent !== null ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background)]">
            <div className="flex items-center justify-end border-b border-[var(--border-subtle)] px-3 py-2">
              <button
                type="button"
                onClick={() => void handleCopy(textContent)}
                className="ui-press inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.preview_copy_text}</span>
              </button>
            </div>
            <pre className="code-preview max-h-[380px] overflow-auto p-4 text-xs leading-relaxed text-[var(--foreground)] whitespace-pre-wrap break-words">
              {textContent}
            </pre>
          </div>
        ) : (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-6 text-center">
            <FileIcon className="h-9 w-9 text-[var(--subtle)]" aria-hidden="true" />
            <p className="max-w-xs text-xs leading-relaxed text-[var(--muted)]">
              {strings.preview_unsupported}
            </p>
          </div>
        )}

        {/* Metadata readout */}
        <dl className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-start justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-[var(--muted)]">{strings.preview_meta_path}</dt>
            <dd className="break-all text-end font-mono text-[var(--foreground)]">{node.path}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-[var(--muted)]">{strings.preview_meta_size}</dt>
            <dd className="font-mono text-[var(--foreground)] tabular-nums">
              {formatBytes(node.size)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-[var(--muted)]">{strings.preview_meta_type}</dt>
            <dd className="truncate font-mono text-[var(--foreground)]">
              {node.mimeType || 'application/octet-stream'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-[var(--muted)]">{strings.preview_meta_modified}</dt>
            <dd className="font-mono text-[var(--foreground)] tabular-nums">
              {formatDate(node.lastModified, locale)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Actions */}
      <div className="border-t border-[var(--border-subtle)] p-4 pb-safe">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleDownload()}
            className="ui-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary-foreground)] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.preview_download}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="ui-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.preview_share}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy(node.name)}
            className="ui-press inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.preview_copy_name}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy(node.path)}
            className="ui-press inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.preview_copy_path}</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => onZipSingle(node)}
          className="ui-press mt-2 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
        >
          <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{strings.preview_zip}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop right panel */}
      <aside className="hidden w-[360px] shrink-0 border-s border-[var(--border-subtle)] bg-[var(--surface)] lg:flex lg:flex-col">
        {panelBody}
      </aside>

      {/* Mobile / tablet bottom sheet */}
      <div
        className="fixed inset-0 z-50 flex items-end bg-black/70 lg:hidden"
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="animate-sheet-up flex max-h-[88dvh] w-full flex-col rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--surface)]">
          <div className="mx-auto my-2.5 h-1 w-10 shrink-0 rounded-full bg-white/20" aria-hidden="true" />
          <div className="flex-1 overflow-hidden">{panelBody}</div>
        </div>
      </div>
    </>
  );
}
