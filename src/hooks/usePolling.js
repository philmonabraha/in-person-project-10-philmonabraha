import { useEffect, useRef } from 'react';

export function usePolling(callback, interval = 30000, enabled = true) {
  const latestCallback = useRef(callback);

  useEffect(() => {
    latestCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;
    latestCallback.current();
    const timer = setInterval(() => latestCallback.current(), interval);
    return () => clearInterval(timer);
  }, [enabled, interval]);

  return { refresh: () => latestCallback.current() };
}
