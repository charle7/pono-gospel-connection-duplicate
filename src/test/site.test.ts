import { describe, expect, it } from "vitest";
import { publicSiteUrl } from "@/lib/site";

describe("customer ticket links", () => {
  it("opens buying on the public Vercel website rather than Lovable", () => {
    expect(publicSiteUrl("/events/gospel-across-nations#tickets")).toBe(
      "https://pono-gospel-connection-duplicate.vercel.app/events/gospel-across-nations#tickets",
    );
  });
});
