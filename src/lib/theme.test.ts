import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseTheme, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

describe("parseTheme", () => {
  it("الداكن فقط حين يُحفظ صراحة", () => {
    assert.equal(parseTheme("dark"), "dark");
  });

  it("أي قيمة أخرى تعني الفاتح", () => {
    for (const value of [null, undefined, "", "light", "Dark", "auto"]) {
      assert.equal(parseTheme(value), "light", String(value));
    }
  });
});

describe("THEME_INIT_SCRIPT", () => {
  type FakeRoot = { attrs: Record<string, string>; setAttribute(name: string, value: string): void };

  function run(storage: { getItem(key: string): string | null }) {
    const root: FakeRoot = {
      attrs: { "data-theme": "light" },
      setAttribute(name, value) {
        this.attrs[name] = value;
      },
    };
    new Function("document", "localStorage", THEME_INIT_SCRIPT)({ documentElement: root }, storage);
    return root.attrs;
  }

  it("يطبّق الداكن المحفوظ ويعلّم وجود JavaScript", () => {
    const attrs = run({ getItem: (key) => (key === THEME_STORAGE_KEY ? "dark" : null) });
    assert.equal(attrs["data-theme"], "dark");
    assert.equal(attrs["data-js"], "");
  });

  it("بلا اختيار محفوظ يبقى الفاتح", () => {
    assert.equal(run({ getItem: () => null })["data-theme"], "light");
  });

  it("إن تعذّر التخزين يبقى الفاتح", () => {
    const attrs = run({
      getItem: () => {
        throw new Error("blocked");
      },
    });
    assert.equal(attrs["data-theme"], "light");
    assert.equal(attrs["data-js"], "");
  });
});
