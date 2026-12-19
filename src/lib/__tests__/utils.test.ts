import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn utility", () => {
  it("merges conditional Tailwind classes cleanly", () => {
    expect(cn("px-4 py-2", "px-6", false && "hidden")).toBe("py-2 px-6");
  });
});
