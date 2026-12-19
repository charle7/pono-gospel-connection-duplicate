import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, CITIES } from "@/lib/pono";
import { Field, inputCls } from "@/components/pono/Field";

export const Route = createFileRoute("/submit-event")({
  head: () => ({ meta: [
    { title: "Submit an Event — O2 Entertainment" }, { name: "description", content: "Churches, artists and promoters: submit your gospel event to be listed on O2 Entertainment." },
    { property: "og:title", content: "Submit an Event — O2 Entertainment" }, { property: "og:description", content: "List your gospel event on O2 Entertainment." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Submit,
});

const TEXT: [string, string, string?][] = [
  ["organizer_name", "Organizer name"], ["organization", "Organization name"], ["email", "Email", "email"], ["phone", "Phone number", "tel"],
  ["title", "Event title"], ["starts_at", "Start date and time", "datetime-local"], ["ends_at", "End date and time", "datetime-local"],
  ["venue", "Venue"], ["address", "Address"], ["postal_code", "Postal code"], ["price", "Ticket price (CAD)", "number"],
  ["ticket_url", "External ticket URL (optional)", "url"], ["video_url", "Promotional video URL (optional)", "url"], ["lineup", "Artist lineup"],
];

function Submit() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)]));
    setBusy(true);
    const { error } = await supabase.from("event_submissions").insert({ payload });
    setBusy(false);
    if (error) { toast.error("We couldn't send your submission. Please try again."); return; }
    setDone(true);
  }
  if (done) return <div className="container-pono max-w-2xl py-24 text-center"><h1 className="text-3xl font-bold">Thanks, your event was submitted</h1><p className="mt-3 text-muted-foreground">Our team reviews submissions and will email you once it is approved.</p></div>;
  return (
    <div className="container-pono max-w-3xl py-12">
      <h1 className="text-4xl font-extrabold">Submit an event</h1>
      <p className="mt-2 text-muted-foreground">Tell us about your gospel event. Submissions are reviewed before they appear on O2 Entertainment.</p>
      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
        {TEXT.map(([n, l, t]) => <Field key={n} label={l}><input name={n} type={t ?? "text"} required={!l.includes("optional")} className={inputCls} /></Field>)}
        <Field label="Category"><select name="category" className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="City"><select name="city" className={inputCls}>{CITIES.map((c) => <option key={c}>{c}</option>)}<option>Other</option></select></Field>
        <Field label="Province"><input name="province" required className={inputCls} /></Field>
        <Field label="Time zone"><select name="timezone" className={inputCls}>{["Eastern", "Central", "Mountain", "Pacific", "Atlantic"].map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Country"><input name="country" defaultValue="Canada" className={inputCls} /></Field>
        <div className="sm:col-span-2"><Field label="Event description"><textarea name="description" required rows={5} className={inputCls} /></Field></div>
        <p className="text-xs text-muted-foreground sm:col-span-2">Poster and banner uploads will be added with organizer accounts. For now, our team will request artwork by email.</p>
        <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2">Submit event for review</button>
      </form>
    </div>
  );
}
