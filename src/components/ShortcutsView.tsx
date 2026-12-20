import { useState, type FormEvent } from 'react';
import { FolderPlus, Pencil, Pin, PinOff, Plus, Trash2, Check, X } from 'lucide-react';
import { ShortcutGlyph } from './HomeView';
import type { FoldaStrings } from '../lib/i18n';
import type { ShortcutItem } from '../types/folda';

interface ShortcutsViewProps {
  strings: FoldaStrings;
  shortcuts: ShortcutItem[];
  onOpenShortcut: (item: ShortcutItem) => void;
  onAddShortcut: (label: string, linkFolder: boolean) => void;
  onRenameShortcut: (id: string, label: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteShortcut: (id: string) => void;
}

export function ShortcutsView({
  strings,
  shortcuts,
  onOpenShortcut,
  onAddShortcut,
  onRenameShortcut,
  onTogglePin,
  onDeleteShortcut,
}: ShortcutsViewProps) {
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const systemShortcuts = shortcuts.filter((s) => s.type === 'system');
  const customShortcuts = shortcuts.filter((s) => s.type === 'custom');

  const handleCreate = (e: FormEvent, linkFolder: boolean) => {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label && !linkFolder) return;
    onAddShortcut(label, linkFolder);
    setNewLabel('');
    setCreating(false);
  };

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) onRenameShortcut(id, trimmed);
    setEditingId(null);
  };

  const renderRow = (item: ShortcutItem) => {
    const isEditing = editingId === item.id;
    return (
      <li
        key={item.id}
        className="flex min-h-[56px] items-center justify-between gap-3 py-2.5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ShortcutGlyph icon={item.icon} className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          {isEditing ? (
            <div className="flex flex-1 items-center gap-2">
              <input
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename(item.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                autoFocus
                className="min-h-[36px] flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 text-sm text-[var(--foreground)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => commitRename(item.id)}
                aria-label={strings.shortcuts_save}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                aria-label={strings.shortcuts_cancel}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenShortcut(item)}
              className="min-w-0 flex-1 cursor-pointer text-start"
            >
              <span className="block truncate text-sm font-medium text-[var(--foreground)]">
                {item.label}
              </span>
              <span className="block truncate font-mono text-xs text-[var(--subtle)]">
                {item.target}
              </span>
            </button>
          )}
        </div>

        {!isEditing && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onTogglePin(item.id)}
              aria-label={item.pinned ? strings.shortcuts_unpin : strings.shortcuts_pin}
              className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              {item.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
            </button>
            {item.type === 'custom' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setEditValue(item.label);
                  }}
                  aria-label={strings.shortcuts_rename}
                  className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteShortcut(item.id)}
                  aria-label={strings.shortcuts_delete}
                  className="ui-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 pb-24 sm:px-8 sm:py-10 md:pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
            {strings.shortcuts_title}
          </h1>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[var(--muted)]">
            {strings.shortcuts_subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="ui-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] hover:opacity-90"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{strings.shortcuts_add}</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={(e) => handleCreate(e, false)}
          className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5"
        >
          <label
            htmlFor="new-shortcut-label"
            className="block text-xs font-medium text-[var(--foreground)]"
          >
            {strings.shortcuts_add_label}
          </label>
          <input
            id="new-shortcut-label"
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder={strings.shortcuts_add_placeholder}
            autoFocus
            className="mt-2 min-h-[44px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={(e) => handleCreate(e, true)}
              className="ui-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] hover:opacity-90"
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{strings.shortcuts_link_folder}</span>
            </button>
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="ui-press inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-40"
            >
              {strings.shortcuts_save}
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setNewLabel('');
              }}
              className="ui-press inline-flex min-h-[40px] cursor-pointer items-center rounded-lg px-3 py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              {strings.shortcuts_cancel}
            </button>
          </div>
        </form>
      )}

      {/* Custom shortcuts */}
      <section className="mt-8">
        <h2 className="text-xs font-medium text-[var(--muted)]">{strings.shortcuts_custom_label}</h2>
        {customShortcuts.length === 0 ? (
          <p className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-6 text-center text-xs leading-relaxed text-[var(--muted)]">
            {strings.shortcuts_empty_custom}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {customShortcuts.map(renderRow)}
          </ul>
        )}
      </section>

      {/* System shortcuts */}
      <section className="mt-8">
        <h2 className="text-xs font-medium text-[var(--muted)]">{strings.shortcuts_system_label}</h2>
        <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
          {systemShortcuts.map(renderRow)}
        </ul>
      </section>

      <p className="mt-6 text-xs leading-relaxed text-[var(--subtle)]">
        {strings.shortcuts_reopen_hint}
      </p>
    </div>
  );
}
