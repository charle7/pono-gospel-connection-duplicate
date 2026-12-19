import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { Field, inputCls } from "@/components/pono/Field";
import { CITIES } from "@/lib/pono";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "My account — O2 Entertainment" }, { name: "robots", content: "noindex" }] }),
  component: Account,
});

function Account() {
  const { user } = useAuth();
  const signOut = useSignOut();
  const qc = useQueryClient();
  const profile = useQuery({
    queryKey: ["profile", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle()).data,
  });
  const save = useMutation({
    mutationFn: async (f: FormData) => {
      const v = (k: string) => String(f.get(k) ?? "").trim().slice(0, 120);
      const { error } = await supabase.from("profiles").update({ full_name: v("full_name"), phone: v("phone"), city: v("city") }).eq("id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries({ queryKey: ["profile"] }); },
    onError: (e) => toast.error(e.message),
  });
  const p = profile.data;
  return (
    <div className="container-pono max-w-xl py-12">
      <h1 className="text-4xl font-bold">My account</h1>
      <p className="mt-2 text-muted-foreground">{user?.email}</p>
      {p && (
        <form key={p.id} onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }} className="mt-8 grid gap-4">
          <Field label="Full name"><input name="full_name" defaultValue={p.full_name} className={inputCls} /></Field>
          <Field label="Phone"><input name="phone" defaultValue={p.phone} className={inputCls} /></Field>
          <Field label="City"><select name="city" defaultValue={p.city} className={inputCls}><option value="">—</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <button disabled={save.isPending} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Save</button>
        </form>
      )}
      <button onClick={signOut} className="mt-8 text-sm font-semibold text-primary">Sign out</button>
    </div>
  );
}
