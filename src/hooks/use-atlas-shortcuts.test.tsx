import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useHistoryPlayback } from "./use-history-playback";
import { useAtlasShortcuts } from "./use-atlas-shortcuts";

afterEach(cleanup);
const key = (key: string, code = key, target: EventTarget = window) => act(() => { target.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })); });
function setup() {
  const dismiss = vi.fn();
  const hook = renderHook(() => { const playback = useHistoryPlayback(); useAtlasShortcuts(playback, dismiss); return playback; });
  return { ...hook, dismiss };
}
describe("atlas keyboard controls", () => {
  it("Space enters history and toggles play/pause", () => {
    const { result } = setup();
    key(" ", "Space"); expect(result.current.mode).toBe("history"); expect(result.current.playing).toBe(true);
    key(" ", "Space"); expect(result.current.playing).toBe(false);
  });
  it("left steps backward 25 years and pauses", () => {
    const { result } = setup(); act(() => result.current.scrub(1600));
    key("ArrowLeft"); expect(result.current.year).toBe(1625); expect(result.current.playing).toBe(false);
    act(() => result.current.scrub(3300)); key("ArrowLeft"); expect(result.current.year).toBe(3300);
  });
  it("right steps forward 25 years and clamps at 500 BCE", () => {
    const { result } = setup(); act(() => result.current.scrub(1600));
    key("ArrowRight"); expect(result.current.year).toBe(1575);
    act(() => result.current.scrub(510)); key("ArrowRight"); expect(result.current.year).toBe(500);
  });
  it("Escape exits history before dismissing the selection", () => {
    const { result, dismiss } = setup(); act(() => result.current.changeMode("history"));
    key("Escape"); expect(result.current.mode).toBe("range"); expect(dismiss).not.toHaveBeenCalled();
    key("Escape"); expect(dismiss).toHaveBeenCalledOnce();
  });
  it("typing and focused controls retain their own keyboard behavior", () => {
    const { result } = setup();
    for (const tag of ["input", "textarea", "button"]) {
      const el = document.createElement(tag); document.body.append(el);
      key(" ", "Space", el); key("ArrowRight", "ArrowRight", el); el.remove();
    }
    expect(result.current.mode).toBe("range"); expect(result.current.year).toBe(3300);
  });
});