import { describe, it } from "node:test";
import assert from "node:assert/strict";

import createHandler from "./api-v2-quality-presenter.mjs";

describe("Quality API", () => {

  it("Valid IRI is passed to the service.", async () => {
    const iri = "https://data.gov.cz/zdroj/datové-sady/1";
    const actual = await request({ iri });
    assert.strictEqual(actual.status, 200);
    assert.deepStrictEqual(actual.requestedIris, [iri]);
  });

  it("Invalid IRI is rejected without calling the service.", async () => {
    const queries = [
      {},
      { iri: "x> . } # INJECTED" },
    ];
    for (const query of queries) {
      const actual = await request(query);
      assert.deepStrictEqual(
        actual, { status: 400, payload: {}, requestedIris: [] });
    }
  });

});

async function request(query: Record<string, string | string[]>) {
  const requestedIris: string[] = [];
  const { handler } = createHandler({
    sparqlQuality: {
      async fetchQuality(_languages: string[], iri: string) {
        requestedIris.push(iri);
        return {};
      },
    },
  } as any);
  const result = { status: 0, payload: null, requestedIris };
  const reply = {
    code(status: number) { result.status = status; return reply; },
    header() { return reply; },
    send(payload: any) { result.payload = payload; },
  };
  await handler({ query }, reply);
  return result;
}
