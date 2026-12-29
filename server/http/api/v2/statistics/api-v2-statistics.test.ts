import { describe, it } from "node:test";
import assert from "node:assert/strict";

import createHandler from "./api-v2-statistics.mjs";

describe("Statistics API", () => {

  async function request(query: Record<string, string | string[]>) {
    const requestedLanguages: string[] = [];
    const { handler } = createHandler({
      solrDataset: {
        async fetchStatistics(language: string) {
          requestedLanguages.push(language);
          return { datasetsCount: 1, keywordsCount: 2, publishersCount: 3 };
        },
      },
      solrApplication: {
        async fetchApplicationsCount() { return 4; },
      },
    } as any);
    const result = { status: 0, payload: null, requestedLanguages };
    const reply = {
      code(status: number) { result.status = status; return reply; },
      header() { return reply; },
      send(payload: any) { result.payload = payload; },
    };
    await handler({ query }, reply);
    return result;
  }

  it("Supported language is used, default is Czech.", async () => {
    const expected = {
      numberOfDatasets: 1, numberOfKeywords: 2,
      numberOfPublishers: 3, numberOfApplications: 4,
    };
    for (const [query, language] of [
      [{}, "cs"], [{ language: "cs" }, "cs"], [{ language: "en" }, "en"],
    ] as const) {
      const actual = await request(query);
      assert.deepStrictEqual(actual, {
        status: 200, payload: { data: expected },
        requestedLanguages: [language],
      });
    }
  });

  it("Unsupported language is rejected without calling Solr.", async () => {
    for (const language of ["ATTACK", "", ["cs", "en"]]) {
      const actual = await request({ language });
      assert.deepStrictEqual(
        actual, { status: 400, payload: {}, requestedLanguages: [] });
    }
  });

});
