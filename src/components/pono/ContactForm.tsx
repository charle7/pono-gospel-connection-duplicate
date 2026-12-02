import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field, inputCls } from "./Field";

export function ContactForm({ kind, subject = "", cta }: { kind: string; subject?: string; cta: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.from("contact_messages").insert({ kind, name: String(f.get("name")), email: String(f.get("email")), subject: String(f.get("subject")), message: String(f.get("message")) });
    setBusy(false);
    if (error) { toast.error("We couldn't send your message. Please try again."); return; }
    setDone(true);
  }
  if (done) return <p role="status" className="rounded-xl bg-secondary p-6 font-medium">Thanks! Your message was received and our team will reply by email.</p>;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name"><input name="name" required className={inputCls} /></Field>
        <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
      </div>
      <Field label="Subject"><input name="subject" defaultValue={subject} required className={inputCls} /></Field>
      <Field label="Message"><textarea name="message" rows={6} required maxLength={5000} className={inputCls} /></Field>
      <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">{cta}</button>
    </form>
  );
}
