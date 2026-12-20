import { SYSTEM_FOLDERS, type FileCategory, type FileNode, type SystemFolderId } from '../types/folda';

export const MAX_INDEXED_ITEMS = 3000;

const START_IN_MAP: Partial<Record<SystemFolderId, 'downloads' | 'documents' | 'pictures'>> = {
  Download: 'downloads',
  Documents: 'documents',
  DCIM: 'pictures',
};

const EXT_CATEGORY: Record<string, FileCategory> = {
  // Images
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  gif: 'image',
  svg: 'image',
  bmp: 'image',
  avif: 'image',
  heic: 'image',
  ico: 'image',
  // Documents
  pdf: 'document',
  doc: 'document',
  docx: 'document',
  odt: 'document',
  rtf: 'document',
  txt: 'document',
  md: 'document',
  csv: 'document',
  xls: 'document',
  xlsx: 'document',
  ppt: 'document',
  pptx: 'document',
  epub: 'document',
  // Media
  mp3: 'media',
  wav: 'media',
  ogg: 'media',
  flac: 'media',
  m4a: 'media',
  aac: 'media',
  mp4: 'media',
  webm: 'media',
  mov: 'media',
  mkv: 'media',
  avi: 'media',
  // Code & data
  js: 'code',
  mjs: 'code',
  ts: 'code',
  tsx: 'code',
  jsx: 'code',
  json: 'code',
  html: 'code',
  htm: 'code',
  css: 'code',
  scss: 'code',
  xml: 'code',
  yaml: 'code',
  yml: 'code',
  toml: 'code',
  py: 'code',
  java: 'code',
  kt: 'code',
  c: 'code',
  cpp: 'code',
  h: 'code',
  rs: 'code',
  go: 'code',
  sh: 'code',
  sql: 'code',
  log: 'code',
  ini: 'code',
  env: 'code',
  // Archives
  zip: 'archive',
  tar: 'archive',
  gz: 'archive',
  tgz: 'archive',
  rar: 'archive',
  '7z': 'archive',
  apk: 'archive',
};

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'csv', 'xml', 'yaml', 'yml', 'toml', 'ini', 'log', 'env',
  'js', 'mjs', 'ts', 'tsx', 'jsx', 'html', 'htm', 'css', 'scss',
  'py', 'java', 'kt', 'c', 'cpp', 'h', 'rs', 'go', 'sh', 'sql', 'svg',
]);

export function allowedSystemFolder(value: string | null | undefined): SystemFolderId | null {
  if (!value) return null;
  return (SYSTEM_FOLDERS as readonly string[]).includes(value) ? (value as SystemFolderId) : null;
}

export function getExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot <= 0 || dot === filename.length - 1) return '';
  return filename.slice(dot + 1).toLowerCase();
}

export function classifyFile(name: string, mimeType = ''): FileCategory {
  const ext = getExtension(name);
  if (ext && EXT_CATEGORY[ext]) return EXT_CATEGORY[ext];
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/') || mimeType.startsWith('video/')) return 'media';
  if (mimeType === 'application/pdf' || mimeType.startsWith('text/')) return 'document';
  return 'other';
}

export function getPreviewKind(node: FileNode): 'image' | 'pdf' | 'audio' | 'video' | 'text' | 'none' {
  const ext = getExtension(node.name);
  const mime = node.mimeType.toLowerCase();

  if (mime.startsWith('image/') && ext !== 'heic') return 'image';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'svg', 'ico'].includes(ext)) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'].includes(ext)) return 'audio';
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'mkv'].includes(ext)) return 'video';
  if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || TEXT_EXTENSIONS.has(ext)) {
    return 'text';
  }
  return 'none';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exp;
  return `${exp === 0 ? Math.round(value) : value.toFixed(value >= 100 ? 0 : 1)} ${units[exp]}`;
}

export function formatDate(timestamp: number, locale: string): string {
  if (!timestamp) return '—';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}

export async function getFileFromNode(node: FileNode): Promise<File | null> {
  if (node.file) return node.file;
  if (node.handle) {
    try {
      return await node.handle.getFile();
    } catch {
      return null;
    }
  }
  return null;
}

export type OpenDirectoryOutcome =
  | { status: 'opened'; rootName: string; nodes: FileNode[]; handle?: FileSystemDirectoryHandle; truncated: boolean }
  | { status: 'cancelled' }
  | { status: 'fallback_needed' }
  | { status: 'permission_denied' };

interface PermissionHandle extends FileSystemDirectoryHandle {
  queryPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>;
}

interface IterableDirectoryHandle extends FileSystemDirectoryHandle {
  entries?: () => AsyncIterable<[string, FileSystemHandle]>;
}

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

export async function openDirectoryViaPicker(
  systemFolder?: SystemFolderId | null,
  savedHandle?: FileSystemDirectoryHandle | null
): Promise<OpenDirectoryOutcome> {
  try {
    let dirHandle: FileSystemDirectoryHandle | null = null;

    if (savedHandle) {
      const permHandle = savedHandle as PermissionHandle;
      const current = permHandle.queryPermission ? await permHandle.queryPermission({ mode: 'read' }) : 'granted';
      if (current === 'granted') {
        dirHandle = savedHandle;
      } else if (permHandle.requestPermission) {
        const next = await permHandle.requestPermission({ mode: 'read' });
        if (next === 'granted') {
          dirHandle = savedHandle;
        } else {
          return { status: 'permission_denied' };
        }
      }
    }

    if (!dirHandle) {
      const picker = (window as unknown as {
        showDirectoryPicker?: (opts?: { mode?: 'read'; startIn?: string }) => Promise<FileSystemDirectoryHandle>;
      }).showDirectoryPicker;

      if (!picker) return { status: 'fallback_needed' };

      const startIn = systemFolder ? START_IN_MAP[systemFolder] : undefined;
      try {
        dirHandle = await picker(startIn ? { mode: 'read', startIn } : { mode: 'read' });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        if (err instanceof DOMException && err.name === 'SecurityError') {
          return { status: 'fallback_needed' };
        }
        if (startIn) {
          dirHandle = await picker({ mode: 'read' });
        } else {
          throw err;
        }
      }
    }

    const { nodes, truncated } = await readDirectoryTree(dirHandle);
    return { status: 'opened', rootName: dirHandle.name, nodes, handle: dirHandle, truncated };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    if (err instanceof DOMException && (err.name === 'SecurityError' || err.name === 'NotAllowedError')) {
      return { status: 'fallback_needed' };
    }
    return { status: 'fallback_needed' };
  }
}

export async function readDirectoryTree(
  rootHandle: FileSystemDirectoryHandle
): Promise<{ nodes: FileNode[]; truncated: boolean }> {
  const nodes: FileNode[] = [];
  let truncated = false;

  async function walk(handle: FileSystemDirectoryHandle, currentPath: string) {
    if (nodes.length >= MAX_INDEXED_ITEMS) {
      truncated = true;
      return;
    }

    const iterable = handle as IterableDirectoryHandle;
    if (!iterable.entries) return;

    for await (const [name, entry] of iterable.entries()) {
      if (nodes.length >= MAX_INDEXED_ITEMS) {
        truncated = true;
        return;
      }
      const relPath = currentPath ? `${currentPath}/${name}` : name;

      if (entry.kind === 'directory') {
        const subHandle = entry as FileSystemDirectoryHandle;
        nodes.push({
          id: `dir:${relPath}`,
          name,
          path: relPath,
          parentPath: currentPath,
          kind: 'directory',
          size: 0,
          lastModified: 0,
          mimeType: 'inode/directory',
          category: 'other',
          dirHandle: subHandle,
        });
        await walk(subHandle, relPath);
      } else {
        const fileHandle = entry as FileSystemFileHandle;
        let size = 0;
        let lastModified = 0;
        let mimeType = '';
        try {
          const meta = await fileHandle.getFile();
          size = meta.size;
          lastModified = meta.lastModified;
          mimeType = meta.type;
        } catch {
          // Keep entry even if metadata read fails
        }
        nodes.push({
          id: `file:${relPath}`,
          name,
          path: relPath,
          parentPath: currentPath,
          kind: 'file',
          size,
          lastModified,
          mimeType,
          category: classifyFile(name, mimeType),
          handle: fileHandle,
        });
      }
    }
  }

  await walk(rootHandle, '');
  return { nodes, truncated };
}

export function buildNodesFromFileList(fileList: FileList | File[]): {
  rootName: string;
  nodes: FileNode[];
  truncated: boolean;
} {
  const files = Array.from(fileList);
  const nodes: FileNode[] = [];
  const seenDirs = new Set<string>();
  let truncated = false;

  const firstRel = (files[0] as File & { webkitRelativePath?: string } | undefined)?.webkitRelativePath ?? '';
  const rootName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Files';

  for (const file of files) {
    if (nodes.length >= MAX_INDEXED_ITEMS) {
      truncated = true;
      break;
    }
    const rawRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const stripped = rawRel.startsWith(`${rootName}/`) ? rawRel.slice(rootName.length + 1) : rawRel;
    const parts = stripped.split('/').filter(Boolean);
    if (parts.length === 0) continue;

    // Synthesize parent directories
    for (let i = 0; i < parts.length - 1; i++) {
      const dirPath = parts.slice(0, i + 1).join('/');
      if (!seenDirs.has(dirPath)) {
        seenDirs.add(dirPath);
        nodes.push({
          id: `dir:${dirPath}`,
          name: parts[i],
          path: dirPath,
          parentPath: parts.slice(0, i).join('/'),
          kind: 'directory',
          size: 0,
          lastModified: file.lastModified,
          mimeType: 'inode/directory',
          category: 'other',
        });
      }
    }

    const filePath = parts.join('/');
    nodes.push({
      id: `file:${filePath}`,
      name: parts[parts.length - 1],
      path: filePath,
      parentPath: parts.slice(0, -1).join('/'),
      kind: 'file',
      size: file.size,
      lastModified: file.lastModified,
      mimeType: file.type,
      category: classifyFile(file.name, file.type),
      file,
    });
  }

  return { rootName, nodes, truncated };
}

interface WebkitFileEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  file?: (cb: (f: File) => void, err?: () => void) => void;
  createReader?: () => {
    readEntries: (cb: (entries: WebkitFileEntry[]) => void, err?: () => void) => void;
  };
}

export async function readDroppedItems(dataTransfer: DataTransfer): Promise<{
  rootName: string;
  nodes: FileNode[];
  truncated: boolean;
}> {
  const items = Array.from(dataTransfer.items ?? []);
  const entries: WebkitFileEntry[] = items
    .map((item) => {
      const fn = (item as DataTransferItem & { webkitGetAsEntry?: () => WebkitFileEntry | null }).webkitGetAsEntry;
      return fn ? fn.call(item) : null;
    })
    .filter((e): e is WebkitFileEntry => Boolean(e));

  if (entries.length === 0) {
    return buildNodesFromFileList(dataTransfer.files);
  }

  const collected: File[] = [];
  const rootName = entries.length === 1 && entries[0].isDirectory ? entries[0].name : 'Dropped files';

  async function readEntry(entry: WebkitFileEntry, prefix: string): Promise<void> {
    if (collected.length >= MAX_INDEXED_ITEMS) return;
    if (entry.isFile && entry.file) {
      await new Promise<void>((resolve) => {
        entry.file!(
          (file) => {
            Object.defineProperty(file, 'webkitRelativePath', {
              value: prefix ? `${prefix}/${file.name}` : file.name,
              configurable: true,
            });
            collected.push(file);
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory && entry.createReader) {
      const reader = entry.createReader();
      const subPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      while (true) {
        const batch = await new Promise<WebkitFileEntry[]>((resolve) => {
          reader.readEntries(
            (res) => resolve(res),
            () => resolve([])
          );
        });
        if (batch.length === 0) break;
        for (const child of batch) {
          await readEntry(child, subPrefix);
          if (collected.length >= MAX_INDEXED_ITEMS) break;
        }
      }
    }
  }

  for (const entry of entries) {
    await readEntry(entry, '');
  }

  const result = buildNodesFromFileList(collected);
  return { ...result, rootName };
}
