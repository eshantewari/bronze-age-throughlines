import { Focus, Scan } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CameraControls({ autoFocus, onToggleFocus, onReset, rightInset, fallback }: {
  autoFocus: boolean; onToggleFocus: () => void; onReset: () => void; rightInset: number; fallback: boolean;
}) {
  return <div className={`atlas-panel absolute z-10 flex flex-col rounded-md border border-border bg-glass shadow-atlas-panel ${fallback ? "top-[198px]" : "top-[124px] md:top-[82px]"}`} style={{ right: rightInset ? rightInset - 10 : 10 }} role="group" aria-label="Camera controls">
    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" aria-label="Reset atlas view" title="Reset atlas view" onClick={onReset}><Scan className="h-4 w-4" /></Button>
    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none border-t border-border" aria-label="Automatic selection focus" aria-pressed={autoFocus} title={autoFocus ? "Automatic focus on — click to disable" : "Automatic focus off — click to enable"} onClick={onToggleFocus}><Focus className={`h-4 w-4 ${autoFocus ? "text-primary" : "text-muted-foreground"}`} /></Button>
  </div>;
}