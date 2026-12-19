import { describe, expect, it } from "vitest";
import { NAV_GROUPS, NAV_ITEMS } from "@/lib/navigation";

describe("navigation registry", () => {
  it("contains all 9 unique routes across defined groups", () => {
    const ids = new Set(NAV_ITEMS.map((item) => item.id));
    const hrefs = new Set(NAV_ITEMS.map((item) => item.href));
    const groupIds = new Set(NAV_GROUPS.map((group) => group.id));

    expect(NAV_ITEMS).toHaveLength(9);
    expect(ids.size).toBe(9);
    expect(hrefs.size).toBe(9);
    expect(NAV_ITEMS.every((item) => groupIds.has(item.group))).toBe(true);
  });
});
