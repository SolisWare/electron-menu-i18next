<!--
Copyright (c) 2026 SolisWare and contributors.

All rights reserved. Licensed under the MIT license.
See the LICENSE file in the project root directory for details.
-->

# Electron-generated submenus example

This runnable TypeScript example demonstrates the three-argument
`localizeMenuTemplate` overload. It is intended for Electron roles such as
`appMenu`, `fileMenu`, `editMenu`, `viewMenu`, and `windowMenu` that can generate
their own submenu items during `Menu.buildFromTemplate`.

The example adds the application menu on macOS and the Window menu on all platforms.

```ts
const template: MenuItemConstructorOptions[] = [
  ...(process.platform === "darwin"
    ? [{ role: "appMenu" } satisfies MenuItemConstructorOptions]
    : []),
  { role: "windowMenu" },
];
```

Pass Electron's builder as the third argument to localize generated commands.
The result is a built menu ready to install.

```ts
const menu = localizeMenuTemplate(
  template,
  {
    t: translate,
    appName: app.name,
  },
  Menu.buildFromTemplate,
);
Menu.setApplicationMenu(menu);
```

Keep the original role spelling in your locale files. For example, the
[Polish translations](./src/locales/pl.json) use `menu.roles.hideOthers`
for **Ukryj pozostałe**, even though Electron returns `hideothers` on the
built item. If you supply an existing `Menu` as a submenu, the helper
leaves its contents unchanged.

Use the [basic example](../basic/README.md) instead when all role items are
explicitly present in the template and you only need the two-argument overload.

## Run the example

The example uses Electron 43 and requires Node.js 22.12 or newer.

```bash
# From the repository root
npm ci
npm run build

cd examples/generated-submenus
npm ci
npm start
```

For demonstration purposes, the example selects English when Electron's locale
begins with `en` and Polish otherwise. Replace that line in `src/main.mts` with
your application's own supported-locale logic or saved language preference.
