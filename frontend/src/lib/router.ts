import { useEffect, useState } from 'react';

export type Route = '/' | '/practice' | '/topics';

export function normalisePath(path: string): Route {
  const clean = path.replace(/\/+$/, '') || '/';
  if (clean === '/practice') return '/practice';
  if (clean === '/topics') return '/topics';
  return '/';
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    normalisePath(typeof window === 'undefined' ? '/' : window.location.pathname)
  );

  useEffect(() => {
    const onPop = () => setRoute(normalisePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to: Route) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return { route, navigate };
}
