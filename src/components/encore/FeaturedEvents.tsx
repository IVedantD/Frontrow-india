import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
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

const AUTOPLAY_DELAY = 5000;

export function FeaturedEvents({ events }: { events: EventRow[] }) {
  const [viewport, carousel] = useEmblaCarousel({ loop: events.length > 1 });
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [interacting, setInteracting] = useState(false);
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
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectPreference = () => {
      if (preference.matches) setPlaying(false);
    };
    respectPreference();
    preference.addEventListener("change", respectPreference);
    return () => preference.removeEventListener("change", respectPreference);
  }, []);

  useEffect(() => {
    if (!carousel || events.length < 2 || !playing || interacting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) carousel.scrollNext();
    }, AUTOPLAY_DELAY);
    return () => window.clearInterval(timer);
  }, [carousel, events.length, interacting, playing, selected]);

  if (events.length === 0) return null;

  return (
    <section
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="relative overflow-hidden border-b border-border bg-background"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }}
    >
      <div ref={viewport} className="overflow-hidden" aria-live={playing ? "off" : "polite"}>
        <div className="flex touch-pan-y">
          {events.map((event, index) => (
            <div
              key={event.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${events.length}: ${event.name}`}
              aria-hidden={selected !== index}
              className="relative min-w-0 flex-[0_0_100%]"
            >
              <img
                src={eventImage(event)}
                alt=""
                loading={index === 0 ? "eager" : "lazy"}
                className="absolute inset-0 size-full object-cover object-center"
              />
              <div className="featured-scrim absolute inset-0" />
              <div className="relative mx-auto flex min-h-[470px] max-w-7xl flex-col justify-end px-5 pb-24 pt-10 sm:min-h-[390px] sm:px-10 sm:pb-20 lg:px-12">
                <div className="mb-auto flex flex-wrap items-center gap-3">
                  <span className="font-display text-base font-bold">
                    encore<span className="text-primary">.</span> in the spotlight
                  </span>
                  <span className="h-4 w-px bg-foreground/30" aria-hidden />
                  <span className="text-xs text-foreground/80">Feel it live. Book it now.</span>
                </div>
                <div className="mt-12 max-w-2xl">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">
                    {event.category} · {event.city}
                  </p>
                  <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                    {event.name}
                  </h1>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/90">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="size-4 shrink-0 text-accent" />
                      {date(event.starts_at)}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <MapPin className="size-4 shrink-0 text-accent" />
                      <span>{event.venue}</span>
                    </span>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-5">
                    <Button
                      asChild
                      className="h-11 bg-stage px-5 font-semibold text-primary-foreground shadow-glow"
                    >
                      <Link
                        to="/events/$eventId"
                        params={{ eventId: event.id }}
                        tabIndex={selected === index ? 0 : -1}
                      >
                        View event <ArrowRight />
                      </Link>
                    </Button>
                    <p className="text-sm text-foreground/80">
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
        <div className="absolute inset-x-0 bottom-5 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 sm:px-10 lg:px-12">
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
