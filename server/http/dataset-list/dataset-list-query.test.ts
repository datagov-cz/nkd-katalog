import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { createNavigationService } from "../../service/navigation-service.ts";
import { parseDatasetListQuery } from "./dataset-list-query.ts";

describe("Dataset list query", () => {

  const navigation = createNavigationService().view("en", "").setNavigationData({
    path: "",
    query: { "temporal-start": "start", "temporal-end": "end" },
    argument: {},
  });

  it("Valid dates are accepted.", () => {
    const actual = parseDatasetListQuery(
      navigation, { start: "2024-02-29", end: "2026-12-31" });
    assert.strictEqual(actual.temporalStart, "2024-02-29");
    assert.strictEqual(actual.temporalEnd, "2026-12-31");
  });

  it("Invalid dates are ignored.", () => {
    const values = [
      "2026-02-30",
      "2026-13-01",
      "2026-1-1",
      "2026-01-01\n",
      "",
      "] OR publisher:[* TO *] OR temporal_start:[* TO 2026-01-01",
      ["2026-01-01", "2026-01-02"],
    ];
    for (const value of values) {
      const actual = parseDatasetListQuery(
        navigation, { start: value, end: value });
      assert.strictEqual(actual.temporalStart, null);
      assert.strictEqual(actual.temporalEnd, null);
    }
    const missing = parseDatasetListQuery(navigation, {});
    assert.strictEqual(missing.temporalStart, null);
    assert.strictEqual(missing.temporalEnd, null);
  });

});
