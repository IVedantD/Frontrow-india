import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Animated "live show" backdrop: sweeping spotlights, a bouncing crowd of silhouettes,
 * equalizer bars and rising sparks. Pure CSS; respects prefers-reduced-motion and can be paused.
 */
const CROWD = Array.from({ length: 34 }, (_, i) => ({
  left: (i / 34) * 100 + ((i * 37) % 5) - 2,
  h: 70 + ((i * 53) % 50),
  delay: ((i * 0.137) % 0.9).toFixed(2),
  arm: i % 3 === 0,
}));
const SPARKS = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  delay: ((i * 0.61) % 6).toFixed(2),
  size: 3 + (i % 4),
}));
const BARS = Array.from({ length: 48 }, (_, i) => ((i * 0.083) % 1).toFixed(2));

export function LiveStage() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${paused ? "paused" : ""}`}
      aria-hidden="false"
    >
      <div className="absolute inset-0 grain opacity-40" />
      {/* spotlights */}
      {[12, 38, 62, 88].map((x, i) => (
        <div
          key={x}
          className="animate-beam absolute -top-10 h-[130%] w-40 opacity-40 blur-2xl"
          style={{
            left: `${x}%`,
            animationDelay: `${i * -1.7}s`,
            background: `linear-gradient(to bottom, ${i % 2 ? "var(--accent)" : "var(--primary)"}, transparent 75%)`,
            clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)",
          }}
        />
      ))}
      {/* sparks */}
      {SPARKS.map((s, i) => (
        <span
          key={i}
          className="animate-float absolute bottom-24 rounded-full bg-accent"
          style={{
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            boxShadow: "0 0 12px var(--accent)",
          }}
        />
      ))}
      {/* equalizer */}
      <div className="absolute inset-x-0 bottom-28 flex h-24 items-end justify-center gap-1.5 opacity-30">
        {BARS.map((d, i) => (
          <span
            key={i}
            className="animate-eq w-1.5 rounded-full bg-stage"
            style={{ height: "100%", animationDelay: `-${d}s` }}
          />
        ))}
      </div>
      {/* crowd, backlit */}
      <div className="absolute inset-x-0 bottom-6 h-48 bg-linear-to-t from-primary/50 via-accent/15 to-transparent blur-xl" />
      <div className="absolute inset-x-0 bottom-0 h-40">
        {CROWD.map((c, i) => (
          <div
            key={i}
            className="animate-crowd absolute bottom-0"
            style={{ left: `${c.left}%`, animationDelay: `-${c.delay}s` }}
          >
            <div className="relative" style={{ height: c.h, width: 34 }}>
              <div className="absolute left-1/2 top-0 size-6 -translate-x-1/2 rounded-full bg-background" />
              <div className="absolute inset-x-0 bottom-0 top-5 rounded-t-[18px] bg-background" />
              {c.arm && (
                <div className="absolute -top-8 right-0 h-12 w-2 rotate-12 rounded-full bg-background" />
              )}
            </div>
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-background" />
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        className="pointer-events-auto absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-border bg-background/60 text-muted-foreground backdrop-blur hover:text-foreground"
        aria-label={paused ? "Play background animation" : "Pause background animation"}
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
