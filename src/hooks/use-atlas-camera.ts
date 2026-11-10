import { useEffect, useState } from "react";

const FOCUS_KEY = "throughlines-auto-focus";
export function useAtlasCamera() {
  const [autoFocus, setAutoFocus] = useState(true);
  const [resetView, setResetView] = useState(0);
  useEffect(() => {
    try { setAutoFocus(localStorage.getItem(FOCUS_KEY) !== "off"); } catch { /* Restricted storage keeps the default. */ }
  }, []);
  const toggleFocus = () => setAutoFocus(value => {
    try { localStorage.setItem(FOCUS_KEY, value ? "off" : "on"); } catch { /* Storage is optional. */ }
    return !value;
  });
  return { autoFocus, toggleFocus, resetView, reset: () => setResetView(value => value + 1) };
}