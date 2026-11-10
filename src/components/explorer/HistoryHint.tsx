import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

const HINT_KEY = "throughlines-history-hint-seen";
export function HistoryHint() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { try { setVisible(localStorage.getItem(HINT_KEY) !== "yes"); } catch { setVisible(true); } }, []);
  if (!visible) return null;
  return <div className="flex items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
    <p className="flex-1">Watch the atlas change through time. Press play, or drag to a year.</p>
    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Dismiss playback hint" onClick={() => { setVisible(false); try { localStorage.setItem(HINT_KEY, "yes"); } catch { /* Optional persistence. */ } }}><X className="h-3.5 w-3.5" /></Button>
  </div>;
}