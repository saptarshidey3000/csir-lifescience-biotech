import { useCallback, useEffect, useState } from 'react';
import type { Route, WorkspaceResourceTab } from '../types';

const VALID_TABS = new Set<WorkspaceResourceTab>([
  'overview',
  'pdf',
  'notes',
  'mindmap',
  'infographic',
  'video',
  'quiz',
  'revision',
  'scratchpad',
]);

export function parseHash(hash: string): Route {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(queryPart || '');

  if (segments.length === 0) return { page: 'dashboard' };
  if (segments[0] === 'subjects') {
    if (segments.length === 1) return { page: 'subjects' };
    if (segments.length === 2) {
      return { page: 'subject', subjectSlug: segments[1] };
    }
    if (segments.length >= 4 && segments[2] === 'chapters') {
      const rawTab = params.get('tab') as WorkspaceResourceTab | null;
      const tab: WorkspaceResourceTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'overview';
      return {
        page: 'chapter',
        subjectSlug: segments[1],
        chapterId: segments[3],
        tab,
      };
    }
    return { page: 'subject', subjectSlug: segments[1] };
  }
  if (segments[0] === 'bookmarks') return { page: 'bookmarks' };
  if (segments[0] === 'planner') return { page: 'planner' };
  if (segments[0] === 'progress') return { page: 'progress' };
  if (segments[0] === 'settings') return { page: 'settings' };
  if (segments[0] === 'profile') return { page: 'profile' };

  return { page: 'dashboard' };
}

export function routeToHash(route: Route): string {
  switch (route.page) {
    case 'dashboard':
      return '#/';
    case 'subjects':
      return '#/subjects';
    case 'subject':
      return `#/subjects/${encodeURIComponent(route.subjectSlug)}`;
    case 'chapter': {
      const base = `#/subjects/${encodeURIComponent(route.subjectSlug)}/chapters/${encodeURIComponent(route.chapterId)}`;
      return route.tab && route.tab !== 'overview' ? `${base}?tab=${route.tab}` : base;
    }
    case 'bookmarks':
      return '#/bookmarks';
    case 'planner':
      return '#/planner';
    case 'progress':
      return '#/progress';
    case 'settings':
      return '#/settings';
    case 'profile':
      return '#/profile';
  }
}

export function useRouter() {
  const [route, setRoute] = useState<Route>(() => {
    if (typeof window === 'undefined') return { page: 'dashboard' };
    return parseHash(window.location.hash);
  });

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route, options?: { replace?: boolean; preserveScroll?: boolean }) => {
    const targetHash = routeToHash(next);
    if (options?.replace) {
      window.history.replaceState(null, '', targetHash);
    } else if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    if (!options?.preserveScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return { route, navigate };
}
