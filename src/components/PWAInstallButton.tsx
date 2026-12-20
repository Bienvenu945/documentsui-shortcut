import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { FoldaStrings } from '../lib/i18n';

interface PWAInstallButtonProps {
  strings: FoldaStrings;
  compact?: boolean;
}

export function PWAInstallButton({ strings, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass = compact
    ? 'ui-press inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
    : 'ui-press inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]';

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={baseClass}>
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{strings.pwa_install}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={baseClass}>
          <Share className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{strings.pwa_install}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="animate-sheet-up w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 id="ios-install-title" className="text-base font-semibold text-[var(--foreground)]">
                  {strings.pwa_install_ios_title}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={strings.pwa_close}
                  className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                <p>{strings.pwa_install_ios_step1}</p>
                <p>{strings.pwa_install_ios_step2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="ui-press mt-6 min-h-[44px] w-full cursor-pointer rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] hover:opacity-90"
              >
                {strings.pwa_close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
