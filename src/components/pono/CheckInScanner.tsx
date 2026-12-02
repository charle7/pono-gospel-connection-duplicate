import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { inputCls } from "./Field";

type Result = { result: string; event?: string; ticket_type?: string; attendee?: string; checked_in_at?: string };
const LABEL: Record<string, string> = { ok: "Checked in", already: "Already checked in", not_found: "Ticket not found", not_allowed: "Not a ticket for your events", refunded: "Ticket was refunded" };

export function CheckInScanner() {
  const [code, setCode] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const qc = useQueryClient();

  async function check(c: string) {
    if (!c.trim()) return;
    const { data, error } = await supabase.rpc("check_in_ticket", { p_code: c });
    setRes(error ? { result: "error", attendee: error.message } : (data as Result));
    setCode("");
    qc.invalidateQueries({ queryKey: ["org-tickets"] });
  }

  useEffect(() => {
    if (!camera) return;
    const Detector = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
    if (!Detector) { setRes({ result: "error", attendee: "This browser can't scan with the camera. Type the code instead." }); setCamera(false); return; }
    let stream: MediaStream | null = null; let stop = false; let last = "";
    const det = new Detector({ formats: ["qr_code"] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(async (s) => {
      stream = s;
      if (!video.current) return;
      video.current.srcObject = s; await video.current.play();
      const loop = async () => {
        if (stop || !video.current) return;
        const found = await det.detect(video.current).catch(() => []);
        const v = found[0]?.rawValue;
        if (v && v !== last) { last = v; await check(v); }
        setTimeout(loop, 400);
      };
      loop();
    }).catch(() => { setRes({ result: "error", attendee: "Camera permission was denied." }); setCamera(false); });
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  const good = res?.result === "ok";
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold">Check-in scanner</h2>
      <form onSubmit={(e) => { e.preventDefault(); check(code); }} className="mt-4 flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ticket code" aria-label="Ticket code" className={inputCls + " font-mono uppercase"} />
        <button className="shrink-0 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">Check in</button>
      </form>
      <button onClick={() => setCamera(!camera)} className="mt-3 text-sm font-semibold text-primary">{camera ? "Stop camera" : "Scan with camera"}</button>
      {camera && <video ref={video} muted playsInline className="mt-3 aspect-video w-full rounded-xl bg-black object-cover" />}
      {res && (
        <div role="status" className={`mt-4 rounded-xl p-4 ${good ? "bg-primary text-primary-foreground" : "bg-destructive/10 text-foreground"}`}>
          <p className="text-lg font-bold">{LABEL[res.result] ?? "Couldn't check in"}</p>
          {res.attendee && <p className="text-sm">{res.attendee}{res.ticket_type ? ` · ${res.ticket_type}` : ""}</p>}
          {res.event && <p className="text-xs opacity-80">{res.event}</p>}
        </div>
      )}
    </div>
  );
}
