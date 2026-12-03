import { describe, expect, it } from "vitest";
import { hostedMediaUrl, withHostedMediaUrls } from "@/lib/media";

const assetPath = "/__l5e/assets-v1/86863221-1f54-4b66-bc11-d413b587302a/chris-tomlin.webp";
const absoluteAssetUrl = `https://pono-gospel-connection.lovable.app${assetPath}`;

describe("hosted media URLs", () => {
  it("makes Lovable asset paths absolute for Vercel and other external hosts", () => {
    expect(hostedMediaUrl(assetPath)).toBe(absoluteAssetUrl);
  });

  it("leaves external URLs and empty images unchanged", () => {
    const youtube = "https://i.ytimg.com/vi/Y-4NFvI5U9w/maxresdefault.jpg";
    expect(hostedMediaUrl(youtube)).toBe(youtube);
    expect(hostedMediaUrl(null)).toBeNull();
  });

  it("resolves images nested in events, artists and slides without changing other content", () => {
    const result = withHostedMediaUrls({
      title: "Pono",
      events: [{ poster_url: assetPath, banner_url: null }],
      slides: [{ image_url: assetPath, events: { poster_url: assetPath } }],
    });

    expect(result.events[0]?.poster_url).toBe(absoluteAssetUrl);
    expect(result.events[0]?.banner_url).toBeNull();
    expect(result.slides[0]?.image_url).toBe(absoluteAssetUrl);
    expect(result.slides[0]?.events.poster_url).toBe(absoluteAssetUrl);
    expect(result.title).toBe("Pono");
  });
});
