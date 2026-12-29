import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { toInlineJson } from "./escape.ts";

describe("Escape", () => {

  it("Inline JSON can not close a script element.", () => {
    const value = { name: "</script><script>alert(1)</script>" };
    const actual = toInlineJson(value);
    assert.ok(!actual.includes("<"));
    assert.deepStrictEqual(JSON.parse(actual), value);
  });

});
