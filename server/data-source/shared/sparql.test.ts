import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { isSafeSparqlIri } from "./sparql.ts";

describe("SPARQL", () => {

  it("Accept absolute HTTP IRI.", () => {
    const values = [
      "http://example.cz/1",
      "https://data.gov.cz/zdroj/datové-sady/00007064/a?b=c&d=(e)#f",
    ];
    for (const value of values) {
      assert.strictEqual(isSafeSparqlIri(value), true);
    }
  });

  it("Reject invalid IRI.", () => {
    const values = [
      "x> . } # INJECTED",
      "https://example.cz/> . } # INJECTED",
      "https://example.cz/a b",
      "https://example.cz/\n",
      "https://example.cz/\\u003e",
      "javascript:alert(1)",
      "/relative",
      "", null, undefined,
      ["https://example.cz/1", "https://example.cz/2"],
    ];
    for (const value of values) {
      assert.strictEqual(isSafeSparqlIri(value), false);
    }
  });

});
