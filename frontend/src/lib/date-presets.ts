import { format, addDays } from "date-fns";

export type DatePreset = "today" | "tomorrow" | "weekend";
export const DATE_PRESETS: { key: DatePreset; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "weekend", label: "This weekend" },
];

/** Local yyyy-MM-dd range for a quick-date chip. Weekend = coming Sat–Sun (today if already weekend). */
export function presetRange(p: DatePreset, now = new Date()): { from: string; to: string } {
  const d = (x: Date) => format(x, "yyyy-MM-dd");
  if (p === "today") return { from: d(now), to: d(now) };
  if (p === "tomorrow") {
    const t = addDays(now, 1);
    return { from: d(t), to: d(t) };
  }
  const day = now.getDay(); // 0 Sun … 6 Sat
  if (day === 0) return { from: d(now), to: d(now) };
  const sat = day === 6 ? now : addDays(now, 6 - day);
  return { from: d(sat), to: d(addDays(sat, 1)) };
}
