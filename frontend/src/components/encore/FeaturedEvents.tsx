import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  Pause,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { eventImage, formatINR, type EventRow } from "@/lib/events";

const date = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    weekday: "short",
  }).format(new Date(value));

const AUTOPLAY_DELAY = 4000;

export function FeaturedEvents({ events }: { events: EventRow[] }) {
  const [viewport, carousel] = useEmblaCarousel({ loop: events.length > 1 });
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const sync = useCallback(() => setSelected(carousel?.selectedScrollSnap() ?? 0), [carousel]);

  useEffect(() => {
    if (!carousel) return;
    sync();
    carousel.on("select", sync).on("reInit", sync);
    return () => {
      carousel.off("select", sync).off("reInit", sync);
    };
  }, [carousel, sync]);

  useEffect(() => {
    if (!carousel || events.length < 2 || !playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) carousel.scrollNext();
    }, AUTOPLAY_DELAY);
    return () => window.clearInterval(timer);
  }, [carousel, events.length, playing]);

  if (events.length === 0) return null;

  return (
    <section
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="relative overflow-hidden border-b border-border bg-background py-4 md:py-0"
    >
      <div className="mx-auto mb-3 flex max-w-7xl items-center justify-between gap-2 px-4 md:hidden">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold">
            frontrow<span className="text-primary">.</span> in the spotlight
          </span>
          <span className="h-3.5 w-px bg-foreground/25" aria-hidden />
          <span className="text-xs text-muted-foreground">Feel it live.</span>
        </div>
        {events.length > 1 && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {String(selected + 1).padStart(2, "0")} / {String(events.length).padStart(2, "0")}
          </span>
        )}
      </div>

      <div ref={viewport} className="overflow-hidden" aria-live={playing ? "off" : "polite"}>
        <div className="flex touch-pan-y gap-3 px-4 md:gap-0 md:px-0">
          {events.map((event, index) => (
            <div
              key={event.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${events.length}: ${event.name}`}
              aria-hidden={selected !== index}
              className="relative min-w-0 flex-[0_0_88%] overflow-hidden rounded-2xl border border-border/80 bg-card sm:flex-[0_0_72%] md:flex-[0_0_100%] md:rounded-none md:border-0 md:bg-transparent"
            >
              <Link
                to={`/events/${event.id}`}
                tabIndex={-1}
                aria-hidden="true"
                className="block aspect-video w-full overflow-hidden bg-muted md:hidden"
              >
                <img
                  src={eventImage(event)}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  className="size-full object-cover object-center"
                />
              </Link>
              <img
                src={eventImage(event)}
                alt=""
                loading={index === 0 ? "eager" : "lazy"}
                className="absolute inset-0 hidden size-full object-cover object-center md:block"
              />
              <div className="featured-scrim absolute inset-0 hidden md:block" />
              <div className="relative flex flex-col justify-between p-3.5 md:mx-auto md:min-h-[400px] md:max-w-7xl md:justify-end md:px-10 md:pb-20 md:pt-10 lg:px-12">
                <div className="mb-auto hidden flex-wrap items-center gap-3 md:flex">
                  <span className="font-display text-base font-bold">
                    frontrow<span className="text-primary">.</span> in the spotlight
                  </span>
                  <span className="h-4 w-px bg-foreground/30" aria-hidden />
                  <span className="text-xs text-foreground/80">Feel it live. Book it now.</span>
                </div>
                <div className="md:mt-12 md:max-w-2xl">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-accent md:mb-3 md:text-xs">
                    {event.category} · {event.city}
                  </p>
                  <h1 className="line-clamp-1 font-display text-base font-bold leading-snug md:line-clamp-none md:text-4xl md:leading-tight lg:text-5xl">
                    {event.name}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground md:mt-4 md:gap-x-5 md:gap-y-2 md:text-sm md:text-foreground/90">
                    <span className="inline-flex items-center gap-1.5 md:gap-2">
                      <CalendarDays className="size-3.5 shrink-0 text-accent md:size-4" />
                      {date(event.starts_at)}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1.5 md:gap-2">
                      <MapPin className="size-3.5 shrink-0 text-accent md:size-4" />
                      <span className="truncate">{event.venue}</span>
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 md:mt-6 md:justify-start md:gap-5">
                    <Button
                      asChild
                      size="sm"
                      className="h-9 bg-stage px-3.5 text-xs font-semibold text-primary-foreground shadow-glow md:h-11 md:px-5 md:text-sm"
                    >
                      <Link
                        to={`/events/${event.id}`}
                        tabIndex={selected === index ? 0 : -1}
                      >
                        View event <ArrowRight className="size-3.5 md:size-4" />
                      </Link>
                    </Button>
                    <p className="text-xs text-muted-foreground md:text-sm md:text-foreground/80">
                      From{" "}
                      <span className="ml-1 font-semibold text-foreground">
                        {formatINR(Number(event.ticket_price))}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {events.length > 1 && (
        <div className="mx-auto mt-3 flex max-w-7xl items-center justify-between gap-4 px-4 md:absolute md:inset-x-0 md:bottom-5 md:mt-0 md:px-10 lg:px-12">
          <div className="flex gap-2" aria-label="Choose featured event">
            {events.map((event, index) => (
              <Button
                key={event.id}
                variant="ghost"
                size="icon"
                aria-label={`Show ${event.name}`}
                aria-pressed={selected === index}
                title={event.name}
                onClick={() => carousel?.scrollTo(index)}
                className="size-8 rounded-full hover:bg-foreground/10"
              >
                <span
                  className={`h-1 rounded-full transition-all motion-reduce:transition-none ${selected === index ? "w-6 bg-accent" : "w-2 bg-foreground/50"}`}
                />
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-2 hidden text-xs tabular-nums text-foreground/70 sm:inline">
              {String(selected + 1).padStart(2, "0")} / {String(events.length).padStart(2, "0")}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-background/50"
              aria-label={playing ? "Pause automatic rotation" : "Start automatic rotation"}
              title={playing ? "Pause auto-scroll" : "Start auto-scroll"}
              aria-pressed={!playing}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-background/50"
              aria-label="Previous featured event"
              title="Previous event"
              onClick={() => carousel?.scrollPrev()}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-background/50"
              aria-label="Next featured event"
              title="Next event"
              onClick={() => carousel?.scrollNext()}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

