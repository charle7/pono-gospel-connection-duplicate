import { useEffect, useRef, useState } from "react";
import { resizeHeight } from "@/lib/snappystub";

/** A SnappyStub widget that grows and shrinks with its content, so it never shows its own scrollbar. */
export function SnappyWidget({ src, origin, widgetId, title, initialHeight = 640 }: { src: string; origin: string; widgetId: string; title: string; initialHeight?: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(initialHeight);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // Only this widget's own frame, on the connected SnappyStub address, may change the height.
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return;
      const h = resizeHeight(e.data, widgetId);
      if (h !== null) setHeight(h);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [origin, widgetId]);
  return <iframe ref={frame} src={src} title={title} loading="lazy" style={{ height }} className="block w-full rounded-2xl border-0 bg-card" />;
}
