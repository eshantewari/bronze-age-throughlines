import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAtlasPresence } from "./use-atlas-presence";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it("fades removed records for 350ms and then removes them", () => {
  let frame: FrameRequestCallback | undefined;
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const { result, rerender } = renderHook(({ items }) => useAtlasPresence(items, false), { initialProps: { items: [{ id: "A" }] } });
  rerender({ items: [] });
  act(() => frame?.(175));
  expect(result.current[0]?.active).toBe(false);
  expect(result.current[0]?.opacity).toBe(0.5);
  act(() => frame?.(350));
  expect(result.current).toEqual([]);
});
it("skips fades when reduced motion is requested", () => {
  const { result, rerender } = renderHook(({ items }) => useAtlasPresence(items, true), { initialProps: { items: [{ id: "A" }] } });
  rerender({ items: [] });
  expect(result.current).toEqual([]);
});