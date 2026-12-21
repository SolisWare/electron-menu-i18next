/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */

import { DEFAULT_ROLE_LABELS } from "../defaultLabels.js";
import type { BuiltMenuItem, LocalizeMenuOptions, MenuTemplateItem } from "../types.js";
import { getRoleLabel } from "./labelResolver.js";
import { collectTemplateChildren, findMatchingTemplateItems, indexTemplateItems } from "./menuMatching.js";

// Electron lowercases built menu roles, but translation keys are case-sensitive.
const CANONICAL_ROLES = new Map(
  Object.keys(DEFAULT_ROLE_LABELS).map((role) => [role.toLowerCase(), role]),
);

/**
 * Creates a localized copy of an Electron-compatible menu template.
 *
 * @internal
 */
export function localizeTemplate<T extends MenuTemplateItem>(
  template: T[],
  options: LocalizeMenuOptions
): T[] {
  return template.map((item) => {
    const next: T = { ...item };

    if (next.role && next.label === undefined) {
      next.label = getRoleLabel(String(next.role), options);
    }

    if (Array.isArray(next.submenu)) {
      next.submenu = localizeTemplate(next.submenu as MenuTemplateItem[], options) as unknown as T["submenu"];
    }

    return next;
  });
}

/**
 * Localizes role items generated while building a menu without overwriting
 * labels that originated in the template.
 *
 * @internal
 */
export function localizeImplicitMenuItems(
  menuItems: readonly BuiltMenuItem[],
  templateItems: readonly MenuTemplateItem[],
  options: LocalizeMenuOptions,
  ambiguousParent = false
): void {
  const { siblings, prebuiltSubmenus } = indexTemplateItems(templateItems);

  for (const menuItem of menuItems) {
    // Electron reuses supplied Menu instances, even when it reorders siblings.
    const builtSubmenu = menuItem.submenu;
    if (builtSubmenu && prebuiltSubmenus.has(builtSubmenu)) {
      continue;
    }

    const parents = findMatchingTemplateItems(siblings, menuItem, ambiguousParent);
    if (!parents) {
      localizeGeneratedMenuItem(menuItem, options);
      continue;
    }

    if (!builtSubmenu) {
      continue;
    }

    const children = collectTemplateChildren(parents);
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
    menuItem.label = getRoleLabel(role, options);
  }

  if (menuItem.submenu) {
    localizeGeneratedMenuItems(menuItem.submenu.items, options);
  }
}
