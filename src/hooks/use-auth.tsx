import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { user: User | null; ready: boolean; isAdmin: boolean; isOrganizer: boolean; organizerIds: string[] };
const Ctx = createContext<AuthState>({ user: null, ready: false, isAdmin: false, isOrganizer: false, organizerIds: [] });

/** Single session listener for the whole app; roles are read from user_roles / organizer_members under RLS. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      router.invalidate();
      if (event !== "SIGNED_OUT") qc.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, qc]);
  const roles = useQuery({
    queryKey: ["my-roles", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [r, m] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user!.id),
        supabase.from("organizer_members").select("organizer_id").eq("user_id", user!.id),
      ]);
      return { roles: (r.data ?? []).map((x) => x.role as string), orgs: (m.data ?? []).map((x) => x.organizer_id) };
    },
  });
  const isAdmin = roles.data?.roles.includes("admin") ?? false;
  const organizerIds = roles.data?.orgs ?? [];
  return <Ctx.Provider value={{ user, ready, isAdmin, isOrganizer: isAdmin || organizerIds.length > 0 || (roles.data?.roles.includes("organizer") ?? false), organizerIds }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);

export function useSignOut() {
  const qc = useQueryClient();
  const router = useRouter();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", replace: true });
  };
}
