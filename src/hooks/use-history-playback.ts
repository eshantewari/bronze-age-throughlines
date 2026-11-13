import { useCallback, useEffect, useRef, useState } from "react";
import { clampHistoryYear, HISTORY_END, HISTORY_START, historyYearAfter, type HistorySpeed, type TimelineMode } from "@/lib/history-playback";

export function useHistoryPlayback(initial?: { mode: TimelineMode; year: number; speed: HistorySpeed }) {
  const [mode, setMode] = useState<TimelineMode>(initial?.mode ?? "range");
  const [year, setYear] = useState(initial?.year ?? HISTORY_START);
  const preciseYear = useRef(initial?.year ?? HISTORY_START);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<HistorySpeed>(initial?.speed ?? 1);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setReducedMotion(media.matches); if (media.matches) setPlaying(false); };
    sync(); media.addEventListener("change", sync);
    const visibility = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", sync); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  useEffect(() => {
    if (!playing || mode !== "history") return;
    const start = preciseYear.current;
    const began = performance.now();
    let frame = 0;
    const advance = (now: number) => {
      const next = historyYearAfter(start, now - began, speed);
      preciseYear.current = next;
      setYear(Math.ceil(next));
      if (next <= HISTORY_END) { setPlaying(false); return; }
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, mode, speed]);

  const scrub = useCallback((next: number) => {
    setPlaying(false);
    preciseYear.current = clampHistoryYear(next);
    setYear(Math.round(preciseYear.current));
  }, []);
  const changeMode = (next: TimelineMode) => { setPlaying(false); setMode(next); };
  const toggle = () => {
    if (document.hidden) return;
    if (!playing && preciseYear.current <= HISTORY_END) scrub(HISTORY_START);
    setPlaying((value) => !value);
  };
  return { mode, year, playing, speed, reducedMotion, changeMode, toggle, scrub,
    restart: () => scrub(HISTORY_START), changeSpeed: setSpeed };
}