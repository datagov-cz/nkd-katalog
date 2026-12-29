import {
  hasRequestFailed, HttpFailed, type HttpConnector,
} from "../connector/http-connector.ts";
import logger from "../logger.ts";
import { schedule } from "../service/scheduling.ts";

const RETRY_MS = 5_000;

type Content = { cs: string, en: string };

/**
 * Part of a page, like header, loaded from an external source.
 */
export interface HtmlPartial {

  /**
   * Load the content and keep it up to date.
   * When the first load fails, the content is empty until a retry succeeds.
   */
  initialize(http: HttpConnector, baseUrl: string): Promise<void>;

  /**
   * Load new version of the content, on failure keep the current one.
   * @returns False when the load has failed.
   */
  update(http: HttpConnector, baseUrl: string): Promise<boolean>;

  html(language: "cs" | "en"): string;
}

/**
 * @param name Used in a file name, e.g. "header" for "header.cs.html".
 */
export function createHtmlPartial(name: string): HtmlPartial {
  let content: Content = { cs: "", en: "" };

  async function update(http: HttpConnector, baseUrl: string) {
    try {
      const [cs, en] = await Promise.all([
        fetchHtml(http, `${baseUrl}${name}.cs.html`),
        fetchHtml(http, `${baseUrl}${name}.en.html`),
      ]);
      // Replace both languages at once, so they are of the same version.
      content = { cs, en };
      return true;
    } catch (error) {
      logger.warn(error, `Can't load ${name}, keeping the current version.`);
      return false;
    }
  }

  async function updateUntilLoaded(http: HttpConnector, baseUrl: string) {
    if (await update(http, baseUrl)) {
      return;
    }
    setTimeout(() => updateUntilLoaded(http, baseUrl), RETRY_MS);
  }

  return {
    async initialize(http, baseUrl) {
      await updateUntilLoaded(http, baseUrl);
      schedule({ minutes: 5 }, async () => {
        await update(http, baseUrl);
      });
    },
    update,
    html: (language) => content[language],
  };
}

async function fetchHtml(http: HttpConnector, url: string): Promise<string> {
  const response = await http.fetch(url);
  if (hasRequestFailed(response)) {
    throw new HttpFailed(response, url);
  }
  const html = await response.text();
  if (html.trim() === "") {
    throw new Error(`Empty content: ${url}`);
  }
  return html;
}
