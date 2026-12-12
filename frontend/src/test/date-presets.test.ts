import { describe, expect, it } from "vitest";
import { presetRange } from "@/lib/date-presets";

const wed = new Date(2026, 11, 16, 12); // Wed 16 Dec 2026
describe("presetRange", () => {
  it("today", () =>
    expect(presetRange("today", wed)).toEqual({ from: "2026-12-16", to: "2026-12-16" }));
  it("tomorrow", () =>
    expect(presetRange("tomorrow", wed)).toEqual({ from: "2026-12-17", to: "2026-12-17" }));
  it("weekend from a weekday is the coming Sat–Sun", () =>
    expect(presetRange("weekend", wed)).toEqual({ from: "2026-12-19", to: "2026-12-20" }));
  it("weekend on Sunday is just today", () =>
    expect(presetRange("weekend", new Date(2026, 11, 20, 12))).toEqual({
      from: "2026-12-20",
      to: "2026-12-20",
    }));
});
