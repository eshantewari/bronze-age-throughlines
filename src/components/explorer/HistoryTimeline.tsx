import * as Slider from "@radix-ui/react-slider";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HISTORY_END, HISTORY_START, HISTORY_SPEEDS } from "@/lib/history-playback";
import type { useHistoryPlayback } from "@/hooks/use-history-playback";
import { Timeline } from "./AtlasControls";
import { HistoryHint } from "./HistoryHint";

type Playback = ReturnType<typeof useHistoryPlayback>;
export function HistoryTimeline({ playback, from, to, onChange }: {
  playback: Playback; from: number; to: number; onChange: (from: number, to: number) => void;
}) {
  const history = playback.mode === "history";
  return <div className="atlas-panel history-timeline pointer-events-auto rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md" data-playing={playback.playing}>
    <div className="flex items-center gap-1 border-b border-border px-2 py-1 sm:px-3 sm:py-2" role="group" aria-label="Timeline mode">
      <Button variant="ghost" size="sm" aria-pressed={!history} className={`h-7 text-xs sm:h-8 sm:text-sm ${!history ? "bg-accent text-foreground" : "text-muted-foreground"}`} onClick={() => playback.changeMode("range")}>Explore Range</Button>
      <Button variant="ghost" size="sm" aria-pressed={history} className={`h-7 text-xs sm:h-8 sm:text-sm ${history ? "bg-accent text-foreground" : "text-muted-foreground"}`} onClick={() => playback.changeMode("history")}>Play History</Button>
    </div>
    {!history ? <Timeline from={from} to={to} onChange={onChange} embedded /> : <div className="history-body px-2 pb-1 pt-1 sm:px-4 sm:pb-3 sm:pt-3">
      <div className="history-toolbar sm:mb-2">
        <div className="history-buttons flex items-center gap-0.5" role="group" aria-label="History playback controls">
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Restart from 3300 BCE" title="Restart from 3300 BCE" onClick={playback.restart}><RotateCcw className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Step backward 25 years" title="25 years earlier" onClick={() => playback.scrub(playback.year + 25)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" aria-label={playback.playing ? "Pause history" : "Play history"} title={playback.playing ? "Pause" : "Play"} onClick={playback.toggle}>{playback.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Step forward 25 years" title="25 years later" onClick={() => playback.scrub(playback.year - 25)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="history-date"><p className="history-year whitespace-nowrap font-serif text-xl leading-none text-foreground tabular-nums sm:text-4xl" data-testid="history-year">{playback.year} <span className="font-sans text-[10px] text-muted-foreground sm:text-xs">BCE</span></p><p className="history-status mt-1 hidden text-[10px] text-muted-foreground sm:block">{playback.playing ? "Playing" : playback.year === HISTORY_END ? "Complete" : "Paused"}</p></div>
        <Select value={String(playback.speed)} onValueChange={value => { const speed = HISTORY_SPEEDS.find(s => String(s) === value); if (speed !== undefined) playback.changeSpeed(speed); }}>
          <SelectTrigger aria-label="Playback speed" className="history-speed h-8 w-[72px] shrink-0 px-2 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{HISTORY_SPEEDS.map(speed => <SelectItem key={speed} value={String(speed)}>{speed}×</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Slider.Root className="relative flex h-6 w-full touch-none select-none items-center" min={-HISTORY_START} max={-HISTORY_END} step={1} value={[-playback.year]} onValueChange={([year]) => { if (year !== undefined) playback.scrub(-year); }}>
        <Slider.Track className="relative h-[3px] w-full grow bg-border"><Slider.Range className="absolute h-full bg-primary" /></Slider.Track>
        <Slider.Thumb aria-label="Historical year" aria-valuetext={`${playback.year} BCE`} className="block h-5 w-3 cursor-grab rounded-sm border border-primary bg-primary outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </Slider.Root>
      <div className="history-endpoints hidden justify-between text-[10px] tabular-nums text-muted-foreground sm:flex"><span>3300 BCE</span><span>500 BCE</span></div>
    </div>}
    {history && <div className="history-hint hidden sm:block"><HistoryHint /></div>}
  </div>;
}