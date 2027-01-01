import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PlaylistCatalog, VideoPlaylist } from '../types';

const CUSTOM_PLAYLISTS_KEY = 'csir_lsbt_playlists_v1';

interface StoredPlaylistOverrides {
  custom: VideoPlaylist[];
  statusOverrides: Record<string, boolean>;
}

const EMPTY_OVERRIDES: StoredPlaylistOverrides = {
  custom: [],
  statusOverrides: {},
};

export function extractYouTubePlaylistId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtu.be'
    ) {
      const listId = parsed.searchParams.get('list');
      if (listId && /^[A-Za-z0-9_-]{8,}$/.test(listId)) {
        return listId;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizePlaylistUrl(playlistId: string): string {
  return `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`;
}

export function getPlaylistSubjectSlugs(playlist: VideoPlaylist): string[] {
  const list = [playlist.subjectId, ...(Array.isArray(playlist.subjectIds) ? playlist.subjectIds : [])].filter(Boolean);
  return Array.from(new Set(list));
}

export function getPlaylistGroupKey(playlist: VideoPlaylist): string {
  return [...getPlaylistSubjectSlugs(playlist)].sort().join('__');
}

export function getCombinedSubjectTitle(
  subjectSlugs: string[],
  subjectNameBySlug: Map<string, string>,
): string {
  return subjectSlugs.map((slug) => subjectNameBySlug.get(slug) || slug).join(' + ');
}

export function matchesSubject(playlist: VideoPlaylist, subjectSlug: string): boolean {
  if (playlist.subjectId === subjectSlug) return true;
  if (Array.isArray(playlist.subjectIds) && playlist.subjectIds.includes(subjectSlug)) return true;
  return false;
}

export function usePlaylists() {
  const [basePlaylists, setBasePlaylists] = useState<VideoPlaylist[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [overrides, setOverrides] = useState<StoredPlaylistOverrides>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PLAYLISTS_KEY);
      if (!raw) return EMPTY_OVERRIDES;
      const parsed = JSON.parse(raw) as Partial<StoredPlaylistOverrides>;
      return {
        custom: Array.isArray(parsed.custom) ? parsed.custom : [],
        statusOverrides:
          parsed.statusOverrides && typeof parsed.statusOverrides === 'object'
            ? parsed.statusOverrides
            : {},
      };
    } catch {
      return EMPTY_OVERRIDES;
    }
  });

  useEffect(() => {
    let cancelled = false;
    fetch('./data/playlists.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<PlaylistCatalog>;
      })
      .then((data) => {
        if (!cancelled) {
          setBasePlaylists(Array.isArray(data.playlists) ? data.playlists : []);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBasePlaylists([]);
          setLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PLAYLISTS_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  }, [overrides]);

  const allPlaylists = useMemo<VideoPlaylist[]>(() => {
    const mergedBase = basePlaylists.map((pl) => ({
      ...pl,
      active:
        Object.prototype.hasOwnProperty.call(overrides.statusOverrides, pl.id)
          ? overrides.statusOverrides[pl.id]
          : pl.active,
    }));
    const mergedCustom = overrides.custom.map((pl) => ({
      ...pl,
      isCustom: true,
      active:
        Object.prototype.hasOwnProperty.call(overrides.statusOverrides, pl.id)
          ? overrides.statusOverrides[pl.id]
          : pl.active,
    }));
    return [...mergedBase, ...mergedCustom];
  }, [basePlaylists, overrides]);

  const getPlaylistsForSubject = useCallback(
    (subjectSlug: string, includeInactive = false): VideoPlaylist[] =>
      allPlaylists.filter(
        (pl) => matchesSubject(pl, subjectSlug) && (includeInactive || pl.active),
      ),
    [allPlaylists],
  );

  const getVideoCount = useCallback((pl: VideoPlaylist): number => {
    if (Array.isArray(pl.videos) && pl.videos.length > 0) return pl.videos.length;
    return typeof pl.videoCount === 'number' && pl.videoCount > 0 ? pl.videoCount : 0;
  }, []);

  const getSubjectWidePlaylists = useCallback(
    (subjectSlug: string): VideoPlaylist[] =>
      allPlaylists.filter(
        (pl) => pl.active && pl.scope === 'subject-wide' && matchesSubject(pl, subjectSlug),
      ),
    [allPlaylists],
  );

  const getChapterSpecificPlaylists = useCallback(
    (subjectSlug: string, chapterId: string): VideoPlaylist[] =>
      allPlaylists.filter(
        (pl) =>
          pl.active &&
          pl.scope === 'chapter-specific' &&
          matchesSubject(pl, subjectSlug) &&
          Array.isArray(pl.chapterIds) &&
          pl.chapterIds.includes(chapterId),
      ),
    [allPlaylists],
  );

  const addPlaylist = useCallback(
    (entry: Omit<VideoPlaylist, 'id' | 'youtubePlaylistId' | 'youtubeUrl' | 'isCustom'> & { url: string }): {
      ok: boolean;
      error?: string;
      playlist?: VideoPlaylist;
    } => {
      const playlistId = extractYouTubePlaylistId(entry.url);
      if (!playlistId) {
        return {
          ok: false,
          error: 'Enter a valid YouTube playlist URL containing ?list=...',
        };
      }
      if (!entry.title.trim()) {
        return { ok: false, error: 'Playlist title is required.' };
      }
      const id = `custom-${playlistId}-${Date.now().toString(36).slice(-4)}`;
      const playlist: VideoPlaylist = {
        id,
        subjectId: entry.subjectId,
        subjectIds:
          entry.subjectIds && entry.subjectIds.length > 0 ? entry.subjectIds : [entry.subjectId],
        title: entry.title.trim(),
        youtubePlaylistId: playlistId,
        youtubeUrl: normalizePlaylistUrl(playlistId),
        thumbnail: entry.thumbnail.trim(),
        channelName: entry.channelName.trim() || 'YouTube',
        curatedBy: entry.curatedBy?.trim() || undefined,
        videoCount: entry.videoCount && entry.videoCount > 0 ? entry.videoCount : undefined,
        language: entry.language.trim() || 'English',
        description: entry.description.trim(),
        topics: entry.topics.filter(Boolean),
        scope: entry.scope,
        chapterIds: entry.scope === 'chapter-specific' ? entry.chapterIds : [],
        active: entry.active,
        isCustom: true,
      };
      setOverrides((prev) => ({
        ...prev,
        custom: [...prev.custom, playlist],
      }));
      return { ok: true, playlist };
    },
    [],
  );

  const togglePlaylistActive = useCallback((playlistId: string, nextActive: boolean) => {
    setOverrides((prev) => ({
      ...prev,
      statusOverrides: {
        ...prev.statusOverrides,
        [playlistId]: nextActive,
      },
    }));
  }, []);

  const removeCustomPlaylist = useCallback((playlistId: string) => {
    setOverrides((prev) => ({
      ...prev,
      custom: prev.custom.filter((p) => p.id !== playlistId),
    }));
  }, []);

  const exportPlaylistsJson = useCallback((): string => {
    const clean = allPlaylists.map(({ isCustom: _c, ...rest }) => rest);
    return JSON.stringify({ schemaVersion: 2, playlists: clean }, null, 2);
  }, [allPlaylists]);

  return {
    loaded,
    allPlaylists,
    getVideoCount,
    getPlaylistsForSubject,
    getSubjectWidePlaylists,
    getChapterSpecificPlaylists,
    addPlaylist,
    togglePlaylistActive,
    removeCustomPlaylist,
    exportPlaylistsJson,
  };
}
