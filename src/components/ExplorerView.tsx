import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ChevronRight,
  Clock,
  File as FileIcon,
  FileArchive,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  Grid2x2,
  Image as ImageIcon,
  List,
  Music,
  Pin,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { formatBytes, formatDate } from '../lib/fileGateway';
import { formatMessage, type FoldaStrings } from '../lib/i18n';
import {
  buildSearchIndex,
  clearRecentSearches,
  getHighlightParts,
  loadRecentSearches,
  runIndexedSearch,
  saveRecentSearch,
  type DateFilter,
  type SearchScope,
  type SizeFilter,
} from '../lib/search';
import type {
  FileCategory,
  FileNode,
  FilterCategory,
  SortDirection,
  SortField,
  ViewMode,
} from '../types/folda';

interface ExplorerViewProps {
  rootName: string | null;
  nodes: FileNode[];
  currentPath: string;
  loading: boolean;
  truncated: boolean;
  locale: string;
  strings: FoldaStrings;
  filter: FilterCategory;
  sortField: SortField;
  sortDirection: SortDirection;
  viewMode: ViewMode;
  selectedNodeId: string | null;
  checkedIds: Set<string>;
  zipProgress: number | null;
  searchFocusToken?: number;
  onNavigatePath: (path: string) => void;
  onFilterChange: (filter: FilterCategory) => void;
  onSortChange: (field: SortField, dir: SortDirection) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onSelectFile: (node: FileNode) => void;
  onToggleCheck: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
  onClearChecks: () => void;
  onOpenFolder: () => void;
  onDropFiles: (dataTransfer: DataTransfer) => void;
  onZipNodes: (nodes: FileNode[], archiveName: string) => void;
  onPinCurrent: () => void;
}

function CategoryIcon({ category, className }: { category: FileCategory; className?: string }) {
  switch (category) {
    case 'image':
      return <ImageIcon className={className} aria-hidden="true" />;
    case 'document':
      return <FileText className={className} aria-hidden="true" />;
    case 'media':
      return <Music className={className} aria-hidden="true" />;
    case 'code':
      return <FileCode2 className={className} aria-hidden="true" />;
    case 'archive':
      return <FileArchive className={className} aria-hidden="true" />;
    default:
      return <FileIcon className={className} aria-hidden="true" />;
  }
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = useMemo(() => getHighlightParts(text, query), [text, query]);
  if (parts.length === 1 && !parts[0].match) return <>{text}</>;
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="rounded-[3px] bg-[var(--primary)]/20 px-0.5 text-[var(--foreground)]"
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  );
}

const QUICK_OPERATOR_EXAMPLES = ['ext:pdf', 'type:image', '>5mb', '<500kb'];

export function ExplorerView({
  rootName,
  nodes,
  currentPath,
  loading,
  truncated,
  locale,
  strings,
  filter,
  sortField,
  sortDirection,
  viewMode,
  selectedNodeId,
  checkedIds,
  zipProgress,
  searchFocusToken,
  onNavigatePath,
  onFilterChange,
  onSortChange,
  onViewModeChange,
  onSelectFile,
  onToggleCheck,
  onSelectAll,
  onClearChecks,
  onOpenFolder,
  onDropFiles,
  onZipNodes,
  onPinCurrent,
}: ExplorerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('any');
  const [dateFilter, setDateFilter] = useState<DateFilter>('any');
  const [selectedExts, setSelectedExts] = useState<string[]>([]);
  const [scope, setScope] = useState<SearchScope>('current');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [activeResultIndex, setActiveResultIndex] = useState<number>(-1);
  const [dragging, setDragging] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Build search index once per folder load
  const searchIndex = useMemo(() => buildSearchIndex(nodes), [nodes]);

  // Focus search when triggered via Cmd/Ctrl+K from App shell
  useEffect(() => {
    if (searchFocusToken && searchFocusToken > 0) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 20);
    }
  }, [searchFocusToken]);

  // '/' shortcut focuses search bar when not already typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !isTyping && rootName) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) {
          setSearchQuery('');
        } else {
          searchInputRef.current?.blur();
          setSearchFocused(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rootName, searchQuery]);

  // Close recent searches popover on outside click
  useEffect(() => {
    if (!searchFocused) return;
    const onMouseDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, [searchFocused]);

  const { results: visibleNodes, facets } = useMemo(
    () =>
      runIndexedSearch(
        searchIndex,
        currentPath,
        {
          query: deferredQuery,
          category: filter,
          size: sizeFilter,
          date: dateFilter,
          extensions: selectedExts,
          scope,
          sortField,
          sortDirection,
        },
        locale
      ),
    [
      searchIndex,
      currentPath,
      deferredQuery,
      filter,
      sizeFilter,
      dateFilter,
      selectedExts,
      scope,
      sortField,
      sortDirection,
      locale,
    ]
  );

  useEffect(() => {
    setActiveResultIndex(-1);
  }, [deferredQuery, filter, sizeFilter, dateFilter, selectedExts, scope, currentPath]);

  const filterTabs: { id: FilterCategory; label: string }[] = [
    { id: 'all', label: strings.explorer_filter_all },
    { id: 'image', label: strings.explorer_filter_image },
    { id: 'document', label: strings.explorer_filter_document },
    { id: 'media', label: strings.explorer_filter_media },
    { id: 'code', label: strings.explorer_filter_code },
    { id: 'archive', label: strings.explorer_filter_archive },
    { id: 'other', label: strings.explorer_filter_other },
  ];

  const sizeOptions: { id: SizeFilter; label: string }[] = [
    { id: 'any', label: strings.explorer_size_any },
    { id: 'small', label: strings.explorer_size_small },
    { id: 'medium', label: strings.explorer_size_medium },
    { id: 'large', label: strings.explorer_size_large },
    { id: 'huge', label: strings.explorer_size_huge },
  ];

  const dateOptions: { id: DateFilter; label: string }[] = [
    { id: 'any', label: strings.explorer_date_any },
    { id: 'today', label: strings.explorer_date_today },
    { id: 'week', label: strings.explorer_date_week },
    { id: 'month', label: strings.explorer_date_month },
    { id: 'year', label: strings.explorer_date_year },
  ];

  const advancedFilterCount =
    (sizeFilter !== 'any' ? 1 : 0) +
    (dateFilter !== 'any' ? 1 : 0) +
    (scope === 'recursive' ? 1 : 0) +
    selectedExts.length;

  const hasAnyFilter =
    searchQuery.trim().length > 0 || filter !== 'all' || advancedFilterCount > 0;

  const isDeepSearch =
    scope === 'recursive' ||
    deferredQuery.trim().length > 0 ||
    filter !== 'all' ||
    sizeFilter !== 'any' ||
    dateFilter !== 'any' ||
    selectedExts.length > 0;

  const breadcrumbs = useMemo(() => {
    if (!currentPath) return [];
    const parts = currentPath.split('/').filter(Boolean);
    return parts.map((part, idx) => ({
      label: part,
      path: parts.slice(0, idx + 1).join('/'),
    }));
  }, [currentPath]);

  const visibleFileIds = useMemo(
    () => visibleNodes.filter((n) => n.kind === 'file').map((n) => n.id),
    [visibleNodes]
  );

  const selectedFilesForZip = useMemo(() => {
    if (checkedIds.size > 0) {
      return nodes.filter((n) => n.kind === 'file' && checkedIds.has(n.id));
    }
    return visibleNodes.filter((n) => n.kind === 'file');
  }, [checkedIds, nodes, visibleNodes]);

  const toggleExtension = (ext: string) => {
    setSelectedExts((prev) =>
      prev.includes(ext) ? prev.filter((item) => item !== ext) : [...prev, ext]
    );
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    onFilterChange('all');
    setSizeFilter('any');
    setDateFilter('any');
    setSelectedExts([]);
    setScope('current');
  };

  const applyRecentSearch = (term: string) => {
    setSearchQuery(term);
    setRecentSearches(saveRecentSearch(term));
    setSearchFocused(false);
    searchInputRef.current?.focus();
  };

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      onSortChange(field, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(field, field === 'date' || field === 'size' ? 'desc' : 'asc');
    }
  };

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (visibleNodes.length === 0) return;
      e.preventDefault();
      setActiveResultIndex((prev) => Math.min(prev + 1, visibleNodes.length - 1));
    } else if (e.key === 'ArrowUp') {
      if (visibleNodes.length === 0) return;
      e.preventDefault();
      setActiveResultIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      if (searchQuery.trim()) {
        setRecentSearches(saveRecentSearch(searchQuery));
      }
      setSearchFocused(false);
      if (activeResultIndex >= 0 && visibleNodes[activeResultIndex]) {
        e.preventDefault();
        const item = visibleNodes[activeResultIndex];
        if (item.kind === 'directory') onNavigatePath(item.path);
        else onSelectFile(item);
      }
    }
  };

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

  if (loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-20">
        <div className="w-full max-w-md space-y-3">
          <p className="text-center text-sm text-[var(--muted)]">{strings.explorer_loading}</p>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] opacity-60"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!rootName) {
    return (
      <div
        className={`mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center ${
          dragging ? 'bg-[var(--surface)]' : ''
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]">
          <FolderOpen className="h-5 w-5 text-[var(--muted)]" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-[var(--foreground)]">
          {strings.explorer_empty_title}
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
          {strings.explorer_empty_sub}
        </p>
        <button
          type="button"
          onClick={onOpenFolder}
          className="ui-press mt-6 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:opacity-90"
        >
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
          <span>{strings.action_open_folder}</span>
        </button>
      </div>
    );
  }

  const archiveLabel =
    checkedIds.size > 0
      ? `${rootName}-selection.zip`
      : `${currentPath ? currentPath.split('/').pop() : rootName}.zip`;

  return (
    <div
      className={`flex min-w-0 flex-1 flex-col ${dragging ? 'bg-[var(--surface)]/40' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Breadcrumb & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 overflow-x-auto text-sm">
          <button
            type="button"
            onClick={() => onNavigatePath('')}
            className={`ui-press shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${
              currentPath === ''
                ? 'text-[var(--foreground)]'
                : 'text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]'
            }`}
          >
            {rootName || strings.explorer_root}
          </button>
          {breadcrumbs.map((crumb, idx) => (
            <span key={crumb.path} className="flex shrink-0 items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5 text-[var(--subtle)] rtl:rotate-180" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onNavigatePath(crumb.path)}
                className={`ui-press cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${
                  idx === breadcrumbs.length - 1
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]'
                }`}
              >
                {crumb.label}
              </button>
            </span>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onPinCurrent}
            className="ui-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
          >
            <Pin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{strings.explorer_pin_current}</span>
          </button>
          <button
            type="button"
            disabled={zipProgress !== null || selectedFilesForZip.length === 0}
            onClick={() => onZipNodes(selectedFilesForZip, archiveLabel)}
            className="ui-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {zipProgress !== null
                ? formatMessage(strings.explorer_zip_progress, zipProgress)
                : checkedIds.size > 0
                  ? `${strings.explorer_zip_selected} (${checkedIds.size})`
                  : strings.explorer_zip_folder}
            </span>
          </button>
        </div>
      </div>

      {/* Search, filter & sort toolbar */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search input + quick suggestions popover */}
          <div ref={searchBoxRef} className="relative min-w-[210px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={strings.explorer_search_placeholder}
              className="min-h-[42px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] py-2 pr-14 pl-9 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle)] focus:border-[var(--border-strong)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label={strings.explorer_reset_filters}
                className="ui-press absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--subtle)] sm:inline-block">
                /
              </kbd>
            )}

            {/* Quick suggestions popover when focused & empty */}
            {searchFocused && !searchQuery && (
              <div className="animate-sheet-up absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-xl">
                {recentSearches.length > 0 && (
                  <div className="mb-3 border-b border-[var(--border-subtle)] pb-2.5">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-[11px] font-medium text-[var(--subtle)]">
                        {strings.explorer_recent_searches}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearRecentSearches();
                          setRecentSearches([]);
                        }}
                        className="cursor-pointer text-[11px] text-[var(--subtle)] hover:text-[var(--foreground)]"
                      >
                        {strings.explorer_clear_recent}
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => applyRecentSearch(term)}
                          className="ui-press inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--background)] px-2.5 py-1 text-xs text-[var(--foreground)] hover:border-[var(--border-strong)]"
                        >
                          <Clock className="h-3 w-3 text-[var(--subtle)]" aria-hidden="true" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="px-1 text-[11px] text-[var(--subtle)]">
                  {strings.explorer_syntax_hint}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_OPERATOR_EXAMPLES.map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => applyRecentSearch(op)}
                      className="ui-press cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--muted)] hover:border-[var(--border-strong)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            className={`ui-press inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium ${
              filtersOpen || advancedFilterCount > 0
                ? 'border-[var(--border-strong)] bg-[var(--surface-hover)] text-[var(--foreground)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{strings.explorer_filters_toggle}</span>
            {advancedFilterCount > 0 ? (
              <span className="font-mono text-[11px] tabular-nums">({advancedFilterCount})</span>
            ) : null}
          </button>

          <select
            aria-label={strings.col_type}
            value={sortField}
            onChange={(e) => handleSortClick(e.target.value as SortField)}
            className="min-h-[42px] cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="name">{strings.explorer_sort_name}</option>
            <option value="size">{strings.explorer_sort_size}</option>
            <option value="date">{strings.explorer_sort_date}</option>
            <option value="type">{strings.explorer_sort_type}</option>
          </select>

          <button
            type="button"
            onClick={() => onSortChange(sortField, sortDirection === 'asc' ? 'desc' : 'asc')}
            aria-label={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
            className="ui-press flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
          >
            {sortDirection === 'asc' ? (
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <div className="flex shrink-0 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label={strings.explorer_view_list}
              className={`ui-press flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-md ${
                viewMode === 'list'
                  ? 'bg-[var(--surface-hover)] text-[var(--foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label={strings.explorer_view_grid}
              className={`ui-press flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-md ${
                viewMode === 'grid'
                  ? 'bg-[var(--surface-hover)] text-[var(--foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Grid2x2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible high-precision filters panel */}
        {filtersOpen && (
          <div className="grid gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Size range */}
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">
                {strings.explorer_filter_size}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sizeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSizeFilter(opt.id)}
                    className={`ui-press min-h-[32px] cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium ${
                      sizeFilter === opt.id
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'border-[var(--border-subtle)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modified date */}
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">
                {strings.explorer_filter_date}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {dateOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDateFilter(opt.id)}
                    className={`ui-press min-h-[32px] cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      dateFilter === opt.id
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'border-[var(--border-subtle)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scope */}
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">
                {strings.explorer_filter_scope}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'current', label: strings.explorer_scope_current },
                    { id: 'recursive', label: strings.explorer_scope_recursive },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`ui-press min-h-[32px] cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      scope === opt.id
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'border-[var(--border-subtle)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic extensions found in current folder */}
            {facets.extensions.length > 0 && (
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-xs font-medium text-[var(--muted)]">
                  {strings.explorer_filter_extensions}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {facets.extensions.map(({ ext, count }) => {
                    const active = selectedExts.includes(ext);
                    return (
                      <button
                        key={ext}
                        type="button"
                        onClick={() => toggleExtension(ext)}
                        className={`ui-press inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] font-medium text-[var(--primary-foreground)]'
                            : 'border-[var(--border-subtle)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]'
                        }`}
                      >
                        <span>.{ext}</span>
                        <span className="tabular-nums opacity-70">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category segmented controls with live facet counts */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              const count = facets.categories[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`ui-press inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`font-mono text-[11px] tabular-nums ${active ? 'opacity-75' : 'text-[var(--subtle)]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-3 font-mono text-xs text-[var(--muted)] tabular-nums">
            <span>
              {formatMessage(strings.explorer_results_summary, visibleNodes.length)}
              {facets.totalBytes > 0 ? ` · ${formatBytes(facets.totalBytes)}` : ''}
            </span>
            {hasAnyFilter ? (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ui-press cursor-pointer whitespace-nowrap font-sans font-medium text-[var(--foreground)] hover:underline"
              >
                {strings.explorer_reset_filters}
              </button>
            ) : null}
            {visibleFileIds.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  const allSelected = visibleFileIds.every((id) => checkedIds.has(id));
                  if (allSelected) onClearChecks();
                  else onSelectAll(visibleFileIds);
                }}
                className="ui-press cursor-pointer whitespace-nowrap font-sans font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {checkedIds.size > 0 && visibleFileIds.every((id) => checkedIds.has(id))
                  ? strings.explorer_clear_selection
                  : strings.explorer_select_all}
              </button>
            ) : null}
          </div>
        </div>

        {/* Active removable extension filter summary */}
        {selectedExts.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedExts.map((ext) => (
              <button
                key={ext}
                type="button"
                onClick={() => toggleExtension(ext)}
                className="ui-press inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
              >
                <span>.{ext}</span>
                <X className="h-3 w-3 text-[var(--muted)]" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {truncated ? (
          <p className="text-xs text-[var(--subtle)]">{strings.explorer_truncated_note}</p>
        ) : null}
      </div>

      {/* File listing */}
      <div className="flex-1 overflow-y-auto px-4 py-3 pb-24 sm:px-6 md:pb-6">
        {visibleNodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-[var(--muted)]">{strings.explorer_no_results}</p>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ui-press mt-4 min-h-[40px] cursor-pointer rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                {strings.explorer_reset_filters}
              </button>
            )}
          </div>
        ) : viewMode === 'list' ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-start">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted)]">
                  <th className="w-10 py-2.5 pe-2 text-start font-medium" aria-label="Select" />
                  <th className="py-2.5 pe-4 text-start font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortClick('name')}
                      className="cursor-pointer hover:text-[var(--foreground)]"
                    >
                      {strings.col_name}
                    </button>
                  </th>
                  <th className="hidden w-28 py-2.5 pe-4 text-start font-medium sm:table-cell">
                    {strings.col_type}
                  </th>
                  <th className="w-24 py-2.5 pe-4 text-end font-medium">
                    <button
                      type="button"
                      onClick={() => handleSortClick('size')}
                      className="cursor-pointer hover:text-[var(--foreground)]"
                    >
                      {strings.col_size}
                    </button>
                  </th>
                  <th className="hidden w-32 py-2.5 text-end font-medium md:table-cell">
                    <button
                      type="button"
                      onClick={() => handleSortClick('date')}
                      className="cursor-pointer hover:text-[var(--foreground)]"
                    >
                      {strings.col_modified}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {visibleNodes.map((node, index) => {
                  const isDir = node.kind === 'directory';
                  const isSelected = selectedNodeId === node.id;
                  const isKeyboardActive = activeResultIndex === index;
                  const isChecked = checkedIds.has(node.id);
                  return (
                    <tr
                      key={node.id}
                      className={`group transition-colors ${
                        isSelected || isKeyboardActive
                          ? 'bg-[var(--surface-hover)]'
                          : 'hover:bg-[var(--surface)]'
                      }`}
                    >
                      <td className="py-1.5 pe-2">
                        {isDir ? (
                          <span className="inline-block h-9 w-9" aria-hidden="true" />
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleCheck(node.id)}
                            aria-label={`Select ${node.name}`}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--subtle)] hover:text-[var(--foreground)]"
                          >
                            {isChecked ? (
                              <CheckSquare className="h-4 w-4 text-[var(--primary)]" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </td>
                      <td className="py-1.5 pe-4">
                        <button
                          type="button"
                          onClick={() =>
                            isDir ? onNavigatePath(node.path) : onSelectFile(node)
                          }
                          className="flex min-h-[36px] w-full cursor-pointer items-center gap-3 text-start"
                        >
                          {isDir ? (
                            <Folder className="h-4 w-4 shrink-0 text-[var(--foreground)]" aria-hidden="true" />
                          ) : (
                            <CategoryIcon
                              category={node.category}
                              className="h-4 w-4 shrink-0 text-[var(--muted)]"
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-[var(--foreground)]">
                              <HighlightedText text={node.name} query={deferredQuery} />
                            </span>
                            {isDeepSearch && node.parentPath ? (
                              <span className="block truncate font-mono text-[11px] text-[var(--subtle)]">
                                {node.parentPath}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      </td>
                      <td className="hidden py-1.5 pe-4 text-xs text-[var(--muted)] sm:table-cell">
                        {isDir ? '—' : node.category}
                      </td>
                      <td className="py-1.5 pe-4 text-end font-mono text-xs text-[var(--muted)] tabular-nums">
                        {isDir ? '—' : formatBytes(node.size)}
                      </td>
                      <td className="hidden py-1.5 text-end font-mono text-xs text-[var(--muted)] tabular-nums md:table-cell">
                        {isDir ? '—' : formatDate(node.lastModified, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visibleNodes.map((node, index) => {
              const isDir = node.kind === 'directory';
              const isSelected = selectedNodeId === node.id;
              const isKeyboardActive = activeResultIndex === index;
              const isChecked = checkedIds.has(node.id);
              return (
                <div
                  key={node.id}
                  className={`flex flex-col rounded-xl border p-3.5 transition-colors ${
                    isSelected || isKeyboardActive
                      ? 'border-[var(--border-strong)] bg-[var(--surface-hover)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => (isDir ? onNavigatePath(node.path) : onSelectFile(node))}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--background)]"
                      aria-label={node.name}
                    >
                      {isDir ? (
                        <Folder className="h-4 w-4 text-[var(--foreground)]" />
                      ) : (
                        <CategoryIcon category={node.category} className="h-4 w-4 text-[var(--muted)]" />
                      )}
                    </button>
                    {!isDir ? (
                      <button
                        type="button"
                        onClick={() => onToggleCheck(node.id)}
                        aria-label={`Select ${node.name}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--subtle)] hover:text-[var(--foreground)]"
                      >
                        {isChecked ? (
                          <CheckSquare className="h-4 w-4 text-[var(--primary)]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => (isDir ? onNavigatePath(node.path) : onSelectFile(node))}
                    className="mt-4 flex min-w-0 cursor-pointer flex-col items-start text-start"
                  >
                    <span className="w-full truncate text-sm font-medium text-[var(--foreground)]">
                      <HighlightedText text={node.name} query={deferredQuery} />
                    </span>
                    <span className="mt-1 font-mono text-xs text-[var(--muted)] tabular-nums">
                      {isDir ? 'Folder' : formatBytes(node.size)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
