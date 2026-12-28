import { useEffect, useState } from 'react';
import {
  fetchMeasuredWindowInsets,
  getSyncWindowInsets,
  XhsLayoutInsets,
} from '../utils/xhsBridge';

function applyInsetsToCssVars(insets: XhsLayoutInsets): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--xhs-top', `${insets.contentTop}px`);
  rootStyle.setProperty('--xhs-bottom', `${insets.safeBottom}px`);
  rootStyle.setProperty('--xhs-left', `${insets.safeLeft}px`);
  rootStyle.setProperty('--xhs-right', `${insets.safeRight}px`);
}

export function useXhsWindowInfo() {
  const [insets, setInsets] = useState<XhsLayoutInsets>(() => {
    const sync = getSyncWindowInsets();
    if (typeof document !== 'undefined') {
      applyInsetsToCssVars(sync);
    }
    return sync;
  });

  const [isCompactLayout, setIsCompactLayout] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : true
  );

  useEffect(() => {
    let alive = true;

    const refresh = () => {
      setIsCompactLayout(window.innerWidth < 1024);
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
  };
}
