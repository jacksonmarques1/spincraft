'use client';

import { useEffect, useRef, useState } from 'react';

export function useWheelPresentation() {
  const display = useRef<HTMLElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function close() {
      setIsFullscreen(false);
      fullscreenButton.current?.focus({ preventScroll: true });
    }
    function sync() {
      if (document.fullscreenElement === display.current) setIsFullscreen(true);
      else close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isFullscreen && !document.fullscreenElement) close();
    }
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('keydown', escape);
    };
  }, [isFullscreen]);

  async function toggleFullscreen() {
    if (isFullscreen) {
      if (document.fullscreenElement === display.current) await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
      fullscreenButton.current?.focus({ preventScroll: true });
    } else {
      setIsFullscreen(true);
      if (document.fullscreenEnabled) await display.current?.requestFullscreen?.().catch(() => {});
    }
  }
  return { display, fullscreenButton, isFullscreen, toggleFullscreen };
}
