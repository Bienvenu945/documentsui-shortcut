# FOLDA

**FOLDA** is a fast, private, offline-ready local file launcher and explorer built with React, Vite, TypeScript, and Tailwind CSS.

Everything runs 100% locally in the browser with no account and no server uploads.

## Features

- **Minimalist workspace**: Sober dark charcoal interface designed for desktop and mobile touch ergonomics.
- **Built-in file explorer**: Browse local folders via the File System Access API (`showDirectoryPicker`), `<input type="file" webkitdirectory>`, or drag-and-drop.
- **Quick preview**: Inline preview for images (with zoom), PDF, audio, video, and text/code files, plus metadata readout.
- **Instant search, sort & filters**: Filter by category (`Images`, `Documents`, `Media`, `Code`, `Archives`, `Other`), search by name or path, sort by name/size/date/type, and switch between list and grid views.
- **Local actions**: Copy filename, copy path, copy text content, download individually, share via Web Share API, and export selected files or entire folders as a client-side **ZIP** archive.
- **Custom shortcuts & recent folders**: Pin default system shortcuts (`Download`, `Documents`, `DCIM`, `Android/data`) and custom local directories saved via `localStorage` and `IndexedDB`.
- **81 languages**: Searchable manual language picker with native names, automatic detection, and RTL layout support.
- **Installable offline PWA**: Configured with `vite-plugin-pwa`, standalone icons (`192`, `512`, padded `maskable`, and `apple-touch-icon`), in-app install button (with iOS Safari instructions), and offline status indicator.

## Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run lint
npm run build
```

## License

Licensed under the [Apache License 2.0](LICENSE).
