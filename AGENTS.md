<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Every seeded sample row carries is_demo=true and seed_batch, so demo content can be removed without touching real data.
- Public reads go through server functions in src/lib/pono.functions.ts using a publishable-key client; event availability is computed from ticket_types in src/lib/pono.ts, never stored.
- Brand colours live as tokens in src/styles.css (ink, gold, primary purple); components never hard-code colours.
- Signed-in pages (under src/routes/_authenticated/) read and write through the browser Supabase client with RLS; no server functions needed there.
- Anything that moves ticket counts or money (checkout, refunds, check-in, synthetic sales) runs in SECURITY DEFINER database functions (place_order, resolve_refund, check_in_ticket, admin_*), so stock checks are atomic and clients never update sold/orders directly.
- Roles live in user_roles (admin/organizer/user); organizer access to events comes from organizer_members via my_event_ids(). The first signed-in person can claim admin only while none exists (claim_first_admin).
- All new public ticket sales use SnappyStub; the built-in orders insert trigger rejects every new order, including synthetic sales. Preserve existing tickets, refunds and check-in records.
- Synthetic orders carry seed_batch='synthetic' and is_demo=true; admin_remove_synthetic reverses their ticket counts.
- vite.config.ts switches Nitro to the "vercel" preset when VERCEL is set, and publicDb() falls back to the publishable URL/key, so Vercel deploys need no env vars (user avoids paid Vercel env features). Public server-function responses resolve relative Lovable asset paths to absolute hosted URLs so images also load off Lovable. Customer-facing ticket-page QR codes use publicSiteUrl instead of the current preview host, so scans never send customers to Lovable.
- The legacy media library publishes only approved/published rows; master archives and admin uploads stay in private storage, public reads use media.functions.ts, and private playback uses signed URLs. Event/artist/archive associations require verified source evidence.
- SnappyStub ticketing follows SnappyStub's real contract (bearer key, SnappyStub-Signature "t=,v1=" over the raw body, SnappyStub-Delivery for dedupe; only order.paid/order.refunded/ping exist). Events with ticketing_provider='snappystub' are created and updated only by snappystub_sync_events and sold only through SnappyStub checkout; a trigger blocks built-in orders for them. API calls use the udc_snappystub connector gateway with UDC_SNAPPYSTUB_API_KEY and LOVABLE_API_KEY; the signing secret stays in Project Settings → Secrets. The SnappyStub address and widget ID live in snappystub_settings (admin-only rows); public code reads just those two values through snappystub_public_settings(), so hosts without env vars still work and sync status stays private.
