import markAsset from "@/assets/o2-entertainment-mark.webp.asset.json";
import { hostedMediaUrl } from "@/lib/media";
import { SITE_NAME } from "@/lib/site";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src={hostedMediaUrl(markAsset.url)} alt="" width={40} height={40} className="size-10 shrink-0" />
      <span className="font-display text-lg font-bold leading-none tracking-tight whitespace-nowrap sm:text-xl">{SITE_NAME}</span>
    </span>
  );
}
