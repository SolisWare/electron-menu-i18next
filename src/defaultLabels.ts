/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */

/**
 * Built-in English labels for Electron menu roles, keyed by role name.
 *
 * Labels for `about`, `hide`, `quit`, and `appMenu` use `{{appName}}`.
 * Use {@link LocalizeMenuOptions.fallbackLabels} to override individual
 * defaults without changing the shared map.
 *
 * @example Look up a built-in fallback
 * ```ts
 * const label = DEFAULT_ROLE_LABELS.selectAll; // "Select All"
 * ```
 *
 * @example Override selected fallbacks while retaining the built-in values.
 * ```ts
 * const fallbackLabels = {
 *   ...DEFAULT_ROLE_LABELS,
 *   quit: "Exit {{appName}}"
 * };
 * ```
 *
 * @see {@link https://www.electronjs.org/docs/latest/api/menu-item#new-menuitemoptions | Electron menu item options}
 */
export const DEFAULT_ROLE_LABELS: Record<string, string> = {
  undo: "Undo",
  redo: "Redo",
  cut: "Cut",
  copy: "Copy",
  paste: "Paste",
  pasteAndMatchStyle: "Paste and Match Style",
  delete: "Delete",
  selectAll: "Select All",
  toggleSpellChecker: "Check Spelling While Typing",

  reload: "Reload",
  forceReload: "Force Reload",
  toggleDevTools: "Toggle Developer Tools",

  resetZoom: "Actual Size",
  zoomIn: "Zoom In",
  zoomOut: "Zoom Out",
  togglefullscreen: "Toggle Full Screen",

  window: "Window",
  minimize: "Minimize",
  close: "Close",
  zoom: "Zoom",
  front: "Bring All to Front",

  help: "Help",
  about: "About {{appName}}",
  services: "Services",
  hide: "Hide {{appName}}",
  hideOthers: "Hide Others",
  unhide: "Show All",
  quit: "Quit {{appName}}",

  showSubstitutions: "Show Substitutions",
  toggleSmartQuotes: "Smart Quotes",
  toggleSmartDashes: "Smart Dashes",
  toggleTextReplacement: "Text Replacement",

  startSpeaking: "Start Speaking",
  stopSpeaking: "Stop Speaking",

  appMenu: "{{appName}}",
  fileMenu: "File",
  editMenu: "Edit",
  viewMenu: "View",
  windowMenu: "Window",
  shareMenu: "Share",
  recentDocuments: "Open Recent",
  clearRecentDocuments: "Clear Menu",

  toggleTabBar: "Show Tab Bar",
  selectNextTab: "Select Next Tab",
  selectPreviousTab: "Select Previous Tab",
  showAllTabs: "Show All Tabs",
  mergeAllWindows: "Merge All Windows",
  moveTabToNewWindow: "Move Tab to New Window",
};
