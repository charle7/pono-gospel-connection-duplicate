import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";
import { Field, inputCls } from "@/components/pono/Field";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — O2 Entertainment" }, { name: "description", content: "Sign in or create your O2 Entertainment account to buy tickets and see My Tickets." }] }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (ready && user) navigate({ to: "/my-tickets", replace: true }); }, [ready, user, navigate]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent("We sent a password reset link to " + email + ".");
      } else if (mode === "up") {
        const full_name = String(f.get("name") ?? "").trim().slice(0, 120);
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name } } });
        if (error) throw error;
        if (!data.session) setSent("Check " + email + " to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally { setBusy(false); }
  }
  async function social(p: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(p, { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error("Sign-in didn't complete. Please try again.");
  }

  return (
    <div className="container-pono flex justify-center py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-card">
        <h1 className="text-3xl font-bold">{mode === "up" ? "Create your account" : mode === "forgot" ? "Reset password" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Buy tickets, keep your e-tickets in one place and join waitlists.</p>
        {sent ? <p className="mt-6 rounded-xl bg-secondary p-4 text-sm">{sent}</p> : (
          <>
            {mode !== "forgot" && (
              <div className="mt-6 grid gap-2">
                <button onClick={() => social("google")} className="rounded-full border border-border px-4 py-2.5 text-sm font-semibold">Continue with Google</button>
                <button onClick={() => social("lovable")} className="rounded-full border border-border px-4 py-2.5 text-sm font-semibold">Continue with Lovable</button>
                <p className="my-2 text-center text-xs text-muted-foreground">or use your email</p>
              </div>
            )}
            <form onSubmit={submit} className="grid gap-4">
              {mode === "up" && <Field label="Full name"><input name="name" required maxLength={120} className={inputCls} /></Field>}
              <Field label="Email"><input name="email" type="email" required maxLength={320} className={inputCls} /></Field>
              {mode !== "forgot" && <Field label="Password"><input name="password" type="password" required minLength={8} className={inputCls} /></Field>}
              <button disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
                {mode === "up" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
              </button>
            </form>
          </>
        )}
        <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
          {mode === "in" ? <button className="text-primary" onClick={() => setMode("up")}>New here? Create an account</button> : <button className="text-primary" onClick={() => { setMode("in"); setSent(null); }}>Back to sign in</button>}
          {mode === "in" && <button className="text-muted-foreground" onClick={() => setMode("forgot")}>Forgot password?</button>}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">By continuing you agree to our <Link to="/legal/$page" params={{ page: "terms" }} className="underline">terms</Link>.</p>
      </div>
    </div>
  );
}
