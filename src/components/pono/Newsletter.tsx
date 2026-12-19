import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, CITIES } from "@/lib/pono";

export function Newsletter() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("newsletter_subscribers").insert({
      email: String(f.get("email")), city: String(f.get("city") || "") || null,
      interests: f.getAll("interests").map(String), consent: f.get("consent") === "on",
    });
    setBusy(false);
    if (error) { toast.error("We couldn't save your subscription. Please try again."); return; }
    setDone(true);
  }
  return (
    <section className="container-pono mt-24">
      <div className="rounded-3xl bg-secondary p-8 md:p-12">
        <h2 className="text-3xl font-bold">Never miss a night of praise</h2>
        <p className="mt-2 text-muted-foreground">Get new events, presales and artist news in your city.</p>
        {done ? (
          <p role="status" className="mt-6 rounded-xl bg-card p-4 font-medium">You're subscribed. Thanks for joining the O2 Entertainment community!</p>
        ) : (
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
              <input required type="email" name="email" placeholder="Email address" aria-label="Email address" className="rounded-full border border-input bg-card px-5 py-3" />
              <select name="city" aria-label="Preferred city" className="rounded-full border border-input bg-card px-5 py-3">
                <option value="">Preferred city</option>{CITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">Subscribe</button>
            </div>
            <fieldset className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <legend className="mb-2 text-sm font-medium">Interests (optional)</legend>
              {CATEGORIES.slice(0, 6).map((c) => <label key={c} className="flex items-center gap-1.5"><input type="checkbox" name="interests" value={c} />{c}</label>)}
            </fieldset>
            <label className="flex items-start gap-2 text-sm text-muted-foreground"><input required type="checkbox" name="consent" className="mt-1" />I agree to receive marketing emails from O2 Entertainment and can unsubscribe at any time.</label>
          </form>
        )}
      </div>
    </section>
  );
}
