import { useEffect, useRef } from "react";

// Keeps an app's inner screens in the browser history, so Back and Forward
// move one screen at a time inside the app instead of jumping out of it.
// `restorable` lists the screens that can be reopened on their own (no open
// note, map or entry needed) when the app first loads from a history entry.
export function useHistoryView(appId, view, setView, initial, restorable = [initial]) {
  const viewRef = useRef(view);
  const fromPop = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { viewRef.current = view; }, [view]);

  useEffect(() => {
    const s = window.history.state || {};
    if (!mounted.current) {
      mounted.current = true;
      if (s.app === appId && s.sub && s.sub !== view && restorable.includes(s.sub)) {
        fromPop.current = true;
        setView(s.sub);
      } else if (s.app === appId && s.sub !== view) {
        window.history.replaceState({ ...s, screen: "app", app: appId, sub: view }, "", window.location.pathname);
      }
      return;
    }
    if (fromPop.current) { fromPop.current = false; return; }
    if (s.app === appId && s.sub === view) return;
    window.history.pushState({ screen: "app", app: appId, sub: view }, "", window.location.pathname);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onPop = (e) => {
      const s = e.state;
      if (!s || s.app !== appId) return;
      const next = s.sub || initial;
      if (next === viewRef.current) return;
      fromPop.current = true;
      setView(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
