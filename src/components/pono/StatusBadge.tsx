import type { Availability } from "@/lib/pono";

const tone: Record<Availability, string> = {
  "On Sale": "bg-success text-primary-foreground",
  "Coming Soon": "bg-card text-card-foreground",
  "Selling Fast": "bg-warning text-accent-foreground",
  "Almost Sold Out": "bg-destructive text-destructive-foreground",
  "Sold Out": "bg-ink text-ink-foreground",
  "Free Registration": "bg-primary text-primary-foreground",
  "Waitlist Available": "bg-gold text-accent-foreground",
  "Registration Closed": "bg-card text-muted-foreground",
  Cancelled: "bg-destructive text-destructive-foreground",
  Completed: "bg-card text-muted-foreground",
};
export function StatusBadge({ status }: { status: Availability }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[status]}`}>{status}</span>;
}
