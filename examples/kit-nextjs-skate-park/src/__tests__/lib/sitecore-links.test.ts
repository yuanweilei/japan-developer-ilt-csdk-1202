import { addSiteNameToInternalLinks } from "../../lib/sitecore-links";

describe("addSiteNameToInternalLinks", () => {
  it("adds the site name to internal links and rich text anchors", () => {
    const data = {
      link: { value: { href: "/About?tab=info#contact" } },
      content: { value: '<p><a href="/Contact">Contact</a></p>' },
      navigation: { Href: "/Products" },
    };

    expect(addSiteNameToInternalLinks(data, "siteA")).toEqual({
      link: { value: { href: "/siteA/About?tab=info#contact" } },
      content: { value: '<p><a href="/siteA/Contact">Contact</a></p>' },
      navigation: { Href: "/siteA/Products" },
    });
    expect(data.link.value.href).toBe("/About?tab=info#contact");
  });

  it("preserves external, media, asset, and already-prefixed links", () => {
    const data = {
      externalLink: { linktype: "external", href: "https://example.com/About" },
      mediaLink: { linktype: "media", href: "/-/media/document.pdf" },
      asset: { href: "/images/logo.svg" },
      existingSitePrefix: { href: "/siteA/About" },
      externalRichTextLink: '<a href="https://example.com/About">External</a>',
    };

    expect(addSiteNameToInternalLinks(data, "siteA")).toEqual(data);
  });
});
