/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */

import type { BuiltMenuItem, MenuTemplateItem } from "../types.js";

// Electron can reorder siblings and discard separators. IDs survive the build,
// while anonymous items retain their labels and lowercased roles.
function menuItemKey(item: MenuTemplateItem): string {
  if ("id" in item && typeof item.id === "string" && item.id) {
    return `id:${item.id}`;
  }
  return item.role ? `role:${item.role.toLowerCase()}` : `label:${item.label ?? ""}`;
}

export function indexTemplateItems(templateItems: readonly MenuTemplateItem[]) {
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

  return { siblings, prebuiltSubmenus };
}

export function findMatchingTemplateItems(
  siblings: ReadonlyMap<string, readonly MenuTemplateItem[]>,
  menuItem: BuiltMenuItem,
  ambiguousParent: boolean
): readonly MenuTemplateItem[] | undefined {
  const candidates = siblings.get(menuItemKey(menuItem));
  const matches = candidates?.filter((item) => item.label === menuItem.label);
  if (!candidates || (ambiguousParent && !matches?.length)) {
    return undefined;
  }

  return matches?.length ? matches : candidates;
}

// When anonymous parents are indistinguishable, protect explicit children
// from every matching template rather than guessing their original order.
export function collectTemplateChildren(parents: readonly MenuTemplateItem[]): MenuTemplateItem[] {
  return parents.flatMap<MenuTemplateItem>((item) =>
    Array.isArray(item.submenu) ? item.submenu : []
  );
}
