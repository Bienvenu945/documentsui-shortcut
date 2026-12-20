import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { formatMessage, getLocaleOptions, type FoldaStrings } from '../lib/i18n';

interface LanguagePickerModalProps {
  open: boolean;
  currentLocale: string;
  strings: FoldaStrings;
  onSelect: (locale: string) => void;
  onAutoDetect: () => void;
  onClose: () => void;
}

export function LanguagePickerModal({
  open,
  currentLocale,
  strings,
  onSelect,
  onAutoDetect,
  onClose,
}: LanguagePickerModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const allOptions = useMemo(() => getLocaleOptions(), []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter(
      (opt) =>
        opt.nativeName.toLowerCase().includes(q) ||
        opt.englishName.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q) ||
        opt.localizedFilesLabel.toLowerCase().includes(q)
    );
  }, [allOptions, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--surface)] sm:rounded-xl">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="min-w-0">
            <h2 id="lang-modal-title" className="text-base font-semibold text-[var(--foreground)]">
              {strings.lang_title}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-[var(--muted)] tabular-nums">
              {formatMessage(strings.lang_count_label, allOptions.length)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onAutoDetect();
                onClose();
              }}
              className="ui-press min-h-[36px] cursor-pointer whitespace-nowrap rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
            >
              {strings.lang_auto_detect}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={strings.lang_close}
              className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-b border-[var(--border-subtle)] px-5 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.lang_search_placeholder}
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] py-2 pr-3 pl-9 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2 pb-safe">
          {filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
              {strings.lang_no_results}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map((opt) => {
                const active = opt.code.toLowerCase() === currentLocale.toLowerCase();
                return (
                  <li key={opt.code}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(opt.code);
                        onClose();
                      }}
                      className={`ui-press flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-start ${
                        active
                          ? 'bg-[var(--surface-hover)] text-[var(--foreground)]'
                          : 'text-[var(--foreground)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{opt.nativeName}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[var(--muted)]">
                          <span>{opt.englishName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{opt.code}</span>
                          {opt.isRtl ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">RTL</span>
                            </>
                          ) : null}
                        </span>
                      </span>
                      {active ? (
                        <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
