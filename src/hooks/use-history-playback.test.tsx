import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHistoryPlayback } from "./use-history-playback";

describe("history playback interactions", () => {
  let frame: FrameRequestCallback | undefined;
  let now = 0;
  beforeEach(() => {
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", vi.fn((callback: FrameRequestCallback) => { frame = callback; return 1; }));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); now = 0; frame = undefined; });
  const advance = (time: number) => act(() => { now = time; frame?.(time); });
  it("scrubbing pauses and restart returns to 3300 BCE", () => {
    const { result } = renderHook(useHistoryPlayback);
    act(() => result.current.changeMode("history"));
    act(() => result.current.toggle());
    advance(30_000);
    expect(result.current.year).toBe(1900);
    act(() => result.current.scrub(1600));
    expect(result.current.playing).toBe(false);
    expect(result.current.year).toBe(1600);
    act(() => result.current.restart());
    expect(result.current.year).toBe(3300);
  });
  it("automatically pauses at 500 BCE without looping", () => {
    const { result } = renderHook(useHistoryPlayback);
    act(() => result.current.changeMode("history"));
    act(() => result.current.toggle());
    advance(60_000);
    expect(result.current.year).toBe(500);
    expect(result.current.playing).toBe(false);
  });
  it("mode changes pause without discarding the cursor", () => {
    const { result } = renderHook(useHistoryPlayback);
    act(() => result.current.changeMode("history"));
    act(() => result.current.scrub(1200));
    act(() => result.current.toggle());
    act(() => result.current.changeMode("range"));
    expect(result.current.playing).toBe(false);
    act(() => result.current.changeMode("history"));
    expect(result.current.year).toBe(1200);
  });
  it("hidden tabs pause playback", () => {
    const { result } = renderHook(useHistoryPlayback);
    act(() => result.current.changeMode("history"));
    act(() => result.current.toggle());
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.playing).toBe(false);
  });
});