import type { HttpConnector } from "../connector/http-connector.ts";
import { createHtmlPartial } from "./partial.ts";

const FOOTER = createHtmlPartial("footer");

export function initializeFooter(
  http: HttpConnector, baseUrl: string,
): Promise<void> {
  return FOOTER.initialize(http, baseUrl);
}

export function footerHtml(language: "cs" | "en") {
  return FOOTER.html(language);
}
