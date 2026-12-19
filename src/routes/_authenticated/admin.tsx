import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Analytics, DemoData, DiscountCodes, Inbox, People } from "@/components/pono/admin/Panels";
import { ContentEditor } from "@/components/pono/admin/ContentEditor";
import { VideoManager } from "@/components/pono/admin/VideoManager";
import { MediaManager } from "@/components/pono/admin/MediaManager";
import { SnappyStubPanel } from "@/components/pono/admin/SnappyStubPanel";
import { RefundQueue } from "@/components/pono/RefundQueue";
import { CheckInScanner } from "@/components/pono/CheckInScanner";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Super admin — O2 Entertainment" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

const STATUSES = ["published", "waitlist", "coming_soon", "closed", "cancelled", "draft"];

function Admin() {
  const { isAdmin, ready } = useAuth();
  const qc = useQueryClient();
  const exists = useQuery({ queryKey: ["admin-exists"], enabled: ready && !isAdmin, queryFn: async () => (await supabase.rpc("admin_exists")).data ?? true });
  const claim = useMutation({
    mutationFn: async () => { const { data, error } = await supabase.rpc("claim_first_admin"); if (error) throw error; if (!data) throw new Error("An admin already exists"); },
    onSuccess: () => { toast.success("You're the super admin"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });

  if (!isAdmin) return (
    <div className="container-pono py-24 text-center">
      <h1 className="text-3xl font-bold">Admins only</h1>
      {exists.data === false ? (
        <><p className="mt-2 text-muted-foreground">No super admin has been set up yet. The first person to claim it becomes the owner.</p>
        <button onClick={() => claim.mutate()} className="mt-6 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Make me the super admin</button></>
      ) : <p className="mt-2 text-muted-foreground">Ask an existing admin to give your account access.</p>}
    </div>
  );

  return (
    <div className="container-pono py-12">
      <h1 className="text-4xl font-bold">Super admin</h1>
      <Tabs defaultValue="overview" className="mt-6">
        <TabsList className="flex h-auto flex-wrap justify-start">
          {[["overview", "Overview"], ["events", "Events"], ["media", "Media library"], ["banners", "Banners & sponsors"], ["codes", "Discount codes"], ["orders", "Refunds & check-in"], ["snappystub", "SnappyStub"], ["inbox", "Inbox"], ["people", "People"], ["demo", "Demo data"]].map(([v, l]) => <TabsTrigger key={v} value={v!}>{l}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="overview" className="mt-6"><Analytics /></TabsContent>
        <TabsContent value="events" className="mt-6">
          <ContentEditor table="events" title="Events" labelKey="title" order="starts_at" fields={[
            { key: "status", label: "Status", kind: "select", options: STATUSES }, { key: "poster_url", label: "Poster image URL", kind: "text" },
            { key: "banner_url", label: "Banner image URL", kind: "text" }, { key: "featured", label: "Featured", kind: "bool" }]} />
        </TabsContent>
        <TabsContent value="media" className="mt-6 grid gap-10">
          <MediaManager />
          <ContentEditor table="artists" title="Artists" labelKey="name" fields={[
            { key: "photo_url", label: "Photo URL", kind: "text" }, { key: "photo_attribution", label: "Photo credit", kind: "text" },
            { key: "photo_license", label: "Photo license", kind: "text" }, { key: "publication_status", label: "Publication", kind: "select", options: ["published", "draft"] },
            { key: "featured", label: "Featured", kind: "bool" }, { key: "booking_available", label: "Booking open", kind: "bool" }]} />
          <VideoManager />
        </TabsContent>
        <TabsContent value="banners" className="mt-6 grid gap-10">
          <ContentEditor table="hero_slides" title="Home page banners" labelKey="image_url" fields={[
            { key: "image_url", label: "Banner image URL", kind: "text" }, { key: "video_url", label: "Banner video URL", kind: "text" }, { key: "active", label: "Showing", kind: "bool" }]} />
          <ContentEditor table="sponsors" title="Sponsors" labelKey="name" fields={[
            { key: "tagline", label: "Tagline", kind: "text" }, { key: "website", label: "Website", kind: "text" }, { key: "active", label: "Showing", kind: "bool" }]} />
        </TabsContent>
        <TabsContent value="codes" className="mt-6"><DiscountCodes /></TabsContent>
        <TabsContent value="orders" className="mt-6 grid gap-8 lg:grid-cols-2"><RefundQueue /><CheckInScanner /></TabsContent>
        <TabsContent value="snappystub" className="mt-6"><SnappyStubPanel /></TabsContent>
        <TabsContent value="inbox" className="mt-6"><Inbox /></TabsContent>
        <TabsContent value="people" className="mt-6"><People /></TabsContent>
        <TabsContent value="demo" className="mt-6"><DemoData /></TabsContent>
      </Tabs>
    </div>
  );
}
