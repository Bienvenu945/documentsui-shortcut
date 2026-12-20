import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  FolderOpen,
  Globe,
  Home,
  Info,
  Share2,
} from 'lucide-react';
import { AboutModal } from './components/AboutModal';
import { ExplorerView } from './components/ExplorerView';
import { HomeView, ShortcutGlyph } from './components/HomeView';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PreviewPanel } from './components/PreviewPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ShortcutsView } from './components/ShortcutsView';
import { Toast } from './components/Toast';
import { exportNodesAsZip, shareAppUrl } from './lib/actions';
import {
  allowedSystemFolder,
  buildNodesFromFileList,
  openDirectoryViaPicker,
  readDroppedItems,
} from './lib/fileGateway';
import {
  getStrings,
  isRtlLocale,
  resolveLocale,
} from './lib/i18n';
import {
  deleteDirectoryHandle,
  getDirectoryHandle,
  loadPreferences,
  loadRecents,
  loadShortcuts,
  saveDirectoryHandle,
  savePreferences,
  saveRecents,
  saveShortcuts,
} from './lib/storage';
import {
  APP_NAME,
  type AppTab,
  type FileNode,
  type FilterCategory,
  type RecentFolder,
  type ShortcutItem,
  type SortDirection,
  type SortField,
  type SystemFolderId,
  type UserPreferences,
  type ViewMode,
} from './types/folda';

type DirectoryInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  webkitdirectory?: string;
  directory?: string;
};

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => loadShortcuts());
  const [recents, setRecents] = useState<RecentFolder[]>(() => loadRecents());

  const [tab, setTab] = useState<AppTab>('home');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active explorer state
  const [rootName, setRootName] = useState<string | null>(null);
  const [nodes, setNodes] = useState<FileNode[]>([]);
  const [activeDirHandle, setActiveDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [currentPath, setCurrentPath] = useState('');
  const [loading, setLoading] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [zipProgress, setZipProgress] = useState<number | null>(null);
  const [searchFocusToken, setSearchFocusToken] = useState(0);

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const pendingLinkLabelRef = useRef<string | null>(null);

  const strings = useMemo(() => getStrings(prefs.locale), [prefs.locale]);
  const rtl = useMemo(() => isRtlLocale(prefs.locale), [prefs.locale]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [nodes, selectedNodeId]
  );

  const pinnedShortcuts = useMemo(() => shortcuts.filter((s) => s.pinned), [shortcuts]);

  // Persist local preferences, shortcuts, and recents
  useEffect(() => {
    savePreferences(prefs);
    document.documentElement.lang = prefs.locale;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = `${APP_NAME} – ${strings.home_tagline}`;
  }, [prefs, rtl, strings.home_tagline]);

  useEffect(() => {
    saveShortcuts(shortcuts);
  }, [shortcuts]);

  useEffect(() => {
    saveRecents(recents);
  }, [recents]);

  // Always start on the Home screen on every fresh launch; read & clear ?folder=... shortcut param
  useEffect(() => {
    setTab('home');
    const params = new URLSearchParams(window.location.search);
    const requested = allowedSystemFolder(params.get('folder'));
    if (requested) {
      setToastMessage(requested);
    }
    if (window.location.search || window.location.hash) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Global Cmd/Ctrl+K jumps directly to Explorer search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTab('explorer');
        setSearchFocusToken((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const recordRecent = useCallback(
    async (
      name: string,
      itemCount: number,
      handle?: FileSystemDirectoryHandle,
      systemFolder?: SystemFolderId | null
    ) => {
      const id = systemFolder ? `sys:${systemFolder}` : `dir:${name.toLowerCase()}`;
      let handleId: string | undefined;
      if (handle) {
        handleId = id;
        await saveDirectoryHandle(handleId, handle);
      }
      setRecents((prev) => {
        const next: RecentFolder = {
          id,
          name,
          itemCount,
          lastOpenedAt: Date.now(),
          handleId,
          systemFolder: systemFolder ?? undefined,
        };
        return [next, ...prev.filter((r) => r.id !== id)].slice(0, 12);
      });
    },
    []
  );

  const applyLoadedFolder = useCallback(
    async (
      name: string,
      loadedNodes: FileNode[],
      wasTruncated: boolean,
      handle?: FileSystemDirectoryHandle,
      systemFolder?: SystemFolderId | null
    ) => {
      setRootName(name);
      setNodes(loadedNodes);
      setActiveDirHandle(handle ?? null);
      setCurrentPath('');
      setTruncated(wasTruncated);
      setSelectedNodeId(null);
      setCheckedIds(new Set());
      setTab('explorer');

      await recordRecent(name, loadedNodes.length, handle, systemFolder);

      // If user clicked "Link folder" inside ShortcutsView, create that custom shortcut now
      if (pendingLinkLabelRef.current !== null) {
        const customLabel = pendingLinkLabelRef.current.trim() || name;
        pendingLinkLabelRef.current = null;
        const handleId = handle ? `custom:${Date.now()}` : undefined;
        if (handle && handleId) {
          await saveDirectoryHandle(handleId, handle);
        }
        setShortcuts((prev) => [
          ...prev,
          {
            id: `custom-${Date.now()}`,
            label: customLabel,
            target: name,
            type: 'custom',
            pinned: true,
            icon: 'star',
            handleId,
          },
        ]);
        notify(strings.shortcuts_created);
      }
    },
    [notify, recordRecent, strings.shortcuts_created]
  );

  const triggerFolderOpen = useCallback(
    async (options?: {
      systemFolder?: SystemFolderId | null;
      handleId?: string;
      linkLabel?: string;
    }) => {
      if (options?.linkLabel !== undefined) {
        pendingLinkLabelRef.current = options.linkLabel;
      }

      setLoading(true);
      try {
        const savedHandle = options?.handleId
          ? await getDirectoryHandle(options.handleId)
          : null;

        const outcome = await openDirectoryViaPicker(
          options?.systemFolder ?? null,
          savedHandle
        );

        if (outcome.status === 'opened') {
          await applyLoadedFolder(
            outcome.rootName,
            outcome.nodes,
            outcome.truncated,
            outcome.handle,
            options?.systemFolder
          );
          return;
        }
        if (outcome.status === 'cancelled') {
          pendingLinkLabelRef.current = null;
          return;
        }
        if (outcome.status === 'permission_denied') {
          pendingLinkLabelRef.current = null;
          notify(strings.err_permission_denied);
          return;
        }

        // Seamless universal fallback for Safari / Firefox / restricted iframes
        if (folderInputRef.current) {
          folderInputRef.current.value = '';
          folderInputRef.current.click();
        } else {
          pendingLinkLabelRef.current = null;
          notify(strings.no_file_manager);
        }
      } finally {
        setLoading(false);
      }
    },
    [applyLoadedFolder, notify, strings.err_permission_denied, strings.no_file_manager]
  );

  const handleFolderInputChange = useCallback(async () => {
    const fileList = folderInputRef.current?.files;
    if (!fileList || fileList.length === 0) {
      pendingLinkLabelRef.current = null;
      return;
    }
    setLoading(true);
    try {
      const result = buildNodesFromFileList(fileList);
      await applyLoadedFolder(result.rootName, result.nodes, result.truncated);
    } finally {
      setLoading(false);
    }
  }, [applyLoadedFolder]);

  const handleFilesInputChange = useCallback(async () => {
    const fileList = filesInputRef.current?.files;
    if (!fileList || fileList.length === 0) return;
    setLoading(true);
    try {
      const result = buildNodesFromFileList(fileList);
      await applyLoadedFolder(
        fileList.length === 1 ? fileList[0].name : `${fileList.length} files`,
        result.nodes,
        result.truncated
      );
      if (result.nodes.length === 1 && result.nodes[0].kind === 'file') {
        setSelectedNodeId(result.nodes[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [applyLoadedFolder]);

  const handleDropFiles = useCallback(
    async (dataTransfer: DataTransfer) => {
      setLoading(true);
      try {
        const result = await readDroppedItems(dataTransfer);
        if (result.nodes.length === 0) return;
        await applyLoadedFolder(result.rootName, result.nodes, result.truncated);
      } finally {
        setLoading(false);
      }
    },
    [applyLoadedFolder]
  );

  const handleOpenShortcut = useCallback(
    (item: ShortcutItem) => {
      const systemFolder = item.type === 'system' ? allowedSystemFolder(item.target) : null;
      void triggerFolderOpen({
        systemFolder,
        handleId: item.handleId,
      });
    },
    [triggerFolderOpen]
  );

  const handleOpenRecent = useCallback(
    (recent: RecentFolder) => {
      void triggerFolderOpen({
        systemFolder: recent.systemFolder ?? null,
        handleId: recent.handleId,
      });
    },
    [triggerFolderOpen]
  );

  const handlePinCurrent = useCallback(async () => {
    if (!rootName) return;
    const label = currentPath ? currentPath.split('/').pop() ?? rootName : rootName;
    const handleId = activeDirHandle && !currentPath ? `pin:${Date.now()}` : undefined;
    if (activeDirHandle && handleId) {
      await saveDirectoryHandle(handleId, activeDirHandle);
    }
    setShortcuts((prev) => {
      if (prev.some((s) => s.label.toLowerCase() === label.toLowerCase() && s.type === 'custom')) {
        return prev;
      }
      return [
        ...prev,
        {
          id: `custom-${Date.now()}`,
          label,
          target: currentPath ? `${rootName}/${currentPath}` : rootName,
          type: 'custom',
          pinned: true,
          icon: 'star',
          handleId,
        },
      ];
    });
    notify(strings.explorer_pinned_toast);
  }, [activeDirHandle, currentPath, notify, rootName, strings.explorer_pinned_toast]);

  const handleAddShortcut = useCallback(
    (label: string, linkFolder: boolean) => {
      if (linkFolder) {
        void triggerFolderOpen({ linkLabel: label });
        return;
      }
      setShortcuts((prev) => [
        ...prev,
        {
          id: `custom-${Date.now()}`,
          label,
          target: label,
          type: 'custom',
          pinned: true,
          icon: 'folder',
        },
      ]);
      notify(strings.shortcuts_created);
    },
    [notify, strings.shortcuts_created, triggerFolderOpen]
  );

  const handleRenameShortcut = useCallback((id: string, label: string) => {
    setShortcuts((prev) => prev.map((s) => (s.id === id ? { ...s, label } : s)));
  }, []);

  const handleTogglePin = useCallback((id: string) => {
    setShortcuts((prev) => prev.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s)));
  }, []);

  const handleDeleteShortcut = useCallback(
    (id: string) => {
      const target = shortcuts.find((s) => s.id === id);
      if (target?.handleId) {
        void deleteDirectoryHandle(target.handleId);
      }
      setShortcuts((prev) => prev.filter((s) => s.id !== id));
      notify(strings.shortcuts_deleted);
    },
    [notify, shortcuts, strings.shortcuts_deleted]
  );

  const handleZipNodes = useCallback(
    async (targetNodes: FileNode[], archiveName: string) => {
      if (targetNodes.length === 0) {
        notify(strings.err_empty_selection);
        return;
      }
      setZipProgress(0);
      try {
        const res = await exportNodesAsZip(targetNodes, archiveName, (pct) => setZipProgress(pct));
        if (!res.ok) {
          notify(strings.err_zip_failed);
        }
      } catch {
        notify(strings.err_zip_failed);
      } finally {
        setZipProgress(null);
      }
    },
    [notify, strings.err_empty_selection, strings.err_zip_failed]
  );

  const handleShareApp = useCallback(async () => {
    const res = await shareAppUrl(APP_NAME, strings.home_subtitle);
    if (res === 'shared') notify(strings.preview_shared);
    else if (res === 'copied') notify(strings.preview_copied);
  }, [notify, strings.home_subtitle, strings.preview_copied, strings.preview_shared]);

  const handleToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback((ids: string[]) => {
    setCheckedIds(new Set(ids));
  }, []);

  const handleClearChecks = useCallback(() => {
    setCheckedIds(new Set());
  }, []);

  const handleSortChange = useCallback((sortField: SortField, sortDirection: SortDirection) => {
    setPrefs((prev) => ({ ...prev, sortField, sortDirection }));
  }, []);

  const handleFilterChange = useCallback((activeFilter: FilterCategory) => {
    setPrefs((prev) => ({ ...prev, activeFilter }));
  }, []);

  const handleViewModeChange = useCallback((viewMode: ViewMode) => {
    setPrefs((prev) => ({ ...prev, viewMode }));
  }, []);

  const handleSelectLocale = useCallback((locale: string) => {
    setPrefs((prev) => ({ ...prev, locale }));
  }, []);

  const handleAutoDetectLocale = useCallback(() => {
    setPrefs((prev) => ({ ...prev, locale: resolveLocale() }));
  }, []);

  const folderInputProps: DirectoryInputProps = {
    type: 'file',
    multiple: true,
    webkitdirectory: '',
    directory: '',
    className: 'hidden',
    'aria-hidden': true,
    tabIndex: -1,
    onChange: () => void handleFolderInputChange(),
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--background)] text-[var(--foreground)]">
      {/* Hidden universal file pickers */}
      <input ref={folderInputRef} {...folderInputProps} />
      <input
        ref={filesInputRef}
        type="file"
        multiple
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={() => void handleFilesInputChange()}
      />

      {/* Top navigation bar — 3 zones */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[var(--border-subtle)] bg-[var(--background)]/95 px-4 backdrop-blur-sm sm:px-6">
        <button
          type="button"
          onClick={() => setTab('home')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-base font-semibold tracking-tight text-[var(--foreground)]"
        >
          {APP_NAME}
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {(
            [
              { id: 'home', label: strings.nav_home },
              { id: 'explorer', label: strings.nav_explorer },
              { id: 'shortcuts', label: strings.nav_shortcuts },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`ui-press cursor-pointer whitespace-nowrap shrink-0 py-1 text-sm font-medium ${
                  active
                    ? 'text-[var(--foreground)] underline decoration-[var(--primary)] underline-offset-8'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            aria-label={strings.about_label}
            title={strings.about_label}
            className="ui-press flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => void triggerFolderOpen()}
            className="ui-press inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--primary-foreground)] hover:opacity-90"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{strings.action_open_folder}</span>
          </button>
        </div>
      </header>

      {/* Main layout shell */}
      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-[240px] shrink-0 flex-col border-e border-[var(--border-subtle)] bg-[var(--background)] px-3 py-5 lg:flex">
          <div className="flex-1 space-y-6 overflow-y-auto">
            <div>
              <h2 className="px-2.5 text-xs font-medium text-[var(--subtle)]">
                {strings.home_quick_access}
              </h2>
              <ul className="mt-2 space-y-0.5">
                {pinnedShortcuts.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenShortcut(item)}
                      className="ui-press flex min-h-[36px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                    >
                      <ShortcutGlyph icon={item.icon} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {recents.length > 0 && (
              <div>
                <h2 className="px-2.5 text-xs font-medium text-[var(--subtle)]">
                  {strings.home_recent_folders}
                </h2>
                <ul className="mt-2 space-y-0.5">
                  {recents.slice(0, 5).map((recent) => (
                    <li key={recent.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenRecent(recent)}
                        className="ui-press flex min-h-[36px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                      >
                        <span className="truncate">{recent.name}</span>
                        <span className="shrink-0 font-mono text-[11px] text-[var(--subtle)] tabular-nums">
                          {recent.itemCount}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => setLangModalOpen(true)}
              className="ui-press flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
            >
              <span className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                <span>{strings.nav_language}</span>
              </span>
              <span className="font-mono text-[11px] uppercase text-[var(--muted)]">
                {prefs.locale}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareApp()}
              className="ui-press flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
            >
              <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{strings.preview_share}</span>
            </button>

            <PWAInstallButton strings={strings} />
          </div>
        </aside>

        {/* Active workspace */}
        <main className="flex min-w-0 flex-1 flex-col">
          {tab === 'home' && (
            <HomeView
              locale={prefs.locale}
              strings={strings}
              shortcuts={shortcuts}
              recents={recents}
              onOpenStorage={() => void triggerFolderOpen()}
              onOpenFiles={() => {
                if (filesInputRef.current) {
                  filesInputRef.current.value = '';
                  filesInputRef.current.click();
                }
              }}
              onOpenShortcut={handleOpenShortcut}
              onOpenRecent={handleOpenRecent}
              onDropFiles={(dt) => void handleDropFiles(dt)}
              onManageShortcuts={() => setTab('shortcuts')}
            />
          )}

          {tab === 'explorer' && (
            <div className="flex min-h-0 flex-1">
              <ExplorerView
                rootName={rootName}
                nodes={nodes}
                currentPath={currentPath}
                loading={loading}
                truncated={truncated}
                locale={prefs.locale}
                strings={strings}
                filter={prefs.activeFilter}
                sortField={prefs.sortField}
                sortDirection={prefs.sortDirection}
                viewMode={prefs.viewMode}
                selectedNodeId={selectedNodeId}
                checkedIds={checkedIds}
                zipProgress={zipProgress}
                searchFocusToken={searchFocusToken}
                onNavigatePath={(path) => {
                  setCurrentPath(path);
                  setSelectedNodeId(null);
                  setCheckedIds(new Set());
                }}
                onFilterChange={handleFilterChange}
                onSortChange={handleSortChange}
                onViewModeChange={handleViewModeChange}
                onSelectFile={(node) => setSelectedNodeId(node.id)}
                onToggleCheck={handleToggleCheck}
                onSelectAll={handleSelectAll}
                onClearChecks={handleClearChecks}
                onOpenFolder={() => void triggerFolderOpen()}
                onDropFiles={(dt) => void handleDropFiles(dt)}
                onZipNodes={(targetNodes, archiveName) =>
                  void handleZipNodes(targetNodes, archiveName)
                }
                onPinCurrent={() => void handlePinCurrent()}
              />

              <PreviewPanel
                node={selectedNode}
                locale={prefs.locale}
                strings={strings}
                onClose={() => setSelectedNodeId(null)}
                onNotify={notify}
                onZipSingle={(node) =>
                  void handleZipNodes([node], `${node.name}.zip`)
                }
              />
            </div>
          )}

          {tab === 'shortcuts' && (
            <ShortcutsView
              strings={strings}
              shortcuts={shortcuts}
              onOpenShortcut={handleOpenShortcut}
              onAddShortcut={handleAddShortcut}
              onRenameShortcut={handleRenameShortcut}
              onTogglePin={handleTogglePin}
              onDeleteShortcut={handleDeleteShortcut}
            />
          )}

          {/* Mobile inline PWA install / language bar inside home view (above bottom tabs) */}
          {tab === 'home' && (
            <div className="mx-auto flex w-full max-w-4xl items-center justify-center gap-2 px-5 pb-24 md:hidden">
              <PWAInstallButton strings={strings} compact />
              <button
                type="button"
                onClick={() => void handleShareApp()}
                className="ui-press inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{strings.preview_share}</span>
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Mobile bottom tab navigation (<= 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--background)]/95 pb-safe backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setTab('home')}
          className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            tab === 'home' ? 'text-[var(--foreground)]' : 'text-[var(--subtle)]'
          }`}
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">{strings.nav_home}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('explorer')}
          className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            tab === 'explorer' ? 'text-[var(--foreground)]' : 'text-[var(--subtle)]'
          }`}
        >
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">{strings.nav_explorer}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('shortcuts')}
          className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            tab === 'shortcuts' ? 'text-[var(--foreground)]' : 'text-[var(--subtle)]'
          }`}
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">{strings.nav_shortcuts}</span>
        </button>
        <button
          type="button"
          onClick={() => setLangModalOpen(true)}
          className="flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-medium text-[var(--subtle)]"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span className="truncate font-mono uppercase">{prefs.locale}</span>
        </button>
      </nav>

      {/* Modals & ambient indicators */}
      <LanguagePickerModal
        open={langModalOpen}
        currentLocale={prefs.locale}
        strings={strings}
        onSelect={handleSelectLocale}
        onAutoDetect={handleAutoDetectLocale}
        onClose={() => setLangModalOpen(false)}
      />

      <AboutModal
        open={aboutOpen}
        strings={strings}
        onClose={() => setAboutOpen(false)}
      />

      <OfflineIndicator label={strings.offline_notice} />
      <Toast message={toastMessage} onDismiss={dismissToast} />
    </div>
  );
}
