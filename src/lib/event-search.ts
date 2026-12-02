import { z } from "zod";
import { fallback } from "@tanstack/zod-adapter";

export const eventSearchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  city: fallback(z.string(), "").default(""),
  province: fallback(z.string(), "").default(""),
  category: fallback(z.string(), "").default(""),
  from: fallback(z.string(), "").default(""),
  to: fallback(z.string(), "").default(""),
  maxPrice: fallback(z.number(), 0).default(0),
  free: fallback(z.boolean(), false).default(false),
  featured: fallback(z.boolean(), false).default(false),
  available: fallback(z.boolean(), false).default(false),
  sort: fallback(z.string(), "date").default("date"),
  view: fallback(z.string(), "grid").default("grid"),
  month: fallback(z.string(), "").default(""),
});
