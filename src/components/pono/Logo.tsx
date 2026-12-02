export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <path d="M11 24V8h6.2a5.3 5.3 0 0 1 0 10.6H11" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary-foreground" />
        <circle cx="22.5" cy="23" r="2.4" className="fill-gold" />
      </svg>
      <span className="font-display text-2xl font-bold tracking-tight">pono</span>
    </span>
  );
}
