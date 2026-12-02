import { describe, it, expect } from "vitest";
import { availability } from "@/lib/pono";

const base = { status: "published", starts_at: "2030-01-01T00:00:00Z", ends_at: "2030-01-01T04:00:00Z" };
const t = (price: number, quantity: number, sold: number) => ({ id: "x", name: "GA", price_cents: price, quantity, sold, sales_end_at: null, sort_order: 0 });
const now = new Date("2029-06-01");

describe("availability", () => {
  it("is sold out when every ticket is sold", () => expect(availability({ ...base, ticket_types: [t(4500, 100, 100)] }, now)).toBe("Sold Out"));
  it("offers a waitlist when sold out with waitlist on", () => expect(availability({ ...base, status: "waitlist", ticket_types: [t(4500, 10, 10)] }, now)).toBe("Waitlist Available"));
  it("is selling fast at 70% sold", () => expect(availability({ ...base, ticket_types: [t(4500, 100, 75)] }, now)).toBe("Selling Fast"));
  it("is almost sold out at 90% sold", () => expect(availability({ ...base, ticket_types: [t(4500, 100, 92)] }, now)).toBe("Almost Sold Out"));
  it("is free registration when all tickets are free", () => expect(availability({ ...base, ticket_types: [t(0, 100, 5)] }, now)).toBe("Free Registration"));
  it("is completed after it ends", () => expect(availability({ ...base, ticket_types: [t(4500, 100, 5)] }, new Date("2031-01-01"))).toBe("Completed"));
  it("is cancelled when cancelled", () => expect(availability({ ...base, status: "cancelled", ticket_types: [t(4500, 100, 5)] }, now)).toBe("Cancelled"));
});
