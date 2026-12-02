export const inputCls = "w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm";
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-medium">{label}{children}</label>;
}
