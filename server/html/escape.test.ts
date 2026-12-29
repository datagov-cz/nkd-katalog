import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { safeHref, toInlineJson } from "./escape.ts";

describe("Escape", () => {

  it("Inline JSON can not close a script element.", () => {
    const value = { name: "</script><script>alert(1)</script>" };
    const actual = toInlineJson(value);
    assert.ok(!actual.includes("<"));
    assert.deepStrictEqual(JSON.parse(actual), value);
  });

  it("Safe href rejects other than allowed schemes.", () => {
    const values = [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      " javascript:alert(1)",
      "\tjavascript:alert(1)",
      "java\tscript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      // Missing protocol is considered an invalid option.
      "www.example.cz",
      //
      "",
      null,
      undefined,
    ];
    for (const value of values) {
      assert.strictEqual(safeHref(value), null);
    }
  });

  it("Safe href keeps allowed addresses.", () => {
    const values = [
      "https://data.gov.cz/zdroj/datové-sady/1?a=b#c",
      "http://example.cz",
      "ftp://example.cz/data.csv",
    ];
    for (const value of values) {
      assert.strictEqual(safeHref(value), value);
    }
  });

});
