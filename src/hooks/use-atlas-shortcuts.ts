import { useEffect, useRef } from "react";
import type { useHistoryPlayback } from "./use-history-playback";

export function useAtlasShortcuts(playback: ReturnType<typeof useHistoryPlayback>, dismiss: () => void) {
  const latest = useRef({ playback, dismiss });
  latest.current = { playback, dismiss };
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, button, a, [contenteditable="true"], [role="slider"], [role="combobox"], [role="menu"], [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"], [role="menu"], [data-state="open"][role="listbox"]')) return;
      const { playback: current, dismiss: close } = latest.current;
      if (event.code === "Space") {
        event.preventDefault();
        if (current.mode !== "history") current.changeMode("history");
        current.toggle();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        if (current.mode !== "history") current.changeMode("history");
        current.scrub(current.year + (event.key === "ArrowLeft" ? 25 : -25));
      } else if (event.key === "Escape") {
        event.preventDefault();
        if (current.mode === "history") current.changeMode("range");
        else close();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
}