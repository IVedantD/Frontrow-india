import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { hasStarted } from "@/lib/booking-rules";
import { CATEGORIES, type EventRow } from "@/lib/events";

const tooltip = {
  contentStyle: {
    background: "var(--color-popover)",
    border: "1px solid var(--color-border)",
    borderRadius: 12,
    color: "var(--color-foreground)",
  },
  itemStyle: { color: "var(--color-foreground)" },
  labelStyle: { color: "var(--color-foreground)" },
  wrapperStyle: { zIndex: 20 },
  cursor: { fill: "var(--color-muted)" },
};

export function AdminAnalytics({ events }: { events: EventRow[] }) {
  const byCategory = CATEGORIES.map((c) => {
    const list = events.filter((e) => e.category === c);
    return {
      category: c,
      events: list.length,
      seats: list.reduce((s, e) => s + e.seats_available, 0),
    };
  });
  const past = events.filter((e) => hasStarted(e)).length;
  const split = [
    { name: "Upcoming", value: events.length - past, fill: "var(--color-primary)" },
    { name: "Past", value: past, fill: "var(--color-muted-foreground)" },
  ];
  return (
    <section className="mt-8 grid gap-4 lg:grid-cols-[2fr_1fr]">
      <div className="rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-bold">Open seats by category</h2>
        <p className="text-xs text-muted-foreground">
          Bars show seats still available; hover for event counts.
        </p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory} margin={{ left: -10 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              <XAxis
                dataKey="category"
                tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                {...tooltip}
                formatter={(v: number, n: string) => [
                  v.toLocaleString("en-IN"),
                  n === "seats" ? "Open seats" : "Events",
                ]}
              />
              <Bar dataKey="seats" fill="var(--color-primary)" radius={[8, 8, 0, 0]} />
              <Bar dataKey="events" fill="var(--color-accent)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-bold">Upcoming vs past</h2>
        <div className="relative mt-4 h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={split}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                stroke="none"
              >
                {split.map((s) => (
                  <Cell key={s.name} fill={s.fill} />
                ))}
              </Pie>
              <Tooltip {...tooltip} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-2xl font-bold">{events.length}</p>
              <p className="text-xs text-muted-foreground">events</p>
            </div>
          </div>
        </div>
        <ul className="mt-3 flex justify-center gap-4 text-sm">
          {split.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: s.fill }} />
              {s.name} · {s.value}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
