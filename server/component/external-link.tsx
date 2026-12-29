import type { ComponentChildren } from "preact";

import { safeHref } from "../html/escape.ts";

/**
 * Link to an address we can not trust.
 * When the address can not be used in a link we show it as a text instead.
 * For a link with only an icon, we keep the icon and show the address on hover.
 * An icon without any address is not rendered.
 */
export function ExternalLink({ href, iconOnly, children, ...attributes }: {
  href: string | null | undefined,
  iconOnly?: boolean,
  title?: string,
  rel?: string,
  target?: string,
  children: ComponentChildren,
}) {
  const safe = safeHref(href);
  if (safe !== null) {
    return <a href={safe} {...attributes}>{children}</a>;
  }
  if (iconOnly) {
    return href ? <span title={href}>{children}</span> : null;
  }
  return <>
    {href ? href : children}
  </>;
}
