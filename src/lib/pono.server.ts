import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Publishable (public) values, used when the host (e.g. Vercel) passes no env vars at runtime.
const FALLBACK_URL = "https://kqgpgcihigpecumdkyhc.supabase.co";
const FALLBACK_KEY = "sb_publishable_veAob9ZZtp62ZKUIX9R20A_Xt6GtHPA";

export function publicDb() {
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || FALLBACK_KEY;
  const url = process.env["SUPABASE_URL"] || import.meta.env["VITE_SUPABASE_URL"] || FALLBACK_URL;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const EVENT_COLS =
  "id,slug,title,tagline,category,city,province,venue,starts_at,ends_at,poster_url,banner_url,capacity,status,featured,popularity,ticketing_provider,snappystub_url,ticket_types(id,name,price_cents,currency,quantity,sold,sales_end_at,sort_order)";
