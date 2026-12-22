/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */

import { DEFAULT_ROLE_LABELS } from "../defaultLabels.js";
import type { LocalizeMenuOptions } from "../types.js";

const DEFAULT_KEY_PREFIX = "menu.roles";
const GENERIC_APP_ROLE_LABELS: Record<string, string> = {
  about: "About",
  hide: "Hide",
  quit: "Quit",
  appMenu: "Application",
};

function ownLabel(labels: LocalizeMenuOptions["fallbackLabels"], role: string): string | undefined {
  return labels && Object.prototype.hasOwnProperty.call(labels, role) ? labels[role] : undefined;
}

function resolveFallbackLabel(role: string, fallbackLabels: LocalizeMenuOptions["fallbackLabels"]): string {
  return ownLabel(fallbackLabels, role) ?? ownLabel(DEFAULT_ROLE_LABELS, role) ?? role;
}

function resolveGenericLabel(role: string, label: string): string {
  const genericLabel = label.replace(/\{\{\s*appName\s*\}\}/g, "").trim();
  return genericLabel || ownLabel(GENERIC_APP_ROLE_LABELS, role) || role;
}

/**
 * Returns the plain-text label for a single menu role.
 *
 * Use this for individual tray or context menu commands. i18next checks
 * translations and fallback languages first. If the key is missing, the helper
 * uses the role's custom fallback, then {@link DEFAULT_ROLE_LABELS}, then
 * the role name. Use {@link localizeMenuTemplate} for a complete menu.
 *
 * @param role - The role as spelled in the template, such as `selectAll`.
 * @param options - The translator and label settings.
 * @returns The translated label or its fallback.
 *
 * @example Customize the fallback for Quit
 * ```ts
 * const quitLabel = getRoleLabel("quit", {
 *   t: i18next.t.bind(i18next),
 *   appName: app.name,
 *   fallbackLabels: { quit: "Exit {{appName}}" },
 * });
 * ```
 */
export function getRoleLabel(role: string, options: LocalizeMenuOptions): string {
  const { t, keyPrefix = DEFAULT_KEY_PREFIX, appName, fallbackLabels } = options;
  const key = `${keyPrefix}.${role}`;
  const fallback = resolveFallbackLabel(role, fallbackLabels);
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

  return appName === undefined ? resolveGenericLabel(role, label) : label;
}
