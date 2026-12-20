import localesData from '../data/locales.json';

export interface FoldaStrings {
  // Original Android localized keys
  app_name: string;
  no_file_manager: string;
  // Navigation & shell
  nav_home: string;
  nav_explorer: string;
  nav_shortcuts: string;
  nav_language: string;
  action_open_folder: string;
  action_open_files: string;
  // Home
  home_tagline: string;
  home_title: string;
  home_subtitle: string;
  home_open_storage: string;
  home_open_storage_sub: string;
  home_drop_hint: string;
  home_quick_access: string;
  home_recent_folders: string;
  home_no_recent: string;
  home_privacy_note: string;
  home_designed_by: string;
  // Explorer
  explorer_root: string;
  explorer_search_placeholder: string;
  explorer_filter_all: string;
  explorer_filter_image: string;
  explorer_filter_document: string;
  explorer_filter_media: string;
  explorer_filter_code: string;
  explorer_filter_archive: string;
  explorer_filter_other: string;
  explorer_sort_name: string;
  explorer_sort_size: string;
  explorer_sort_date: string;
  explorer_sort_type: string;
  explorer_view_list: string;
  explorer_view_grid: string;
  explorer_items_count: string;
  explorer_empty_title: string;
  explorer_empty_sub: string;
  explorer_no_results: string;
  explorer_reset_filters: string;
  explorer_loading: string;
  explorer_select_all: string;
  explorer_clear_selection: string;
  explorer_selected_count: string;
  explorer_zip_folder: string;
  explorer_zip_selected: string;
  explorer_zip_progress: string;
  explorer_pin_current: string;
  explorer_pinned_toast: string;
  explorer_truncated_note: string;
  explorer_filters_toggle: string;
  explorer_filter_size: string;
  explorer_size_any: string;
  explorer_size_small: string;
  explorer_size_medium: string;
  explorer_size_large: string;
  explorer_size_huge: string;
  explorer_filter_date: string;
  explorer_date_any: string;
  explorer_date_today: string;
  explorer_date_week: string;
  explorer_date_month: string;
  explorer_date_year: string;
  explorer_filter_extensions: string;
  explorer_filter_scope: string;
  explorer_scope_current: string;
  explorer_scope_recursive: string;
  explorer_recent_searches: string;
  explorer_clear_recent: string;
  explorer_syntax_hint: string;
  explorer_results_summary: string;
  // Table headers
  col_name: string;
  col_type: string;
  col_size: string;
  col_modified: string;
  // Preview & actions
  preview_close: string;
  preview_zoom_in: string;
  preview_zoom_out: string;
  preview_copy_name: string;
  preview_copy_path: string;
  preview_copy_text: string;
  preview_download: string;
  preview_share: string;
  preview_zip: string;
  preview_copied: string;
  preview_copy_failed: string;
  preview_shared: string;
  preview_unsupported: string;
  preview_too_large: string;
  preview_load_error: string;
  preview_meta_path: string;
  preview_meta_size: string;
  preview_meta_type: string;
  preview_meta_modified: string;
  // Shortcuts
  shortcuts_title: string;
  shortcuts_subtitle: string;
  shortcuts_add: string;
  shortcuts_add_label: string;
  shortcuts_add_placeholder: string;
  shortcuts_save: string;
  shortcuts_cancel: string;
  shortcuts_rename: string;
  shortcuts_delete: string;
  shortcuts_pin: string;
  shortcuts_unpin: string;
  shortcuts_system_label: string;
  shortcuts_custom_label: string;
  shortcuts_link_folder: string;
  shortcuts_reopen_hint: string;
  shortcuts_empty_custom: string;
  shortcuts_created: string;
  shortcuts_deleted: string;
  // Language picker
  lang_title: string;
  lang_search_placeholder: string;
  lang_count_label: string;
  lang_auto_detect: string;
  lang_no_results: string;
  lang_close: string;
  // PWA & offline
  pwa_install: string;
  pwa_install_ios_title: string;
  pwa_install_ios_step1: string;
  pwa_install_ios_step2: string;
  pwa_close: string;
  offline_notice: string;
  // Errors
  err_permission_denied: string;
  err_zip_failed: string;
  err_empty_selection: string;
  // About
  about_label: string;
  about_subtitle: string;
  about_privacy: string;
  about_version: string;
  about_author: string;
  about_license: string;
  about_github: string;
  about_close: string;
}

const FR_STRINGS: FoldaStrings = {
  app_name: 'FOLDA',
  no_file_manager: 'Aucun gestionnaire de fichiers système trouvé',
  nav_home: 'Accueil',
  nav_explorer: 'Explorateur',
  nav_shortcuts: 'Raccourcis',
  nav_language: 'Langue',
  action_open_folder: 'Ouvrir',
  action_open_files: 'Fichiers',
  home_tagline: 'Accès local direct',
  home_title: 'Vos fichiers, sans détour.',
  home_subtitle:
    'Lanceur rapide et explorateur léger 100 % local. Aperçu instantané, recherche, export ZIP et fonctionnement hors ligne.',
  home_open_storage: 'Ouvrir un dossier',
  home_open_storage_sub: 'Parcourir, rechercher et prévisualiser localement sans compte',
  home_drop_hint: 'Ou glissez-déposez un dossier ou des fichiers ici',
  home_quick_access: 'Raccourcis épinglés',
  home_recent_folders: 'Dossiers récents',
  home_no_recent: 'Aucun dossier ouvert pour le moment. Ouvrez un dossier pour le retrouver ici.',
  home_privacy_note: '100 % local · Hors ligne · Sans compte',
  home_designed_by: 'Conçu par %1$s',
  explorer_root: 'Racine',
  explorer_search_placeholder: 'Rechercher par nom ou chemin...',
  explorer_filter_all: 'Tous',
  explorer_filter_image: 'Images',
  explorer_filter_document: 'Documents',
  explorer_filter_media: 'Médias',
  explorer_filter_code: 'Code',
  explorer_filter_archive: 'Archives',
  explorer_filter_other: 'Autres',
  explorer_sort_name: 'Nom',
  explorer_sort_size: 'Taille',
  explorer_sort_date: 'Date',
  explorer_sort_type: 'Type',
  explorer_view_list: 'Liste',
  explorer_view_grid: 'Grille',
  explorer_items_count: '%1$s éléments',
  explorer_empty_title: 'Aucun dossier ouvert',
  explorer_empty_sub:
    'Sélectionnez un dossier local ou déposez des fichiers pour explorer, filtrer et prévisualiser.',
  explorer_no_results: 'Aucun fichier ne correspond à votre recherche.',
  explorer_reset_filters: 'Réinitialiser',
  explorer_loading: 'Lecture du dossier...',
  explorer_select_all: 'Tout sélectionner',
  explorer_clear_selection: 'Désélectionner',
  explorer_selected_count: '%1$s sélectionné(s)',
  explorer_zip_folder: 'ZIP dossier',
  explorer_zip_selected: 'Exporter ZIP',
  explorer_zip_progress: 'Compression %1$s %',
  explorer_pin_current: 'Épingler',
  explorer_pinned_toast: 'Dossier épinglé aux raccourcis',
  explorer_truncated_note: 'Affichage limité aux 3 000 premiers éléments pour préserver la mémoire.',
  explorer_filters_toggle: 'Filtres',
  explorer_filter_size: 'Taille',
  explorer_size_any: 'Toutes',
  explorer_size_small: '< 1 Mo',
  explorer_size_medium: '1–10 Mo',
  explorer_size_large: '10–100 Mo',
  explorer_size_huge: '> 100 Mo',
  explorer_filter_date: 'Date',
  explorer_date_any: 'Toutes',
  explorer_date_today: 'Aujourd’hui',
  explorer_date_week: '7 jours',
  explorer_date_month: '30 jours',
  explorer_date_year: 'Cette année',
  explorer_filter_extensions: 'Extensions',
  explorer_filter_scope: 'Portée',
  explorer_scope_current: 'Dossier actuel',
  explorer_scope_recursive: 'Tout le dossier',
  explorer_recent_searches: 'Recherches récentes',
  explorer_clear_recent: 'Effacer',
  explorer_syntax_hint: 'Astuces : ext:pdf · type:image · >5mb · <500kb · in:photos',
  explorer_results_summary: '%1$s résultat(s)',
  col_name: 'Nom',
  col_type: 'Type',
  col_size: 'Taille',
  col_modified: 'Modifié',
  preview_close: 'Fermer',
  preview_zoom_in: 'Zoomer',
  preview_zoom_out: 'Dézoomer',
  preview_copy_name: 'Copier nom',
  preview_copy_path: 'Copier chemin',
  preview_copy_text: 'Copier texte',
  preview_download: 'Télécharger',
  preview_share: 'Partager',
  preview_zip: 'ZIP',
  preview_copied: 'Copié dans le presse-papiers',
  preview_copy_failed: 'Impossible de copier',
  preview_shared: 'Partage lancé',
  preview_unsupported: 'Aucun aperçu direct pour ce format. Vous pouvez le télécharger ou le partager.',
  preview_too_large: 'Fichier texte trop volumineux pour un aperçu direct.',
  preview_load_error: 'Impossible de lire ce fichier localement.',
  preview_meta_path: 'Chemin',
  preview_meta_size: 'Taille',
  preview_meta_type: 'Type MIME',
  preview_meta_modified: 'Modification',
  shortcuts_title: 'Raccourcis personnalisés',
  shortcuts_subtitle: 'Organisez vos dossiers système et vos accès favoris enregistrés localement.',
  shortcuts_add: 'Nouveau raccourci',
  shortcuts_add_label: 'Nom du raccourci',
  shortcuts_add_placeholder: 'Ex. Projets, Factures, Photos...',
  shortcuts_save: 'Enregistrer',
  shortcuts_cancel: 'Annuler',
  shortcuts_rename: 'Renommer',
  shortcuts_delete: 'Supprimer',
  shortcuts_pin: 'Épingler',
  shortcuts_unpin: 'Retirer',
  shortcuts_system_label: 'Système',
  shortcuts_custom_label: 'Personnalisé',
  shortcuts_link_folder: 'Associer un dossier',
  shortcuts_reopen_hint: 'Les navigateurs peuvent demander une confirmation pour rouvrir un dossier local.',
  shortcuts_empty_custom: 'Aucun raccourci personnalisé. Ajoutez-en un ou épinglez un dossier depuis l’explorateur.',
  shortcuts_created: 'Raccourci ajouté',
  shortcuts_deleted: 'Raccourci supprimé',
  lang_title: 'Langue de l’interface',
  lang_search_placeholder: 'Rechercher parmi les 81 langues...',
  lang_count_label: '%1$s langues disponibles',
  lang_auto_detect: 'Auto',
  lang_no_results: 'Aucune langue trouvée.',
  lang_close: 'Fermer',
  pwa_install: 'Installer FOLDA',
  pwa_install_ios_title: 'Installer sur iPhone / iPad',
  pwa_install_ios_step1: '1. Touchez le bouton Partager dans la barre Safari.',
  pwa_install_ios_step2: '2. Faites défiler et choisissez Sur l’écran d’accueil.',
  pwa_close: 'Compris',
  offline_notice: 'Mode hors ligne · Les fichiers locaux restent accessibles',
  err_permission_denied: 'Accès au dossier refusé par le navigateur.',
  err_zip_failed: 'Échec de la création de l’archive ZIP.',
  err_empty_selection: 'Aucun fichier à compresser.',
  about_label: 'À propos',
  about_subtitle: 'Lanceur et explorateur de fichiers local, rapide et universel.',
  about_privacy:
    'Tous vos fichiers restent strictement sur votre appareil. Aucun compte, aucun suivi, aucun envoi vers un serveur.',
  about_version: 'Version',
  about_author: 'Auteur',
  about_license: 'Licence',
  about_github: 'Voir sur GitHub',
  about_close: 'Fermer',
};

const EN_STRINGS: FoldaStrings = {
  app_name: 'FOLDA',
  no_file_manager: 'No system file manager found',
  nav_home: 'Home',
  nav_explorer: 'Explorer',
  nav_shortcuts: 'Shortcuts',
  nav_language: 'Language',
  action_open_folder: 'Open',
  action_open_files: 'Files',
  home_tagline: 'Direct local access',
  home_title: 'Your files, instantly.',
  home_subtitle:
    'Lightweight, 100% local file launcher and explorer with instant preview, search, ZIP export, and offline support.',
  home_open_storage: 'Open folder',
  home_open_storage_sub: 'Browse, search, and preview locally with no account required',
  home_drop_hint: 'Or drag and drop a folder or files here',
  home_quick_access: 'Pinned shortcuts',
  home_recent_folders: 'Recent folders',
  home_no_recent: 'No folders opened yet. Open a folder to access it quickly here.',
  home_privacy_note: '100% local · Offline-ready · No account',
  home_designed_by: 'Designed by %1$s',
  explorer_root: 'Root',
  explorer_search_placeholder: 'Search by name or path...',
  explorer_filter_all: 'All',
  explorer_filter_image: 'Images',
  explorer_filter_document: 'Documents',
  explorer_filter_media: 'Media',
  explorer_filter_code: 'Code',
  explorer_filter_archive: 'Archives',
  explorer_filter_other: 'Other',
  explorer_sort_name: 'Name',
  explorer_sort_size: 'Size',
  explorer_sort_date: 'Date',
  explorer_sort_type: 'Type',
  explorer_view_list: 'List',
  explorer_view_grid: 'Grid',
  explorer_items_count: '%1$s items',
  explorer_empty_title: 'No folder open',
  explorer_empty_sub:
    'Pick a local folder or drop files here to browse, filter, and preview them.',
  explorer_no_results: 'No files match your search.',
  explorer_reset_filters: 'Reset',
  explorer_loading: 'Reading folder...',
  explorer_select_all: 'Select all',
  explorer_clear_selection: 'Clear',
  explorer_selected_count: '%1$s selected',
  explorer_zip_folder: 'ZIP folder',
  explorer_zip_selected: 'Export ZIP',
  explorer_zip_progress: 'Compressing %1$s%',
  explorer_pin_current: 'Pin',
  explorer_pinned_toast: 'Folder pinned to shortcuts',
  explorer_truncated_note: 'Showing the first 3,000 items to keep memory usage low.',
  explorer_filters_toggle: 'Filters',
  explorer_filter_size: 'Size',
  explorer_size_any: 'Any',
  explorer_size_small: '< 1 MB',
  explorer_size_medium: '1–10 MB',
  explorer_size_large: '10–100 MB',
  explorer_size_huge: '> 100 MB',
  explorer_filter_date: 'Date',
  explorer_date_any: 'Any',
  explorer_date_today: 'Today',
  explorer_date_week: '7 days',
  explorer_date_month: '30 days',
  explorer_date_year: 'This year',
  explorer_filter_extensions: 'Extensions',
  explorer_filter_scope: 'Scope',
  explorer_scope_current: 'Current folder',
  explorer_scope_recursive: 'All subfolders',
  explorer_recent_searches: 'Recent searches',
  explorer_clear_recent: 'Clear',
  explorer_syntax_hint: 'Tips: ext:pdf · type:image · >5mb · <500kb · in:photos',
  explorer_results_summary: '%1$s result(s)',
  col_name: 'Name',
  col_type: 'Type',
  col_size: 'Size',
  col_modified: 'Modified',
  preview_close: 'Close',
  preview_zoom_in: 'Zoom in',
  preview_zoom_out: 'Zoom out',
  preview_copy_name: 'Copy name',
  preview_copy_path: 'Copy path',
  preview_copy_text: 'Copy text',
  preview_download: 'Download',
  preview_share: 'Share',
  preview_zip: 'ZIP',
  preview_copied: 'Copied to clipboard',
  preview_copy_failed: 'Unable to copy',
  preview_shared: 'Share sheet opened',
  preview_unsupported: 'No inline preview for this format. You can download or share it.',
  preview_too_large: 'Text file is too large for inline preview.',
  preview_load_error: 'Unable to read this file locally.',
  preview_meta_path: 'Path',
  preview_meta_size: 'Size',
  preview_meta_type: 'MIME type',
  preview_meta_modified: 'Modified',
  shortcuts_title: 'Custom shortcuts',
  shortcuts_subtitle: 'Manage system folders and favorite directories stored locally on this device.',
  shortcuts_add: 'New shortcut',
  shortcuts_add_label: 'Shortcut label',
  shortcuts_add_placeholder: 'e.g. Projects, Invoices, Photos...',
  shortcuts_save: 'Save',
  shortcuts_cancel: 'Cancel',
  shortcuts_rename: 'Rename',
  shortcuts_delete: 'Delete',
  shortcuts_pin: 'Pin',
  shortcuts_unpin: 'Unpin',
  shortcuts_system_label: 'System',
  shortcuts_custom_label: 'Custom',
  shortcuts_link_folder: 'Link folder',
  shortcuts_reopen_hint: 'Browsers may ask for permission again before reopening a local folder.',
  shortcuts_empty_custom: 'No custom shortcuts yet. Add one or pin any folder from the explorer.',
  shortcuts_created: 'Shortcut added',
  shortcuts_deleted: 'Shortcut removed',
  lang_title: 'Interface language',
  lang_search_placeholder: 'Search all 81 languages...',
  lang_count_label: '%1$s languages available',
  lang_auto_detect: 'Auto',
  lang_no_results: 'No language found.',
  lang_close: 'Close',
  pwa_install: 'Install FOLDA',
  pwa_install_ios_title: 'Install on iPhone / iPad',
  pwa_install_ios_step1: '1. Tap the Share button in the Safari toolbar.',
  pwa_install_ios_step2: '2. Scroll down and tap Add to Home Screen.',
  pwa_close: 'Done',
  offline_notice: 'Offline mode · Local files stay accessible',
  err_permission_denied: 'Folder permission was denied by the browser.',
  err_zip_failed: 'Failed to create ZIP archive.',
  err_empty_selection: 'No files selected to compress.',
  about_label: 'About',
  about_subtitle: 'Fast, universal, local-first file launcher and explorer.',
  about_privacy:
    'All your files stay strictly on your device. No account, no tracking, and no server uploads.',
  about_version: 'Version',
  about_author: 'Author',
  about_license: 'License',
  about_github: 'View on GitHub',
  about_close: 'Close',
};

type RawLocaleRecord = Record<string, Record<string, string>>;
const rawLocales = localesData as RawLocaleRecord;

const RTL_PREFIXES = new Set(['ar', 'fa', 'he', 'iw', 'ur']);

export interface LocaleOption {
  code: string;
  nativeName: string;
  englishName: string;
  localizedFilesLabel: string;
  isRtl: boolean;
}

export const ALL_LOCALE_CODES: string[] = Object.keys(rawLocales).sort((a, b) => a.localeCompare(b));

export function resolveLocale(preferred?: string | readonly string[]): string {
  const candidates =
    typeof preferred === 'string'
      ? [preferred]
      : preferred && preferred.length > 0
        ? preferred
        : typeof navigator !== 'undefined'
          ? navigator.languages?.length
            ? navigator.languages
            : [navigator.language]
          : ['fr'];

  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = raw.replace('_', '-');
    if (rawLocales[normalized]) return normalized;

    const lower = normalized.toLowerCase();
    const caseMatch = ALL_LOCALE_CODES.find((key) => key.toLowerCase() === lower);
    if (caseMatch) return caseMatch;

    const base = lower.split('-')[0];
    if (base === 'iw' && rawLocales['he']) return 'he';
    if (base === 'in' && rawLocales['id']) return 'id';
    if (rawLocales[base]) return base;
  }

  return 'en';
}

export function isRtlLocale(locale: string): boolean {
  const base = locale.toLowerCase().split('-')[0];
  return RTL_PREFIXES.has(base);
}

export function getStrings(locale: string): FoldaStrings {
  const base = locale.toLowerCase().split('-')[0];
  const primary = base === 'fr' ? FR_STRINGS : EN_STRINGS;
  const localizedRaw = rawLocales[locale] ?? rawLocales[base] ?? {};

  return {
    ...primary,
    app_name: 'FOLDA',
    no_file_manager: localizedRaw.no_file_manager ?? primary.no_file_manager,
  };
}

export function formatMessage(template: string, value: string | number): string {
  return template.replace('%1$s', String(value));
}

export function splitSignature(template: string, author: string): {
  before: string;
  author: string;
  after: string;
} {
  const formatted = template.replace('%1$s', author);
  const idx = formatted.indexOf(author);
  if (idx < 0) return { before: formatted, author: '', after: '' };
  return {
    before: formatted.slice(0, idx),
    author,
    after: formatted.slice(idx + author.length),
  };
}

let cachedLocaleOptions: LocaleOption[] | null = null;

export function getLocaleOptions(): LocaleOption[] {
  if (cachedLocaleOptions) return cachedLocaleOptions;

  let englishDisplay: Intl.DisplayNames | null = null;
  try {
    englishDisplay = new Intl.DisplayNames(['en'], { type: 'language' });
  } catch {
    englishDisplay = null;
  }

  cachedLocaleOptions = ALL_LOCALE_CODES.map((code) => {
    let nativeName = code;
    let englishName = code;
    try {
      const nativeDisplay = new Intl.DisplayNames([code], { type: 'language' });
      nativeName = nativeDisplay.of(code) ?? code;
    } catch {
      nativeName = code;
    }
    try {
      englishName = englishDisplay?.of(code) ?? code;
    } catch {
      englishName = code;
    }
    return {
      code,
      nativeName: nativeName.charAt(0).toUpperCase() + nativeName.slice(1),
      englishName,
      localizedFilesLabel: rawLocales[code]?.app_name ?? 'Files',
      isRtl: isRtlLocale(code),
    };
  });

  return cachedLocaleOptions;
}
