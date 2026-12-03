const RICH_TEXT_LINK_PATTERN = /(<a\b[^>]*?\bhref\s*=\s*)(["'])(.*?)\2/gi;
const FILE_EXTENSION_PATTERN = /\.[a-z\d]{1,10}$/i;
const NON_PAGE_PATH_PREFIXES = ["/api/", "/_next/", "/sitecore/", "/-/"];

function addSiteNameToHref(href: string, siteName: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) {
    return href;
  }

  const suffixIndex = href.search(/[?#]/);
  const pathname = suffixIndex < 0 ? href : href.slice(0, suffixIndex);
  const suffix = suffixIndex < 0 ? "" : href.slice(suffixIndex);

  if (
    NON_PAGE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    FILE_EXTENSION_PATTERN.test(pathname)
  ) {
    return href;
  }

  const firstPathSegment = pathname.split("/").filter(Boolean)[0];
  if (firstPathSegment === siteName) {
    return href;
  }

  return `/${siteName}${pathname}${suffix}`;
}

function addSiteNameToRichText(html: string, siteName: string): string {
  return html.replace(
    RICH_TEXT_LINK_PATTERN,
    (_match, attribute, quote, href) => {
      return `${attribute}${quote}${addSiteNameToHref(href, siteName)}${quote}`;
    },
  );
}

function isPlainObject(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function transformValue(
  value: unknown,
  siteName: string,
  visited: WeakMap<object, unknown>,
): unknown {
  if (typeof value === "string") {
    return addSiteNameToRichText(value, siteName);
  }

  if (Array.isArray(value)) {
    const existing = visited.get(value);
    if (existing) {
      return existing;
    }

    const transformed: unknown[] = [];
    visited.set(value, transformed);
    value.forEach((item) =>
      transformed.push(transformValue(item, siteName, visited)),
    );
    return transformed;
  }

  if (!value || typeof value !== "object" || !isPlainObject(value)) {
    return value;
  }

  const existing = visited.get(value);
  if (existing) {
    return existing;
  }

  const transformed: Record<string, unknown> = Object.create(
    Object.getPrototypeOf(value),
  );
  visited.set(value, transformed);

  const linkType =
    typeof value.linktype === "string"
      ? value.linktype.toLowerCase()
      : undefined;
  const shouldRewriteHref = linkType !== "external" && linkType !== "media";

  Object.entries(value).forEach(([key, child]) => {
    if (
      shouldRewriteHref &&
      key.toLowerCase() === "href" &&
      typeof child === "string"
    ) {
      transformed[key] = addSiteNameToHref(child, siteName);
    } else {
      transformed[key] = transformValue(child, siteName, visited);
    }
  });

  return transformed;
}

export function addSiteNameToInternalLinks<T>(value: T, siteName: string): T {
  return transformValue(value, siteName, new WeakMap()) as T;
}
