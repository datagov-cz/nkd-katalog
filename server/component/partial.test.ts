import { describe, test } from "node:test";
import assert from "node:assert/strict";

import type { HttpConnector } from "../connector/http-connector.ts";
import { createHtmlPartial } from "./partial.ts";

const URL_BASE = "http://localhost/";

/**
 * Stand-in connector, a missing file is reported as 404 with an error page.
 */
function createHttp(files: Record<string, string>): HttpConnector {
  return {
    fetch: async (url) => {
      const content = files[url.replace(URL_BASE, "")];
      return {
        status: content === undefined ? 404 : 200,
        json: async () => ({}),
        text: async () => content ?? "Not found",
      };
    },
  };
}

const VERSION_1 = createHttp({
  "header.cs.html": "cs-1",
  "header.en.html": "en-1",
});

describe("createHtmlPartial", () => {

  test("Load both languages.", async () => {
    const partial = createHtmlPartial("header");
    assert.equal(await partial.update(VERSION_1, URL_BASE), true);
    assert.equal(partial.html("cs"), "cs-1");
    assert.equal(partial.html("en"), "en-1");
  });

  test("Do not use an error page as the content.", async () => {
    const partial = createHtmlPartial("header");
    assert.equal(await partial.update(createHttp({}), URL_BASE), false);
    assert.equal(partial.html("cs"), "");
  });

  test("Keep both languages when one of them fails.", async () => {
    const partial = createHtmlPartial("header");
    await partial.update(VERSION_1, URL_BASE);
    for (const files of [
      { "header.cs.html": "cs-2" },
      { "header.cs.html": "cs-2", "header.en.html": "" },
    ]) {
      assert.equal(await partial.update(createHttp(files), URL_BASE), false);
      assert.equal(partial.html("cs"), "cs-1");
      assert.equal(partial.html("en"), "en-1");
    }
  });

  test("Keep the content when there is no response.", async () => {
    const partial = createHtmlPartial("header");
    await partial.update(VERSION_1, URL_BASE);
    const http: HttpConnector = {
      fetch: () => Promise.reject(new Error("Timeout")),
    };
    assert.equal(await partial.update(http, URL_BASE), false);
    assert.equal(partial.html("cs"), "cs-1");
  });

});
