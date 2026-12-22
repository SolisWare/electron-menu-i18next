/*
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */
import type { TFunction } from "i18next";

/**
 * The fields {@link localizeMenuTemplate} reads from a template item.
 *
 * This interface describes a subset of Electron's `MenuItemConstructorOptions`.
 * It uses structural typing so the package can accept compatible objects
 * without requiring Electron as a runtime or peer dependency.
 *
 * Applications can pass Electron's `MenuItemConstructorOptions[]` directly
 * without declaring a separate `MenuTemplateItem` type.
 * The localized copy retains additional fields such as `click` and `accelerator`.
 */
export interface MenuTemplateItem {
  /**
   * The Electron role used to form the translation key, such as `copy`.
   */
  role?: string;
  /**
   * An explicit label, including an empty string, skips translation.
   */
  label?: string;
  /**
   * Nested template arrays are localized recursively. An existing Electron
   * `Menu` is reused with its contents unchanged.
   */
  submenu?: MenuTemplateItem[] | unknown;
}

/**
 * The fields used to localize an item after a {@link MenuBuilder} creates it.
 *
 * Electron's `MenuItem` already provides these fields. When implementing a
 * custom builder, use this interface to describe the items in each
 * {@link BuiltMenu}, including items in nested submenus.
 */
export interface BuiltMenuItem {
  /**
   * The role on the built item. Generated roles such as `selectall` map
   * to the original spelling, such as `selectAll`, for translation.
   */
  role?: string;
  /**
   * The visible label. The helper updates generated role labels in place.
   */
  label?: string;
  /**
   * The built submenu, if present. Its children can include generated roles.
   */
  submenu?: BuiltMenu | null;
}

/**
 * The menu structure returned by a {@link MenuBuilder}.
 *
 * Electron's `Menu` satisfies this interface. The builder overload of
 * {@link localizeMenuTemplate} preserves the concrete return type.
 * A custom builder can return any object with a compatible `items` array.
 */
export interface BuiltMenu {
  /**
   * Built menu items in display order. Each {@link BuiltMenuItem} can own a submenu.
   */
  items: readonly BuiltMenuItem[];
}

/**
 * Builds a native menu from a localized template.
 *
 * Pass Electron's `Menu.buildFromTemplate` as the third argument to
 * {@link localizeMenuTemplate} when Electron generates submenu items.
 *
 * @typeParam T - The application's menu item type.
 * @typeParam TMenu - The menu type returned by the builder.
 * @param template - The localized copy of the original template.
 * @returns The built menu whose generated items will be localized.
 */
export type MenuBuilder<T extends MenuTemplateItem, TMenu extends BuiltMenu> = (template: T[]) => TMenu;

/**
 * Translation settings shared by {@link localizeMenuTemplate} and {@link getRoleLabel}.
 *
 * @example Use a fixed language and a custom key prefix
 * ```ts
 * const options: LocalizeMenuOptions = {
 *   t: i18next.getFixedT("pl"),
 *   keyPrefix: "nativeMenu",
 *   appName: app.name,
 * };
 * ```
 */
export interface LocalizeMenuOptions {
  /**
   * A translator from an initialized i18next instance in the main process.
   * Use `i18next.t.bind(i18next)` or `i18next.getFixedT("pl")`.
   */
  t: TFunction;
  /**
   * The key path before the role name. By default, `copy` uses
   * `menu.roles.copy`. Set this option to `"nativeMenu"` to look up
   * `nativeMenu.copy` instead.
   *
   * @defaultValue `"menu.roles"`
   */
  keyPrefix?: string;
  /**
   * The name to insert into `{{appName}}`, usually Electron's `app.name`.
   * Omit it for generic defaults such as `About` and `Quit`. An explicit
   * empty string counts as a supplied name. Interpolation uses plain text
   * for this lookup without changing global i18next settings.
   *
   * @defaultValue `undefined`
   */
  appName?: string;
  /**
   * Per-role defaults used when i18next finds no translation. For example,
   * `{ quit: "Exit {{appName}}" }` overrides only the Quit label.
   * Other roles still use {@link DEFAULT_ROLE_LABELS}.
   *
   * @defaultValue `undefined`
   */
  fallbackLabels?: Partial<Record<string, string>>;
}
