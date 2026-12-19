import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field, inputCls } from "@/components/pono/Field";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Set a new password — O2 Entertainment" }, { name: "robots", content: "noindex" }] }),
  component: Reset,
});

function Reset() {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    navigate({ to: "/my-tickets" });
  }
  return (
    <div className="container-pono flex justify-center py-16">
      <form onSubmit={submit} className="grid w-full max-w-md gap-4 rounded-2xl border border-border bg-card p-8">
        <h1 className="text-2xl font-bold">Set a new password</h1>
        <Field label="New password"><input name="password" type="password" minLength={8} required className={inputCls} /></Field>
        <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Save password</button>
      </form>
    </div>
  );
}
