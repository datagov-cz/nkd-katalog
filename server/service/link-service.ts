import { safeHref } from "../html/escape.ts";

export function createLinkService(template: string): LinkService {
  if (template === "") {
    return {
      wrapLink: (url) => safeHref(url),
    }
  }
  return {
    wrapLink: (url) => substituteToTemplate(template, url),
  };
}

export interface LinkService {

  /**
   * Returns null when there is no template and the URL is not safe for a link.
   */
  wrapLink(url: string): string | null;

}

function substituteToTemplate(template: string, url: string): string {
  return template.replace("{}", encodeURIComponent(url));
}
