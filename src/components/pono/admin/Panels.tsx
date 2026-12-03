import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatPrice } from "@/lib/pono";
import { summarizeSales } from "@/lib/analytics";
import { inputCls } from "../Field";

const card = "rounded-2xl border border-border bg-card p-6";
const btn = "rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60";

export function Analytics() {
  const [demo, setDemo] = useState(true);
  const q = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => (await supabase.from("orders").select("id,total_cents,status,created_at,is_demo,buyer_email,events(title),tickets(id)").order("created_at", { ascending: false }).limit(5000)).data ?? [],
  });
  const rows = (q.data ?? []).filter((o) => demo || !o.is_demo);
  const s = summarizeSales(rows.map((o) => ({ total_cents: o.total_cents, status: o.status, created_at: o.created_at, buyer_email: o.buyer_email, event: o.events?.title ?? "—", tickets: o.tickets.length })));
  const max = Math.max(1, ...s.daily.map((d) => d.cents));
  return (
    <div className="grid gap-6">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />Include sample (synthetic) orders</label>
      <div className="grid gap-4 sm:grid-cols-4">
        {[["Revenue", `${formatPrice(s.revenue)} CAD`], ["Orders", String(s.orders)], ["Tickets sold", String(s.tickets)], ["Customers", String(s.customers)]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-secondary p-5"><p className="text-xs uppercase tracking-widest text-muted-foreground">{k}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>
        ))}
      </div>
      <div className={card}>
        <h3 className="font-bold">Sales, last 30 days</h3>
        <div className="mt-4 flex h-40 items-end gap-1" aria-label="Daily sales chart">
          {s.daily.map((d) => <div key={d.day} title={`${d.day}: ${formatPrice(d.cents)}`} className="flex-1 rounded-t bg-primary" style={{ height: `${(d.cents / max) * 100}%`, minHeight: 2 }} />)}
        </div>
      </div>
      <div className={card}>
        <h3 className="font-bold">Top events by revenue</h3>
        <ol className="mt-3 grid gap-1 text-sm">{s.top.map((t) => <li key={t.event} className="flex justify-between gap-3"><span className="truncate">{t.event}</span><span className="shrink-0 font-semibold">{formatPrice(t.cents)}</span></li>)}</ol>
      </div>
    </div>
  );
}

export function DiscountCodes() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-codes"], queryFn: async () => (await supabase.from("discount_codes").select("*").order("created_at")).data ?? [] });
  const add = useMutation({
    mutationFn: async (f: FormData) => {
      const code = String(f.get("code") ?? "").trim().toUpperCase();
      const pct = Number(f.get("pct")); const max = Number(f.get("max"));
      if (!/^[A-Z0-9-]{3,30}$/.test(code)) throw new Error("Codes are 3–30 letters, numbers or dashes");
      if (!(pct >= 1 && pct <= 100)) throw new Error("Percent must be 1–100");
      const { error } = await supabase.from("discount_codes").insert({ code, percent_off: pct, max_uses: max > 0 ? max : null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Code created"); qc.invalidateQueries({ queryKey: ["admin-codes"] }); },
    onError: (e) => toast.error(e.message),
  });
  const toggle = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => { await supabase.from("discount_codes").update({ active }).eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-codes"] }),
  });
  return (
    <div className="grid gap-6">
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(new FormData(e.currentTarget)); e.currentTarget.reset(); }} className={card + " grid gap-3 sm:grid-cols-4 sm:items-end"}>
        <label className="grid gap-1 text-sm">Code<input name="code" required className={inputCls} /></label>
        <label className="grid gap-1 text-sm">Percent off<input name="pct" type="number" min={1} max={100} required className={inputCls} /></label>
        <label className="grid gap-1 text-sm">Max uses (blank = unlimited)<input name="max" type="number" min={0} className={inputCls} /></label>
        <button className={btn}>Create code</button>
      </form>
      <ul className="grid gap-2">
        {q.data?.map((c) => (
          <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <span className="min-w-0 truncate"><b className="font-mono">{c.code}</b> · {c.percent_off}% off · used {c.uses}{c.max_uses ? ` / ${c.max_uses}` : ""}{c.is_demo ? " · sample" : ""}</span>
            <button onClick={() => toggle.mutate({ id: c.id, active: !c.active })} className="rounded-full border border-border px-3 py-1">{c.active ? "Turn off" : "Turn on"}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Inbox() {
  const qc = useQueryClient();
  const subs = useQuery({ queryKey: ["admin-subs"], queryFn: async () => (await supabase.from("event_submissions").select("*").order("created_at", { ascending: false })).data ?? [] });
  const msgs = useQuery({ queryKey: ["admin-msgs"], queryFn: async () => (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const news = useQuery({ queryKey: ["admin-news"], queryFn: async () => (await supabase.from("newsletter_subscribers").select("id,email,city,created_at").order("created_at", { ascending: false }).limit(500)).data ?? [] });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => { const { error } = await supabase.from("event_submissions").update({ status }).eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-subs"] }),
  });
  return (
    <div className="grid gap-8">
      <section>
        <h3 className="text-lg font-bold">Event submissions ({subs.data?.length ?? 0})</h3>
        <ul className="mt-3 grid gap-2">
          {subs.data?.map((s) => {
            const p = s.payload as Record<string, unknown>;
            return (
              <li key={s.id} className="grid gap-2 rounded-xl border border-border p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0"><p className="font-semibold">{String(p["title"] ?? p["event_title"] ?? "Untitled")} <span className="font-normal text-muted-foreground">· {s.status}</span></p><p className="truncate text-muted-foreground">{Object.entries(p).slice(0, 6).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}</p></div>
                <div className="flex gap-2">{["approved", "rejected"].map((st) => <button key={st} onClick={() => setStatus.mutate({ id: s.id, status: st })} className="rounded-full border border-border px-3 py-1 capitalize">{st.replace("ed", "e")}</button>)}</div>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h3 className="text-lg font-bold">Messages ({msgs.data?.length ?? 0})</h3>
        <ul className="mt-3 grid gap-2">{msgs.data?.map((m) => <li key={m.id} className="rounded-xl border border-border p-3 text-sm"><p className="font-semibold">{m.subject || m.kind} — {m.name} &lt;{m.email}&gt;</p><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{m.message}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(m.created_at)}</p></li>)}</ul>
      </section>
      <section>
        <h3 className="text-lg font-bold">Newsletter subscribers ({news.data?.length ?? 0})</h3>
        <p className="mt-2 text-sm text-muted-foreground">{news.data?.map((n) => n.email).join(", ") || "None yet."}</p>
      </section>
    </div>
  );
}

export function People() {
  const qc = useQueryClient();
  const orgs = useQuery({ queryKey: ["admin-orgs"], queryFn: async () => (await supabase.from("organizers").select("id,name").order("name")).data ?? [] });
  const members = useQuery({ queryKey: ["admin-members"], queryFn: async () => (await supabase.from("organizer_members").select("user_id,organizer_id,organizers(name)")).data ?? [] });
  const admins = useQuery({ queryKey: ["admin-admins"], queryFn: async () => (await supabase.from("user_roles").select("user_id").eq("role", "admin")).data ?? [] });
  const profiles = useQuery({ queryKey: ["admin-profiles"], queryFn: async () => (await supabase.from("profiles").select("id,email,full_name").order("created_at", { ascending: false }).limit(1000)).data ?? [] });
  const byId = new Map((profiles.data ?? []).map((p) => [p.id, p]));
  const assign = useMutation({
    mutationFn: async (f: FormData) => {
      const email = String(f.get("email") ?? "").trim().toLowerCase();
      const p = profiles.data?.find((x) => x.email.toLowerCase() === email);
      if (!p) throw new Error("No account with that email yet. Ask them to sign up first.");
      const what = String(f.get("what"));
      if (what === "admin") {
        const { error } = await supabase.from("user_roles").insert({ user_id: p.id, role: "admin" });
        if (error && error.code !== "23505") throw error;
      } else {
        const { error } = await supabase.from("organizer_members").insert({ user_id: p.id, organizer_id: what });
        if (error && error.code !== "23505") throw error;
        await supabase.from("user_roles").insert({ user_id: p.id, role: "organizer" });
      }
    },
    onSuccess: () => { toast.success("Access granted"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async ({ user_id, organizer_id }: { user_id: string; organizer_id: string }) => { await supabase.from("organizer_members").delete().eq("user_id", user_id).eq("organizer_id", organizer_id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-members"] }),
  });
  return (
    <div className="grid gap-6">
      <form onSubmit={(e) => { e.preventDefault(); assign.mutate(new FormData(e.currentTarget)); }} className={card + " grid gap-3 sm:grid-cols-3 sm:items-end"}>
        <label className="grid gap-1 text-sm">Account email<input name="email" type="email" required className={inputCls} /></label>
        <label className="grid gap-1 text-sm">Give access to<select name="what" className={inputCls}><option value="admin">Super admin</option>{orgs.data?.map((o) => <option key={o.id} value={o.id}>Organizer: {o.name}</option>)}</select></label>
        <button className={btn}>Grant access</button>
      </form>
      <section className={card}>
        <h3 className="font-bold">Admins</h3>
        <ul className="mt-2 text-sm">{admins.data?.map((a) => <li key={a.user_id}>{byId.get(a.user_id)?.email ?? a.user_id}</li>)}</ul>
        <h3 className="mt-6 font-bold">Organizer team members</h3>
        <ul className="mt-2 grid gap-1 text-sm">{members.data?.map((m) => <li key={m.user_id + m.organizer_id} className="flex justify-between gap-3"><span className="truncate">{byId.get(m.user_id)?.email ?? m.user_id} → {m.organizers?.name}</span><button onClick={() => remove.mutate(m)} className="shrink-0 text-muted-foreground">Remove</button></li>)}</ul>
        <p className="mt-6 text-sm text-muted-foreground">{profiles.data?.length ?? 0} customer accounts in total.</p>
      </section>
    </div>
  );
}

const DEMO_TABLES = ["events", "artists", "videos", "organizers", "sponsors", "hero_slides", "discount_codes"] as const;
export function DemoData() {
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState("");
  const counts = useQuery({
    queryKey: ["admin-demo-counts"],
    queryFn: async () => {
      const out: Record<string, { demo: number; real: number }> = {};
      for (const t of DEMO_TABLES) {
        const [d, r] = await Promise.all([
          supabase.from(t).select("id", { count: "exact", head: true }).eq("is_demo", true),
          supabase.from(t).select("id", { count: "exact", head: true }).eq("is_demo", false),
        ]);
        out[t] = { demo: d.count ?? 0, real: r.count ?? 0 };
      }
      const syn = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("seed_batch", "synthetic");
      const realOrders = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("is_demo", false);
      const vids = await supabase.from("videos").select("id", { count: "exact", head: true }).eq("verification_status", "verified");
      return { out, synthetic: syn.count ?? 0, realOrders: realOrders.count ?? 0, videosWithFiles: vids.count ?? 0 };
    },
  });
  const run = useMutation({
    mutationFn: async (action: "generate" | "remove" | "reset" | "wipe") => {
      if (action === "remove" || action === "reset") { const r = await supabase.rpc("admin_remove_synthetic"); if (r.error) throw r.error; }
      if (action === "generate" || action === "reset") { const r = await supabase.rpc("admin_generate_synthetic", { p_count: 60 }); if (r.error) throw r.error; }
      if (action === "wipe") { const r = await supabase.rpc("admin_remove_demo_content"); if (r.error) throw r.error; }
    },
    onSuccess: () => { toast.success("Done"); setConfirm(""); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const c = counts.data;
  const demoLeft = c ? Object.values(c.out).reduce((s, v) => s + v.demo, 0) + c.synthetic : 0;
  const checks = c ? [
    { ok: demoLeft === 0, label: demoLeft === 0 ? "No sample content left" : `${demoLeft} sample records still live` },
    { ok: c.out["events"]!.real > 0, label: `${c.out["events"]!.real} real events published` },
    { ok: c.videosWithFiles > 0, label: `${c.videosWithFiles} videos verified playing in the preview` },
    { ok: false, label: "Card payments run in test mode (no real money yet)" },
  ] : [];
  return (
    <div className="grid gap-6">
      <section className={card}>
        <h3 className="font-bold">Production readiness check</h3>
        <ul className="mt-3 grid gap-1 text-sm">{checks.map((k) => <li key={k.label}>{k.ok ? "✅" : "⚠️"} {k.label}</li>)}</ul>
      </section>
      <section className={card}>
        <h3 className="font-bold">Sample sales data</h3>
        <p className="mt-1 text-sm text-muted-foreground">{c?.synthetic ?? 0} synthetic orders from fictional customers. Real orders ({c?.realOrders ?? 0}) are never touched.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button disabled={run.isPending} onClick={() => run.mutate("generate")} className={btn}>Populate 60 orders</button>
          <button disabled={run.isPending} onClick={() => run.mutate("reset")} className="rounded-full border border-border px-4 py-2 text-sm">Reset</button>
          <button disabled={run.isPending} onClick={() => run.mutate("remove")} className="rounded-full border border-border px-4 py-2 text-sm">Remove all</button>
        </div>
      </section>
      <section className={card}>
        <h3 className="font-bold">Sample site content</h3>
        <table className="mt-3 w-full text-sm"><thead><tr className="text-left"><th>Type</th><th>Sample</th><th>Real</th></tr></thead>
          <tbody>{c && DEMO_TABLES.map((t) => <tr key={t} className="border-t border-border"><td className="py-1 capitalize">{t.replace("_", " ")}</td><td>{c.out[t]!.demo}</td><td>{c.out[t]!.real}</td></tr>)}</tbody></table>
        <p className="mt-4 text-sm text-muted-foreground">Removing sample content deletes every fictional event, artist, video, organizer, sponsor and banner and their sample orders. It can't be undone. Type REMOVE to confirm.</p>
        <div className="mt-3 flex gap-2">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type REMOVE to confirm" className={inputCls + " max-w-40"} />
          <button disabled={confirm !== "REMOVE" || run.isPending} onClick={() => run.mutate("wipe")} className="rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50">Remove sample content</button>
        </div>
      </section>
    </div>
  );
}
