import { useCallback, useEffect, useRef, useState } from 'react';

export function useSearch(searchFn, delay = 500) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const timer = useRef(null);
  const request = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    request.current?.abort();
  }, []);

  useEffect(() => stop, [stop]);

  const cancel = useCallback(() => {
    stop();
    setLoading(false);
    setResults(null);
    setError(null);
  }, [stop]);

  const search = useCallback(query => {
    cancel();
    if (!query.trim()) return;

    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const data = await searchFn(query.trim(), controller.signal);
        if (!controller.signal.aborted) setResults(data);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, delay);
  }, [cancel, delay, searchFn]);

  return { results, loading, error, search, cancel };
}
