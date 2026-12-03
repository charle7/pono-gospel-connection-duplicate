import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { publicDb, EVENT_COLS } from "./pono.server";
import { withHostedMediaUrls } from "./media";
import type { EventSummary, Artist, Video, Sponsor, EventDetail, HeroSlide } from "./pono";

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const db = publicDb();
  const [events, artists, videos, sponsors, slides] = await Promise.all([
    db.from("events").select(EVENT_COLS).order("starts_at"),
    db.from("artists").select("*").eq("featured", true).eq("publication_status", "published").order("sort_order").limit(6),
    db.from("videos").select("*, artists(name,slug,genre)").eq("featured", true).eq("published", true).order("sort_order").limit(6),
    db.from("sponsors").select("*").order("sort_order"),
    db.from("hero_slides").select("*, events(" + EVENT_COLS + ", description)").order("sort_order"),
  ]);
  return withHostedMediaUrls({
    events: (events.data ?? []) as unknown as EventSummary[],
    artists: (artists.data ?? []) as Artist[],
    videos: (videos.data ?? []) as Video[],
    sponsors: (sponsors.data ?? []) as Sponsor[],
    slides: (slides.data ?? []) as unknown as HeroSlide[],
  });
});

export const listEvents = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await publicDb().from("events").select(EVENT_COLS).order("starts_at");
  return withHostedMediaUrls((data ?? []) as unknown as EventSummary[]);
});

export const getEvent = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const db = publicDb();
    const { data: ev } = await db
      .from("events")
      .select(EVENT_COLS + ",description,address,age_restriction,accessibility,refund_policy,schedule,faqs,video_url,organizers(name,description,city,email),event_artists(artists(id,slug,name,genre,photo_url))")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!ev) throw notFound();
    const e = ev as unknown as EventDetail;
    const { data: related } = await db.from("events").select(EVENT_COLS).neq("id", e.id).or(`category.eq.${e.category},city.eq.${e.city}`).limit(4);
    return withHostedMediaUrls({ event: e, related: (related ?? []) as unknown as EventSummary[] });
  });

export const listArtists = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await publicDb().from("artists").select("*").eq("publication_status", "published").order("sort_order").limit(200);
  return withHostedMediaUrls((data ?? []) as Artist[]);
});

export const getArtist = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const db = publicDb();
    const { data: a } = await db.from("artists").select("*").eq("slug", data.slug).eq("publication_status", "published").maybeSingle();
    if (!a) throw notFound();
    const [{ data: links }, { data: vids }, { data: related }] = await Promise.all([
      db.from("event_artists").select("events(" + EVENT_COLS + ")").eq("artist_id", a.id),
      db.from("videos").select("*, artists(name,slug,genre)").eq("artist_id", a.id).eq("published", true).order("sort_order").limit(50),
      db.from("artists").select("id,slug,name,genre,city,photo_url").eq("publication_status", "published").neq("id", a.id).order("featured", { ascending: false }).order("sort_order").limit(12),
    ]);
    const events = ((links ?? []) as unknown as { events: EventSummary | null }[]).flatMap((l) => (l.events ? [l.events] : []));
    return withHostedMediaUrls({ artist: a as Artist, events, videos: (vids ?? []) as Video[], related: ((related ?? []) as Artist[]).slice(0, 4) });
  });

export const listVideos = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await publicDb().from("videos").select("*, artists(name,slug,genre)").eq("published", true).order("sort_order").limit(200);
  return withHostedMediaUrls((data ?? []) as Video[]);
});
