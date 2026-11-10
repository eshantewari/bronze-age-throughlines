import * as Slider from "@radix-ui/react-slider";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HISTORY_END, HISTORY_START, HISTORY_SPEEDS } from "@/lib/history-playback";
import type { useHistoryPlayback } from "@/hooks/use-history-playback";
import { Timeline } from "./AtlasControls";

type Playback = ReturnType<typeof useHistoryPlayback>;
export function HistoryTimeline({ playback, from, to, onChange }: {
  playback: Playback; from: number; to: number; onChange: (from: number, to: number) => void;
}) {
  const history = playback.mode === "history";
  return <div className="atlas-panel pointer-events-auto rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md">
    <div className="flex flex-wrap items-center gap-1 border-b border-border px-3 py-2" role="group" aria-label="Timeline mode">
      <Button variant="ghost" size="sm" aria-pressed={!history} className={!history ? "bg-accent text-foreground" : "text-muted-foreground"} onClick={() => playback.changeMode("range")}>Explore Range</Button>
      <Button variant="ghost" size="sm" aria-pressed={history} className={history ? "bg-accent text-foreground" : "text-muted-foreground"} onClick={() => playback.changeMode("history")}>Play History</Button>
    </div>
    {!history ? <Timeline from={from} to={to} onChange={onChange} embedded /> : <div className="px-4 pb-3 pt-2">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-primary" aria-label={playback.playing ? "Pause history" : "Play history"} title={playback.playing ? "Pause" : "Play"} onClick={playback.toggle}>{playback.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Restart from 3300 BCE" title="Restart from 3300 BCE" onClick={playback.restart}><RotateCcw className="h-4 w-4" /></Button>
        <p className="ml-auto whitespace-nowrap font-serif text-xl tabular-nums" data-testid="history-year">{playback.year} <span className="font-sans text-xs text-muted-foreground">BCE</span></p>
        <Select value={String(playback.speed)} onValueChange={value => { const speed = HISTORY_SPEEDS.find(s => String(s) === value); if (speed !== undefined) playback.changeSpeed(speed); }}>
          <SelectTrigger aria-label="Playback speed" className="h-8 w-[72px] shrink-0 px-2 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{HISTORY_SPEEDS.map(speed => <SelectItem key={speed} value={String(speed)}>{speed}×</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Slider.Root className="relative flex h-6 w-full touch-none select-none items-center" min={-HISTORY_START} max={-HISTORY_END} step={1} value={[-playback.year]} onValueChange={([year]) => { if (year !== undefined) playback.scrub(-year); }}>
        <Slider.Track className="relative h-[3px] w-full grow bg-border"><Slider.Range className="absolute h-full bg-primary" /></Slider.Track>
        <Slider.Thumb aria-label="Historical year" aria-valuetext={`${playback.year} BCE`} className="block h-5 w-3 cursor-grab rounded-sm border border-primary bg-primary outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </Slider.Root>
      <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground"><span>3300 BCE</span><span>500 BCE</span></div>
    </div>}
  </div>;
}