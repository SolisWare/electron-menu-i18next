<!--
Copyright (c) 2026 SolisWare and contributors.

All rights reserved. Licensed under the MIT license.
See the LICENSE file in the project root directory for details.
-->

# @solisware/electron-menu-i18next

Localize Electron's role-based native menu labels with [i18next](https://www.i18next.com/) in the main process.

Give the helper a menu template and your application's `t` function. It fills in missing role labels, including those in nested submenus, while Electron handles native actions and keyboard shortcuts. For example, with `menu.roles.copy` set to `Kopiuj`, the helper turns `{ role: "copy" }` into `{ role: "copy", label: "Kopiuj" }`.

## Install

```bash
npm install @solisware/electron-menu-i18next i18next
```

`i18next` is a peer dependency — bring your own instance.

## Quick start

After `app.whenReady()` and `i18next.init()` have completed, localize the
template in the main process. The Edit heading uses `menu.roles.editMenu`
and its commands use keys such as `menu.roles.undo` and `menu.roles.copy`.

```ts
import { app, Menu, type MenuItemConstructorOptions } from "electron";
import i18next from "i18next";
import { localizeMenuTemplate } from "@solisware/electron-menu-i18next";

const template: MenuItemConstructorOptions[] = [
  {
    role: "editMenu",
    submenu: [
      { role: "undo" },
      { role: "redo" },
      { type: "separator" },
      { role: "copy" },
      { role: "paste" },
    ],
  },
];

const localizedTemplate = localizeMenuTemplate(template, {
  t: i18next.t.bind(i18next),
  appName: app.name,
});

Menu.setApplicationMenu(Menu.buildFromTemplate(localizedTemplate));
```

### Implicit role submenus

Some parent roles, such as `windowMenu`, cause Electron to generate submenu
items only after the template is built. Pass `Menu.buildFromTemplate` as the
optional third argument to localize those generated children recursively while
preserving explicit labels from your original template:

```ts
const menu = localizeMenuTemplate(
  [{ role: "windowMenu" }],
  { t: i18next.t.bind(i18next), appName: app.name },
  Menu.buildFromTemplate,
);

Menu.setApplicationMenu(menu);
```

This form returns a built menu. Keep the original role spelling in your
translation keys, such as `menu.roles.hideOthers`, even when Electron
lowercases a generated role. If you supply an existing `Menu` as a submenu,
the helper leaves its contents unchanged.

## Features

- Translates Electron role labels through your existing i18next instance.
- Runs in Electron's main process without importing Electron at runtime.
- Includes English labels for [Electron menu roles](./src/defaultLabels.ts), including `editMenu`, `selectAll`, and `hideOthers`.
- Preserves native role behavior, keyboard accelerators, and explicit labels.
- Handles explicit and Electron-generated nested submenus without mutating the source menu template.
- Supports custom translation prefixes and per-role fallback overrides.
- Ships TypeScript declarations plus ESM and CommonJS builds.
- Inserts the application name into About, Hide, and Quit labels as plain text.

## Compatibility

- Node.js 16 and newer
- ECMAScript modules and CommonJS
- i18next 21 and newer

CI checks package loading on Node.js 16, 18, 20, 22, 24, and 26.
The runnable examples use Electron 43 and require Node.js 22.12 or newer.

## Complete Electron integration

This example uses TypeScript and ECMAScript modules. Enable
`resolveJsonModule` and use a runtime that supports JSON import attributes.
Create these five files in your Electron main-process source directory.

```text
src/
├── main.ts
├── i18n.ts
├── menu.ts
└── locales/
    ├── en.json
    └── pl.json
```

### 1. Add translations

Create `src/locales/en.json`:

```json
{
  "menu": {
    "edit": "Edit"
  }
}
```

Create `src/locales/pl.json`:

```json
{
  "menu": {
    "edit": "Edycja",
    "roles": {
      "undo": "Cofnij",
      "redo": "Ponów",
      "copy": "Kopiuj",
      "paste": "Wklej",
      "quit": "Zakończ {{appName}}"
    }
  }
}
```

`menu.edit` belongs to your application because you create that menu heading.
Entries under `menu.roles` translate Electron role items. English role entries
are optional because this package supplies built-in English fallbacks.

### 2. Configure i18next

Create `src/i18n.ts`:

```ts
import i18next from "i18next";
import en from "./locales/en.json" with { type: "json" };
import pl from "./locales/pl.json" with { type: "json" };

export async function initializeI18n(language: string): Promise<void> {
  await i18next.init({
    lng: language,
    fallbackLng: "en",
    resources: {
      en: { translation: en },
      pl: { translation: pl },
    },
  });
}

export const translate = i18next.t.bind(i18next);
```

Initialize i18next in Electron's main process, not in the renderer process that
displays your application UI.

### 3. Build and localize the menu

Create `src/menu.ts`:

```ts
import { app, Menu, type MenuItemConstructorOptions } from "electron";
import { localizeMenuTemplate } from "@solisware/electron-menu-i18next";
import { translate } from "./i18n.js";

export function installApplicationMenu(): void {
  const template: MenuItemConstructorOptions[] = [
    {
      // Your application owns this heading, so translate it directly.
      label: translate("menu.edit"),
      submenu: [
        // Leave labels off role items. Electron supplies their native actions;
        // electron-menu-i18next supplies their localized labels.
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "copy" },
        { role: "paste" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
  ];

  const localizedTemplate = localizeMenuTemplate(template, {
    t: translate,
    appName: app.name,
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate(localizedTemplate));
}
```

The template passes through these steps before the menu appears.

```text
normal Electron template
→ localizeMenuTemplate(...)
→ Menu.buildFromTemplate(...)
→ native application menu
```

For example, `{ role: "copy" }` keeps Electron's native Copy behavior and
accelerator. With Polish selected, the package adds `label: "Kopiuj"` before
Electron builds the menu.

### 4. Initialize everything at startup

Create or update `src/main.ts`:

```ts
import { app } from "electron";
import { initializeI18n } from "./i18n.js";
import { installApplicationMenu } from "./menu.js";

async function startApplication(): Promise<void> {
  await app.whenReady();

  // Replace "pl" with the user's saved language or your locale-selection logic.
  await initializeI18n("pl");
  installApplicationMenu();

  // Create your BrowserWindow here.
}

void startApplication().catch((error: unknown) => {
  console.error("Failed to start the application:", error);
  app.quit();
});
```

The menu is now built with Polish role labels. When the language changes, call
`i18next.changeLanguage(...)` and run `installApplicationMenu()` again because
native menus must be rebuilt to display new labels.

Rebuild from the original template each time. Reusing the localized copy
would preserve the previous language's labels as explicit overrides.

```ts
import i18next from "i18next";
import { installApplicationMenu } from "./menu.js";

export async function changeLanguage(language: string): Promise<void> {
  await i18next.changeLanguage(language);
  installApplicationMenu();
}
```

### Using JavaScript instead

The API is the same in plain JavaScript:

- Remove TypeScript annotations such as `: string` and
  `MenuItemConstructorOptions[]`.
- Use `.js` files with `"type": "module"`, or use `.mjs`.
- For CommonJS, load the package with
  `require("@solisware/electron-menu-i18next")`.

```js
const { getRoleLabel, localizeMenuTemplate } = require("@solisware/electron-menu-i18next");
```

## Translation keys

For a role such as `quit`, the default key is `menu.roles.quit`. The helper
uses the first available label in the following order.

1. An explicit template label, even an empty string. This skips the lookup.
2. An i18next translation, including any configured fallback languages.
3. A custom fallback such as `fallbackLabels.quit`.
4. The built-in English label from `DEFAULT_ROLE_LABELS`.
5. The role name itself for an unknown role.

Use `{{appName}}` in translations or fallback labels to insert your application
name. For example, `Zakończ {{appName}}` becomes **Zakończ Notes** when
`appName` is `"Notes"`. Menu labels use plain text, so an ampersand in a name
like `Tom & Jerry` stays an ampersand. Other i18next calls keep their usual
escaping settings.

The `menu` resource is also yours to extend with labels for custom items. By
default, the helper reads `menu.roles.*`. You can translate the other keys
directly with i18next.

```json
{
  "menu": {
    "tools": "Narzędzia",
    "exportNotes": "Eksportuj notatki…",
    "roles": {
      "copy": "Kopiuj",
      "quit": "Zakończ {{appName}}"
    }
  }
}
```

```ts
const toolsLabel = t("menu.tools");
```

## API

### `localizeMenuTemplate(template, options, buildMenu?)`

Recursively walks a `MenuItemConstructorOptions[]` tree (including nested `submenu` arrays) and sets `label` for any item that has a `role` but no `label`. Items with an explicit `label` are left untouched, including `label: ""`; localization and fallback labels apply only when `label` is missing or `undefined`. With two arguments, it returns a localized copy and preserves the original template unchanged.

Pass `Menu.buildFromTemplate` as the optional third argument to return a built native menu instead. The package then recursively localizes any role items Electron generated implicitly, including nested descendants, while preserving explicit labels from the original template.

### `getRoleLabel(role, options)`

Looks up the localized label for a single role — useful for tray menus or context menus built by hand instead of a full template.

```ts
import { app } from "electron";
import i18next from "i18next";
import { getRoleLabel } from "@solisware/electron-menu-i18next";

const quitLabel = getRoleLabel("quit", {
  t: i18next.t.bind(i18next),
  keyPrefix: "nativeMenu",
  appName: app.name,
  fallbackLabels: { quit: "Exit {{appName}}" },
});
```

### `options`

Both functions accept the same `LocalizeMenuOptions` object.

| Option | Type | Default | Description |
|---|---|---|---|
| `t` | `TFunction` | required | An i18next translator, such as `i18next.t.bind(i18next)` or the result of `i18next.getFixedT(...)` |
| `keyPrefix` | `string` | `"menu.roles"` | Key path before the role name, such as `nativeMenu` in `nativeMenu.quit` |
| `appName` | `string` | — | Interpolated into labels like `"About {{appName}}"`; when omitted, app-name roles use generic labels such as `"About"` and `"Quit"` |
| `fallbackLabels` | `Partial<Record<string, string>>` | — | Per-role overrides used when a translation key is missing, merged over the built-in defaults |

### `DEFAULT_ROLE_LABELS`

The built-in English fallback map, exported in case you want to seed your own locale files from it.

### Generated API reference

To build the TypeDoc API reference from a repository checkout, use Node.js 24.

```bash
npm ci
npm run docs
```

Open `docs/index.html` in a browser to browse the exported functions,
interfaces, configuration properties, parameters, return types, and constants.
The generated directory is intentionally not committed; CI rebuilds it to keep
the public API documentation valid and uploads the complete static site as a
versioned workflow artifact.

## Fully working Electron examples

The repository includes two runnable examples with one integration pattern per
example:

- [Basic template localization](./examples/basic/README.md) demonstrates the
  two-argument overload with equivalent JavaScript/CommonJS and TypeScript/ESM
  implementations.
- [Electron-generated submenus](./examples/generated-submenus/README.md)
  demonstrates the three-argument builder overload in a focused TypeScript
  application.

## Why not just use Electron's OS-level localization?

Your application may use a different language from the operating system. Using the same i18next instance for your menus and application UI lets users switch languages consistently. Electron still handles native commands and keyboard shortcuts.

## Frequently asked questions

### How do I translate Electron menu roles with i18next?

Initialize i18next in the main process, pass its `t` function and your Electron
menu template to `localizeMenuTemplate`, then pass the returned template to
`Menu.buildFromTemplate`. Translation keys default to `menu.roles.<role>`.

### Does this replace Electron's native menu roles?

No. Items retain their `role`, so Electron still provides the native command,
platform integration, and accelerator. The helper supplies labels for template
items before the build and for generated items when you pass the builder.

### Can it translate custom Electron menu items?

Use i18next directly for custom items, such as
`{ label: t("menu.export"), click: exportData }`. The helper preserves every
explicit label and only fills in labels missing from role-based items.

### Can it localize tray menus and context menus?

Yes. Use `localizeMenuTemplate` for a complete nested template or
`getRoleLabel` when constructing an individual tray or context-menu item.

### How do I update the menu after changing language?

Call `i18next.changeLanguage(...)`, localize the original template again, and
rebuild the native menu. Electron menus do not automatically react to an
i18next language change.

### Does the package depend on Electron?

No. It uses a structural `MenuTemplateItem` type, so Electron is not a runtime
or peer dependency. Your Electron `MenuItemConstructorOptions[]` template is
compatible with the helper.

## Contributing

Development setup, commands, test organization, and pull-request guidance are
documented in [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

Security policy and vulnerability-reporting guidance are documented in
[SECURITY.md](./SECURITY.md).

## License

MIT © [SolisWare](https://github.com/SolisWare) and contributors.
See the [LICENSE](./LICENSE) file in the project root directory for details.
