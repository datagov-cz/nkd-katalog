import { NavigationEntry } from "../service/navigation-service.ts";
import type { HttpConnector } from "../connector/http-connector.ts";
import { createHtmlPartial } from "./partial.ts";

const HEADER = createHtmlPartial("header");

export function initializeHeader(
  http: HttpConnector, baseUrl: string,
): Promise<void> {
  return HEADER.initialize(http, baseUrl);
}

export function headerHtml(navigation, language: "cs" | "en", query) {
  const template = HEADER.html(language);
  return injectLanguageSelector(template, navigation, language, query);
}

function injectLanguageSelector(
  template: string, navigation: NavigationEntry, language: "cs" | "en",
  query: Record<string, string | number | string[]>,
) {
  // We need to render for the other language not the current one.
  const otherLanguage = language === "cs" ? "en" : "cs";
  const label = otherLanguage === "cs" ? "Čeština" : "English";
  const url = navigation.changeLanguage(otherLanguage).linkFromServer(query);
  // TODO Add aria-label
  const selector = `<gov-button color="primary" type="base" size="l" href="${url}">${label}</gov-button>`;
  return template
    .replace(PLACEHOLDERS.language, selector)
    .replace(PLACEHOLDERS.languageMobile, selector);
}

const PLACEHOLDERS = {
  language: "<!-- SLOT:LANGUAGE -->",
  languageMobile: "<!-- SLOT:LANGUAGE=MOBILE -->",
};
