import type { Availability } from "@/lib/pono";

const tone: Record<Availability, string> = {
  "On Sale": "bg-success/15 text-success",
  "Coming Soon": "bg-secondary text-secondary-foreground",
  "Selling Fast": "bg-warning/20 text-warning",
  "Almost Sold Out": "bg-destructive/15 text-destructive",
  "Sold Out": "bg-ink text-ink-foreground",
  "Free Registration": "bg-primary/15 text-primary",
  "Waitlist Available": "bg-gold/25 text-accent-foreground",
  "Registration Closed": "bg-muted text-muted-foreground",
  Cancelled: "bg-destructive text-destructive-foreground",
  Completed: "bg-muted text-muted-foreground",
};
export function StatusBadge({ status }: { status: Availability }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[status]}`}>{status}</span>;
}
