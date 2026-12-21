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
import { DEFAULT_ROLE_LABELS } from "./defaultLabels.js";
import type { BuiltMenu, BuiltMenuItem, LocalizeMenuOptions, MenuBuilder, MenuTemplateItem } from "./types.js";

export { DEFAULT_ROLE_LABELS } from "./defaultLabels.js";
export type { BuiltMenu, BuiltMenuItem, LocalizeMenuOptions, MenuBuilder, MenuTemplateItem } from "./types.js";

const DEFAULT_KEY_PREFIX = "menu.roles";
// Electron lowercases built menu roles, but translation keys are case-sensitive.
const CANONICAL_ROLES = new Map(
  Object.keys(DEFAULT_ROLE_LABELS).map((role) => [role.toLowerCase(), role]),
);
const GENERIC_APP_ROLE_LABELS: Record<string, string> = {
  about: "About",
  hide: "Hide",
  quit: "Quit",
  appMenu: "Application",
};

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

/**
 * Looks up the localized label for a single role, without a full template.
 * Useful for tray menus, context menus, or one-off items built by hand.
 *
 * @example Localize a role used in a manually constructed menu item.
 * ```ts
 * const quitLabel = getRoleLabel("quit", {
 *   t: i18next.t.bind(i18next),
 *   appName: app.name
 * });
 * ```
 *
 * @param role - The Electron menu role, such as `copy` or `quit`.
 * @param options - The translator, key prefix, and fallback configuration.
 * @returns The translated label, its configured fallback, or the role itself.
 */
export function getRoleLabel(role: string, options: LocalizeMenuOptions): string {
  return resolveLabel(role, options);
}

/**
 * Creates a localized copy of an Electron-compatible menu template.
 *
 * @internal
 */
function localizeTemplate<T extends MenuTemplateItem>(
  template: T[],
  options: LocalizeMenuOptions
): T[] {
  return template.map((item) => {
    const next: T = { ...item };

    if (next.role && next.label === undefined) {
      next.label = resolveLabel(String(next.role), options);
    }

    if (Array.isArray(next.submenu)) {
      next.submenu = localizeTemplate(next.submenu as MenuTemplateItem[], options) as unknown as T["submenu"];
    }

    return next;
  });
}

// Electron can reorder siblings and discard separators. IDs survive the build,
// while anonymous items retain their labels and lowercased roles.
function menuItemKey(item: MenuTemplateItem): string {
  if ("id" in item && typeof item.id === "string" && item.id) {
    return `id:${item.id}`;
  }
  return item.role ? `role:${item.role.toLowerCase()}` : `label:${item.label ?? ""}`;
}

/**
 * Localizes role items generated while building a menu without overwriting
 * labels that originated in the template.
 *
 * @internal
 */
function localizeImplicitMenuItems(
  menuItems: readonly BuiltMenuItem[],
  templateItems: readonly MenuTemplateItem[],
  options: LocalizeMenuOptions,
  ambiguousParent = false
): void {
  const siblings = new Map<string, MenuTemplateItem[]>();
  const prebuiltSubmenus = new Set<object>();
  for (const item of templateItems) {
    const submenu = item.submenu;
    if (submenu && typeof submenu === "object" && !Array.isArray(submenu)) {
      prebuiltSubmenus.add(submenu);
    }

    const key = menuItemKey(item);
    const group = siblings.get(key);
    if (group) {
      group.push(item);
    } else {
      siblings.set(key, [item]);
    }
  }

  for (const menuItem of menuItems) {
    // Electron reuses supplied Menu instances, even when it reorders siblings.
    const builtSubmenu = menuItem.submenu;
    if (builtSubmenu && prebuiltSubmenus.has(builtSubmenu)) {
      continue;
    }

    const candidates = siblings.get(menuItemKey(menuItem));
    const matches = candidates?.filter((item) => item.label === menuItem.label);
    if (!candidates || (ambiguousParent && !matches?.length)) {
      localizeGeneratedMenuItem(menuItem, options);
      continue;
    }

    if (!builtSubmenu) {
      continue;
    }

    // When anonymous parents are indistinguishable, protect explicit children
    // from every matching template rather than guessing their original order.
    const parents = matches?.length ? matches : candidates;
    const children = parents.flatMap<MenuTemplateItem>((item) =>
      Array.isArray(item.submenu) ? item.submenu : []
    );
    if (children.length) {
      localizeImplicitMenuItems(builtSubmenu.items, children, options, parents.length > 1);
    } else {
      localizeGeneratedMenuItems(builtSubmenu.items, options);
    }
  }
}

/**
 * Recursively localizes a collection of generated menu items.
 *
 * @internal
 */
function localizeGeneratedMenuItems(
  menuItems: readonly BuiltMenuItem[],
  options: LocalizeMenuOptions
): void {
  menuItems.forEach((menuItem) => localizeGeneratedMenuItem(menuItem, options));
}

/**
 * Localizes one generated menu item and all of its descendants.
 *
 * @internal
 */
function localizeGeneratedMenuItem(menuItem: BuiltMenuItem, options: LocalizeMenuOptions): void {
  if (menuItem.role) {
    const role = CANONICAL_ROLES.get(menuItem.role) ?? menuItem.role;
    menuItem.label = resolveLabel(role, options);
  }

  if (menuItem.submenu) {
    localizeGeneratedMenuItems(menuItem.submenu.items, options);
  }
}

function ownLabel(labels: LocalizeMenuOptions["fallbackLabels"], role: string): string | undefined {
  return labels && Object.prototype.hasOwnProperty.call(labels, role) ? labels[role] : undefined;
}

/**
 * Resolves one role label through i18next and the configured fallbacks.
 *
 * @internal
 */
function resolveLabel(role: string, options: LocalizeMenuOptions): string {
  const { t, keyPrefix = DEFAULT_KEY_PREFIX, appName, fallbackLabels } = options;
  const key = `${keyPrefix}.${role}`;
  const fallback = ownLabel(fallbackLabels, role) ?? ownLabel(DEFAULT_ROLE_LABELS, role) ?? role;
  const translation = t(key, {
    defaultValue: fallback,
    appName: appName ?? "",
    // Let older i18next versions return the inherited object instead of a diagnostic string.
    ...(role === "__proto__" ? { returnObjects: true } : {}),
    // Native menu labels display plain text, so HTML entities would be visible.
    interpolation: { escapeValue: false },
  });
  // i18next 21–25 can resolve inherited functions and objects as translations.
  const label = typeof translation === "string" ? translation : fallback;

  if (appName !== undefined) {
    return label;
  }

  const genericLabel = label.replace(/\{\{\s*appName\s*\}\}/g, "").trim();
  return genericLabel || ownLabel(GENERIC_APP_ROLE_LABELS, role) || role;
}
