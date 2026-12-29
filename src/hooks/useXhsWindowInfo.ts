import { useEffect, useLayoutEffect, useState } from 'react';
import { fetchMeasuredWindowInsets, getSyncWindowInsets, XhsLayoutInsets } from '../utils/xhsBridge';

function applyInsetsToCssVars(insets: XhsLayoutInsets): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--xhs-top', `${insets.contentTop}px`);
  rootStyle.setProperty('--xhs-bottom', `${insets.safeBottom}px`);
  rootStyle.setProperty('--xhs-left', `${insets.safeLeft}px`);
  rootStyle.setProperty('--xhs-right', `${insets.safeRight}px`);
}

function viewport() {
  return { compact: window.innerWidth < 1024, landscape: window.innerWidth > window.innerHeight };
}

export function useXhsWindowInfo() {
  const [insets, setInsets] = useState<XhsLayoutInsets>(() => {
    const sync = getSyncWindowInsets();
    if (typeof document !== 'undefined') {
      applyInsetsToCssVars(sync);
    }
    return sync;
  });

  const [{ compact: isCompactLayout, landscape }, setViewport] = useState(viewport);
  const [requested, setRequested] = useState<boolean | null>(null);
  const isLandscape = requested ?? landscape;
  const turn = isLandscape === landscape ? null : isLandscape ? 'cw' : 'ccw';

  // Keep the editor mounted. A real device rotation takes over from the virtual one.
  useLayoutEffect(() => {
    const root = document.getElementById('root')!;
    if (turn) root.dataset.turn = turn;
    return () => {
      delete root.dataset.turn;
    };
  }, [turn]);

  useEffect(() => {
    let alive = true;

    const refresh = () => {
      const next = viewport();
      setViewport(next);
      setRequested((current) => (!next.compact || current === next.landscape ? null : current));
      fetchMeasuredWindowInsets().then((measured) => {
        if (!alive) return;
        applyInsetsToCssVars(measured);
        setInsets(measured);
      });
    };

    refresh();
    window.addEventListener('resize', refresh);
    window.addEventListener('orientationchange', refresh);

    return () => {
      alive = false;
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
    };
  }, []);

  return {
    insets,
    isCompactLayout,
    isLandscape,
    toggleOrientation: () => setRequested((current) => (current === null ? !landscape : null)),
  };
}
