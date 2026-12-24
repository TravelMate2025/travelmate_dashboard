import { describe, expect, it } from "vitest";
import { destinationChoices, destinationProblem, displayLink, slugFrom, slugProblem } from "./rules";

describe("slugFrom", () => {
  it("makes a short link from the name", () => {
    expect(slugFrom("Staff shirts Dec 2026")).toBe("staff-shirts-dec-2026");
    expect(slugFrom("  Café & Bar!! ")).toBe("cafe-bar");
    expect(slugFrom("x".repeat(60))).toHaveLength(40);
  });
});

describe("slugProblem (same rules as the backend)", () => {
  it.each(["staff-shirts", "abc", "flights2027"])("accepts %s", (slug) => expect(slugProblem(slug)).toBeNull());
  it.each(["ab", "-shirts", "shirts-", "staff--shirts", "Staff", "staff shirts", "a".repeat(41)])("rejects %s", (slug) =>
    expect(slugProblem(slug)).toMatch(/3 to 40/),
  );
  it("rejects reserved words", () => expect(slugProblem("admin")).toMatch(/reserved/));
});

describe("destinationProblem", () => {
  const hosts = ["travelmateglo.com", "www.travelmateglo.com"];
  it("accepts our pages", () => {
    expect(destinationProblem("https://travelmateglo.com/?tab=flights", hosts)).toBeNull();
  });
  it.each(["https://evil.com/", "http://travelmateglo.com/", "travelmateglo.com", "javascript:alert(1)"])("rejects %s", (url) =>
    expect(destinationProblem(url, hosts)).not.toBeNull(),
  );
});

describe("destinationChoices and displayLink", () => {
  it("builds quick picks on this environment's site", () => {
    expect(destinationChoices("https://testing.travelmateglo.com").map((c) => c.url)).toEqual([
      "https://testing.travelmateglo.com/",
      "https://testing.travelmateglo.com/?tab=flights",
      "https://testing.travelmateglo.com/?tab=stays",
    ]);
    expect(displayLink("https://travelmateglo.com/q/staff-shirts")).toBe("travelmateglo.com/q/staff-shirts");
  });
});
