/**
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */
import assert from "node:assert/strict";

import { localizeMenuTemplate } from "@solisware/electron-menu-i18next";
import { test } from "../../framework/test-framework.mjs";
import { createTranslator } from "../../utils/translator.mjs";

test("preserves an explicitly empty label", () => {
  const localizedTemplate = localizeMenuTemplate(
    [{ role: "copy", label: "" }],
    { t: createTranslator({ "menu.roles.copy": "Kopiuj" }) },
  );

  assert.equal(localizedTemplate[0].label, "");
});

test("preserves a custom explicit label", () => {
  const localizedTemplate = localizeMenuTemplate(
    [{ role: "copy", label: "Duplicate" }],
    { t: createTranslator({ "menu.roles.copy": "Kopiuj" }) },
  );

  assert.equal(localizedTemplate[0].label, "Duplicate");
});

test("does not call the translator for an explicitly labeled item", () => {
  let callCount = 0;
  const t = () => {
    callCount += 1;
    return "Unexpected";
  };

  localizeMenuTemplate([{ role: "copy", label: "Duplicate" }], { t });

  assert.equal(callCount, 0);
});

test("preserves items without roles", () => {
  const click = () => {};
  const template = [{ label: "Preferences", enabled: false, click }];

  const localizedTemplate = localizeMenuTemplate(template, {
    t: createTranslator(),
  });

  assert.deepEqual(localizedTemplate[0], template[0]);
  assert.equal(localizedTemplate[0].click, click);
});

test("preserves a non-array submenu", () => {
  const submenu = { kind: "ElectronMenu" };
  const template = [{ label: "Window", submenu }];

  const localizedTemplate = localizeMenuTemplate(template, {
    t: createTranslator(),
  });

  assert.equal(localizedTemplate[0].submenu, submenu);
});

test("preserves explicit template labels when given a menu builder", () => {
  const builtMenu = {
    items: [{ role: "copy", label: "Duplicate" }],
  };

  const menu = localizeMenuTemplate(
    [{ role: "copy", label: "Duplicate" }],
    { t: createTranslator({ "menu.roles.copy": "Kopiuj" }) },
    () => builtMenu,
  );

  assert.equal(menu.items[0].label, "Duplicate");
});

test("preserves explicit labels when a builder reorders submenus with the same role", () => {
  const template = [
    { id: "generated", role: "editMenu" },
    { id: "custom", role: "editMenu", submenu: [{ role: "copy", label: "Duplicate" }] },
  ];
  const menu = localizeMenuTemplate(
    template,
    { t: createTranslator({ "menu.roles.copy": "Kopiuj" }) },
    ([generated, custom]) => ({
      items: [
        { ...custom, role: "editmenu", submenu: { items: custom.submenu } },
        { ...generated, role: "editmenu", submenu: { items: [{ role: "copy", label: "Copy" }] } },
      ],
    }),
  );

  assert.equal(menu.items[0].submenu.items[0].label, "Duplicate");
  assert.equal(menu.items[1].submenu.items[0].label, "Kopiuj");
});

test("preserves nested explicit labels after separator removal and reordering without IDs", () => {
  const template = [{
    label: "Tools",
    submenu: [
      { type: "separator" },
      { role: "editMenu" },
      { label: "Custom", submenu: [{ role: "copy", label: "" }] },
    ],
  }];
  const menu = localizeMenuTemplate(
    template,
    { t: createTranslator({ "menu.roles.copy": "Kopiuj" }) },
    ([tools]) => {
      const [, edit, custom] = tools.submenu;
      const items = [
        { label: custom.label, submenu: { items: custom.submenu } },
        { ...edit, role: "editmenu", submenu: { items: [{ role: "copy" }] } },
      ];
      return { items: [{ label: tools.label, submenu: { items } }] };
    },
  );

  const [custom, edit] = menu.items[0].submenu.items;
  assert.equal(custom.submenu.items[0].label, "");
  assert.equal(edit.submenu.items[0].label, "Kopiuj");
});

test("protects explicit children of indistinguishable anonymous parents", () => {
  const menu = localizeMenuTemplate(
    [
      { role: "editMenu" },
      { role: "editMenu", submenu: [{ role: "copy", label: "Duplicate" }] },
    ],
    { t: createTranslator({ "menu.roles.copy": "Kopiuj", "menu.roles.paste": "Wklej" }) },
    ([edit, custom]) => ({
      items: [
        { ...custom, submenu: { items: custom.submenu } },
        { ...edit, submenu: { items: [{ role: "copy", label: "Copy" }, { role: "paste" }] } },
      ],
    }),
  );

  assert.equal(menu.items[0].submenu.items[0].label, "Duplicate");
  assert.deepEqual(menu.items[1].submenu.items.map((item) => item.label), ["Kopiuj", "Wklej"]);
});
