export const APP_NAME = 'FOLDA';
export const APP_VERSION = '2.0.0';
export const AUTHOR_NAME = 'Bienvenu';

export const SYSTEM_FOLDERS = ['Download', 'Documents', 'DCIM', 'Android/data'] as const;
export type SystemFolderId = (typeof SYSTEM_FOLDERS)[number];

export type FileCategory = 'image' | 'document' | 'media' | 'code' | 'archive' | 'other';
export type FilterCategory = 'all' | FileCategory;
export type SortField = 'name' | 'size' | 'date' | 'type';
export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'list' | 'grid';
export type AppTab = 'home' | 'explorer' | 'shortcuts';

export interface FileNode {
  id: string;
  name: string;
  path: string; // Relative path using '/' separators
  parentPath: string; // '' for root
  kind: 'file' | 'directory';
  size: number;
  lastModified: number;
  mimeType: string;
  category: FileCategory;
  file?: File;
  handle?: FileSystemFileHandle;
  dirHandle?: FileSystemDirectoryHandle;
}

export interface ShortcutItem {
  id: string;
  label: string;
  target: string; // System folder name or custom handle/folder label
  type: 'system' | 'custom';
  pinned: boolean;
  icon: 'download' | 'documents' | 'dcim' | 'data' | 'folder' | 'star';
  handleId?: string;
}

export interface RecentFolder {
  id: string;
  name: string;
  itemCount: number;
  lastOpenedAt: number;
  handleId?: string;
  systemFolder?: SystemFolderId;
}

export interface UserPreferences {
  locale: string;
  sortField: SortField;
  sortDirection: SortDirection;
  viewMode: ViewMode;
  activeFilter: FilterCategory;
}
