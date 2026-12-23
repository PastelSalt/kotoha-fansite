import { useCallback, useEffect, useRef, useState } from 'react';
import { getJson } from './api.js';

export function usePagedList({ endpoint, limit = 20, axis = 'y', onItems }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [done, setDone] = useState(false);

  const containerRef = useRef(null);
  const sentinelRef = useRef(null);
  const stateRef = useRef({ cursor: null, done: false, busy: false, items: [] });
  const onItemsRef = useRef(onItems);
  onItemsRef.current = onItems;

  const fetchPage = useCallback(async (cursorVal) => {
    const url = new URL(endpoint, location.origin);
    url.searchParams.set('limit', String(limit));
    if (cursorVal) url.searchParams.set('cursor', cursorVal);
    const page = await getJson(url.pathname + url.search);
    const nextItems = [...stateRef.current.items, ...page.items];
    const nextDone = !page.nextCursor;
    stateRef.current = {
      items: nextItems,
      cursor: page.nextCursor,
      done: nextDone,
      busy: false,
    };
    setItems(nextItems);
    setDone(nextDone);
    setStatus('ready');
    onItemsRef.current?.(nextItems);
    return page;
  }, [endpoint, limit]);

  const load = useCallback(async () => {
    stateRef.current = { cursor: null, done: false, busy: true, items: [] };
    setStatus('loading');
    try {
      await fetchPage(null);
    } catch (err) {
      console.warn(err);
      stateRef.current.busy = false;
      setStatus('error');
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    const s = stateRef.current;
    if (s.busy || s.done) return;
    s.busy = true;
    try {
      await fetchPage(s.cursor);
    } catch (err) {
      console.warn(err);
      s.busy = false;
    }
  }, [fetchPage]);

  useEffect(() => {
    if (axis === 'page' || status !== 'ready' || done) return undefined;
    const sentinel = sentinelRef.current;
    const container = containerRef.current;
    if (!sentinel || !container) return undefined;

    let io = null;
    const bind = () => {
      io?.disconnect();
      const useViewportRoot = axis === 'y' && window.innerWidth <= 799;
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) loadMore();
        },
        {
          root: useViewportRoot ? null : container,
          rootMargin: axis === 'x' ? '0px 240px 0px 0px' : '0px 0px 240px 0px',
        },
      );
      io.observe(sentinel);
    };

    bind();
    const mq = matchMedia('(max-width: 799px)');
    mq.addEventListener('change', bind);
    return () => {
      io?.disconnect();
      mq.removeEventListener('change', bind);
    };
  }, [status, done, axis, loadMore]);

  return { items, status, done, containerRef, sentinelRef, load, loadMore };
}
