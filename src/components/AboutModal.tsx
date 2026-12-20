import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { FoldaStrings } from '../lib/i18n';
import { APP_NAME, APP_VERSION, AUTHOR_NAME } from '../types/folda';

const GITHUB_URL = 'https://github.com/Bienvenu945/documentsui-shortcut';

interface AboutModalProps {
  open: boolean;
  strings: FoldaStrings;
  onClose: () => void;
}

export function AboutModal({ open, strings, onClose }: AboutModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up w-full max-w-md rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 pb-safe sm:rounded-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/icon.svg"
              alt={APP_NAME}
              className="h-11 w-11 shrink-0 rounded-xl border border-[var(--border-subtle)]"
            />
            <div>
              <h2 id="about-modal-title" className="text-base font-semibold tracking-tight text-[var(--foreground)]">
                {APP_NAME}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">{strings.home_privacy_note}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={strings.about_close}
            className="ui-press flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--foreground)]">
          {strings.about_subtitle}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          {strings.about_privacy}
        </p>

        <dl className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--muted)]">{strings.about_version}</dt>
            <dd className="font-medium text-[var(--foreground)] tabular-nums">v{APP_VERSION}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--muted)]">{strings.about_author}</dt>
            <dd className="font-medium text-[var(--foreground)]">{AUTHOR_NAME}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[var(--muted)]">{strings.about_license}</dt>
            <dd className="font-medium text-[var(--foreground)]">Apache 2.0</dd>
          </div>
        </dl>

        <div className="mt-5 flex items-center gap-2">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-press inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] hover:opacity-90"
          >
            <span>{strings.about_github}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="ui-press inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
          >
            {strings.about_close}
          </button>
        </div>
      </div>
    </div>
  );
}
