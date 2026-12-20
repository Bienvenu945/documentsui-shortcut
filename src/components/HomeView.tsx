import { useState, type DragEvent } from 'react';
import {
  ArrowUpRight,
  Camera,
  Clock,
  Code2,
  Download,
  FileText,
  Folder,
  FolderOpen,
  Star,
  Upload,
} from 'lucide-react';
import { formatDate } from '../lib/fileGateway';
import { formatMessage, splitSignature, type FoldaStrings } from '../lib/i18n';
import { APP_VERSION, AUTHOR_NAME, type RecentFolder, type ShortcutItem } from '../types/folda';

interface HomeViewProps {
  locale: string;
  strings: FoldaStrings;
  shortcuts: ShortcutItem[];
  recents: RecentFolder[];
  onOpenStorage: () => void;
  onOpenFiles: () => void;
  onOpenShortcut: (item: ShortcutItem) => void;
  onOpenRecent: (recent: RecentFolder) => void;
  onDropFiles: (dataTransfer: DataTransfer) => void;
  onManageShortcuts: () => void;
}

export function ShortcutGlyph({
  icon,
  className = 'h-4 w-4',
}: {
  icon: ShortcutItem['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'download':
      return <Download className={className} aria-hidden="true" />;
    case 'documents':
      return <FileText className={className} aria-hidden="true" />;
    case 'dcim':
      return <Camera className={className} aria-hidden="true" />;
    case 'data':
      return <Code2 className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    default:
      return <Folder className={className} aria-hidden="true" />;
  }
}

export function HomeView({
  locale,
  strings,
  shortcuts,
  recents,
  onOpenStorage,
  onOpenFiles,
  onOpenShortcut,
  onOpenRecent,
  onDropFiles,
  onManageShortcuts,
}: HomeViewProps) {
  const [dragging, setDragging] = useState(false);
  const pinnedShortcuts = shortcuts.filter((s) => s.pinned);
  const signature = splitSignature(strings.home_designed_by, AUTHOR_NAME);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    onDropFiles(e.dataTransfer);
  };

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-8 sm:px-8 sm:py-12"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hero section */}
      <section className="pb-10">
        <p className="text-xs font-medium text-[var(--muted)]">{strings.home_tagline}</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl [text-wrap:balance]">
          {strings.home_title}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
          {strings.home_subtitle}
        </p>

        {/* Primary drop/launch action surface */}
        <div
          className={`mt-7 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${
            dragging
              ? 'border-[var(--primary)] bg-[var(--surface-hover)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface)]'
          }`}
        >
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              {strings.home_open_storage}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              {dragging ? strings.home_drop_hint : strings.home_open_storage_sub}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenStorage}
              className="ui-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] hover:opacity-90"
            >
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{strings.action_open_folder}</span>
            </button>
            <button
              type="button"
              onClick={onOpenFiles}
              className="ui-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{strings.action_open_files}</span>
            </button>
          </div>
        </div>
        <p className="mt-2.5 text-xs text-[var(--subtle)]">{strings.home_drop_hint}</p>
      </section>

      {/* Pinned shortcuts */}
      <section className="border-t border-[var(--border-subtle)] py-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">
            {strings.home_quick_access}
          </h2>
          <button
            type="button"
            onClick={onManageShortcuts}
            className="ui-press cursor-pointer whitespace-nowrap text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            {strings.nav_shortcuts}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pinnedShortcuts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenShortcut(item)}
              className="ui-press group flex min-h-[92px] cursor-pointer flex-col items-start justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-start hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <ShortcutGlyph
                  icon={item.icon}
                  className="h-4 w-4 text-[var(--muted)] group-hover:text-[var(--foreground)]"
                />
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[var(--subtle)] opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </div>
              <span className="mt-4 w-full truncate font-mono text-xs font-medium text-[var(--foreground)]">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recent folders */}
      <section className="border-t border-[var(--border-subtle)] py-8">
        <h2 className="text-sm font-semibold text-[var(--foreground)]">
          {strings.home_recent_folders}
        </h2>

        {recents.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            {strings.home_no_recent}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {recents.slice(0, 6).map((recent) => (
              <li key={recent.id}>
                <button
                  type="button"
                  onClick={() => onOpenRecent(recent)}
                  className="ui-press flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 px-2 py-2.5 text-start hover:bg-[var(--surface)]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Clock className="h-4 w-4 shrink-0 text-[var(--subtle)]" aria-hidden="true" />
                    <span className="truncate text-sm font-medium text-[var(--foreground)]">
                      {recent.name}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono text-xs text-[var(--muted)] tabular-nums">
                    <span>{formatMessage(strings.explorer_items_count, recent.itemCount)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="hidden sm:inline">{formatDate(recent.lastOpenedAt, locale)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex-1" aria-hidden="true" />

      {/* Quiet footer */}
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--subtle)]">
        <span>{strings.home_privacy_note}</span>
        <span className="font-mono tabular-nums">
          {signature.before}
          {signature.author ? (
            <span className="text-[var(--muted)]">{signature.author}</span>
          ) : null}
          {signature.after}
          <span aria-hidden="true"> · </span>v{APP_VERSION}
        </span>
      </footer>
    </div>
  );
}
