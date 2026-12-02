import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { inputCls } from "../Field";

type Field = { key: string; label: string; kind: "text" | "bool" | "select"; options?: string[] };
type Row = Record<string, unknown> & { id: string };
// Generic editor over a few content tables; the table name is fixed per call site.
type T = "events" | "artists" | "videos" | "hero_slides" | "sponsors";

export function ContentEditor({ table, title, labelKey, fields, order = "sort_order" }: { table: T; title: string; labelKey: string; fields: Field[]; order?: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-content", table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select(["id", labelKey, ...fields.map((f) => f.key)].join(",")).order(order);
      if (error) throw error;
      return data as unknown as Row[];
    },
  });
  const save = useMutation({
    mutationFn: async ({ id, f }: { id: string; f: FormData }) => {
      const patch: Record<string, unknown> = {};
      for (const fl of fields) {
        if (fl.kind === "bool") patch[fl.key] = f.get(fl.key) === "on";
        else { const v = String(f.get(fl.key) ?? "").trim(); patch[fl.key] = fl.kind === "text" && v === "" && fl.key.endsWith("_url") ? null : v; }
      }
      const { error } = await supabase.from(table).update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section>
      <h2 className="text-xl font-bold">{title} ({q.data?.length ?? 0})</h2>
      <div className="mt-3 grid gap-3">
        {q.data?.map((r) => (
          <form key={r.id} onSubmit={(e) => { e.preventDefault(); save.mutate({ id: r.id, f: new FormData(e.currentTarget) }); }} className="grid gap-2 rounded-xl border border-border bg-card p-3 lg:grid-cols-[12rem_minmax(0,1fr)_auto] lg:items-center">
            <p className="truncate font-semibold">{String(r[labelKey] ?? "Slide")}</p>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {fields.map((f) => f.kind === "bool" ? (
                <label key={f.key} className="flex items-center gap-2 text-sm"><input type="checkbox" name={f.key} defaultChecked={!!r[f.key]} />{f.label}</label>
              ) : f.kind === "select" ? (
                <label key={f.key} className="grid gap-1 text-xs">{f.label}<select name={f.key} defaultValue={String(r[f.key] ?? "")} className={inputCls}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select></label>
              ) : (
                <label key={f.key} className="grid gap-1 text-xs">{f.label}<input name={f.key} defaultValue={String(r[f.key] ?? "")} className={inputCls} /></label>
              ))}
            </div>
            <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save</button>
          </form>
        ))}
      </div>
    </section>
  );
}
