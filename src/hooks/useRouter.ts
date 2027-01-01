import { useCallback, useEffect, useState } from 'react';
import type { Route, VideoStudioTab, WorkspaceResourceTab } from '../types';

const VALID_TABS = new Set<WorkspaceResourceTab>([
  'pdf',
  'notes',
  'mindmap',
  'infographic',
  'quiz',
  'revision',
  'scratchpad',
]);

const VALID_VIDEO_TABS = new Set<VideoStudioTab>([
  'summary',
  'notes',
  'concepts',
  'mindmap',
  'questions',
  'scratchpad',
]);

export function parseHash(hash: string): Route {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(queryPart || '');

  if (segments.length === 0) return { page: 'subjects' };

  if (segments[0] === 'videos') {
    if (segments.length === 1) return { page: 'videos' };
    if (segments.length === 2) return { page: 'video-subject', subjectSlug: segments[1] };
    const rawVTab = params.get('tab') as VideoStudioTab | null;
    const vTab: VideoStudioTab | undefined = rawVTab && VALID_VIDEO_TABS.has(rawVTab) ? rawVTab : undefined;
    return {
      page: 'video-watch',
      subjectSlug: segments[1],
      playlistId: segments[2],
      videoId: segments[3] || params.get('v') || undefined,
      tab: vTab,
    };
  }

  if (segments[0] === 'subjects') {
    if (segments.length === 1) return { page: 'subjects' };
    if (segments.length === 2) {
      return { page: 'subject', subjectSlug: segments[1] };
    }
    // Redirect legacy #/subjects/:slug/videos[/:playlistId] to #/videos/:slug[/:playlistId]
    if (segments.length >= 3 && segments[2] === 'videos') {
      if (segments[3]) {
        return {
          page: 'video-watch',
          subjectSlug: segments[1],
          playlistId: segments[3],
          videoId: params.get('v') || undefined,
        };
      }
      return { page: 'video-subject', subjectSlug: segments[1] };
    }
    if (segments.length >= 4 && segments[2] === 'chapters') {
      const rawTab = params.get('tab') as WorkspaceResourceTab | null;
      const tab: WorkspaceResourceTab | null = rawTab && VALID_TABS.has(rawTab) ? rawTab : null;
      return {
        page: 'chapter',
        subjectSlug: segments[1],
        chapterId: segments[3],
        tab,
      };
    }
    return { page: 'subject', subjectSlug: segments[1] };
  }

  if (segments[0] === 'revision' || segments[0] === 'bookmarks') {
    return { page: 'revision' };
  }
  if (segments[0] === 'progress') return { page: 'progress' };
  if (segments[0] === 'settings') return { page: 'settings' };
  if (segments[0] === 'profile') return { page: 'profile' };

  return { page: 'subjects' };
}

export function routeToHash(route: Route): string {
  switch (route.page) {
    case 'subjects':
      return '#/subjects';
    case 'subject':
      return `#/subjects/${encodeURIComponent(route.subjectSlug)}`;
    case 'videos':
      return '#/videos';
    case 'video-subject':
      return `#/videos/${encodeURIComponent(route.subjectSlug)}`;
    case 'video-watch': {
      const base = `#/videos/${encodeURIComponent(route.subjectSlug)}/${encodeURIComponent(route.playlistId)}`;
      const withVid = route.videoId ? `${base}/${encodeURIComponent(route.videoId)}` : base;
      return route.tab && route.tab !== 'summary' ? `${withVid}?tab=${route.tab}` : withVid;
    }
    case 'chapter': {
      const base = `#/subjects/${encodeURIComponent(route.subjectSlug)}/chapters/${encodeURIComponent(route.chapterId)}`;
      return route.tab ? `${base}?tab=${route.tab}` : base;
    }
    case 'revision':
      return '#/revision';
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
    if (typeof window === 'undefined') return { page: 'subjects' };
    return parseHash(window.location.hash);
  });

  useEffect(() => {
    const syncCanonical = () => {
      const raw = window.location.hash;
      const parsed = parseHash(raw);
      const canonical = routeToHash(parsed);
      if (
        raw === '' ||
        raw === '#' ||
        raw === '#/' ||
        raw.startsWith('#/bookmarks') ||
        raw.startsWith('#/planner') ||
        raw.startsWith('#/dashboard') ||
        /\/subjects\/[^/]+\/videos/.test(raw)
      ) {
        window.history.replaceState(null, '', canonical);
      }
      setRoute(parsed);
    };

    syncCanonical();
    window.addEventListener('hashchange', syncCanonical);
    return () => window.removeEventListener('hashchange', syncCanonical);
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
