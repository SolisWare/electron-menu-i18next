/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */

/**
 * Translate Electron role-based native application menu labels with i18next
 * in the main process while preserving native actions and accelerators.
 *
 * @author Michael Polowczuk
 * @packageDocumentation
 */
import { localizeImplicitMenuItems, localizeTemplate } from "./internal/menuLocalization.js";
import type { BuiltMenu, LocalizeMenuOptions, MenuBuilder, MenuTemplateItem } from "./types.js";

export { DEFAULT_ROLE_LABELS } from "./defaultLabels.js";
export { getRoleLabel } from "./internal/labelResolver.js";
export type { BuiltMenu, BuiltMenuItem, LocalizeMenuOptions, MenuBuilder, MenuTemplateItem } from "./types.js";

/**
 * Returns a localized copy of an Electron-compatible menu template.
 * Recursively fills in `label` for every item that has a `role` but no
 * explicit label. Existing labels are preserved, and the input template is
 * not mutated.
 *
 * @example Localize a template before Electron builds it.
 * ```ts
 * const localizedTemplate = localizeMenuTemplate(
 *   [{ role: "copy" }, { role: "paste" }],
 *   { t: i18next.t.bind(i18next) }
 * );
 *
 * const menu = Menu.buildFromTemplate(localizedTemplate);
 * ```
 *
 * @typeParam T - The application's menu-item type.
 * @param template - The Electron-compatible menu template to localize.
 * @param options - The translator, key prefix, and fallback configuration.
 * @returns A localized copy of the complete menu tree.
 */
export function localizeMenuTemplate<T extends MenuTemplateItem>(
  template: T[],
  options: LocalizeMenuOptions
): T[];

/**
 * Builds and localizes an Electron-compatible menu template.
 *
 * The template is localized before it is passed to the menu builder. Role
 * items generated implicitly by the builder are then localized recursively,
 * including descendants of parent roles such as `windowMenu`. Explicit
 * labels and prebuilt submenu objects are preserved. Generated items in the
 * built menu are updated in place before that menu is returned.
 *
 * @example Build a menu containing an Electron-generated submenu.
 * ```ts
 * const menu = localizeMenuTemplate(
 *   [{ role: "windowMenu" }],
 *   { t: i18next.t.bind(i18next), appName: app.name },
 *   Menu.buildFromTemplate
 * );
 *
 * Menu.setApplicationMenu(menu);
 * ```
 *
 * @typeParam T - The application's menu-item type.
 * @typeParam TMenu - The native menu type returned by the menu builder.
 * @param template - The Electron-compatible menu template to localize.
 * @param options - The translator, key prefix, and fallback configuration.
 * @param buildMenu - Builds the localized template into a native menu.
 * @returns The built native menu with generated role labels localized.
 */
export function localizeMenuTemplate<T extends MenuTemplateItem, TMenu extends BuiltMenu>(
  template: T[],
  options: LocalizeMenuOptions,
  buildMenu: MenuBuilder<T, TMenu>
): TMenu;

export function localizeMenuTemplate<T extends MenuTemplateItem, TMenu extends BuiltMenu>(
  template: T[],
  options: LocalizeMenuOptions,
  buildMenu?: MenuBuilder<T, TMenu>
): T[] | TMenu {
  const localizedTemplate = localizeTemplate(template, options);

  if (!buildMenu) {
    return localizedTemplate;
  }

  const menu = buildMenu(localizedTemplate);
  localizeImplicitMenuItems(menu.items, localizedTemplate, options);

  return menu;
}
