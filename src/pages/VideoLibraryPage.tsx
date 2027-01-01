import { useMemo, useState } from 'react';
import { ArrowRight, Play, PlaySquare, Search, Settings2, Youtube } from 'lucide-react';
import { PlaylistManagerPanel } from '../components/PlaylistManagerPanel';
import {
  getCombinedSubjectTitle,
  getPlaylistGroupKey,
  getPlaylistSubjectSlugs,
} from '../hooks/usePlaylists';
import type { Manifest, Route, VideoPlaylist } from '../types';
import { getSubjectVisual } from '../utils/subjects';

interface VideoLibraryPageProps {
  manifest: Manifest;
  playlists: VideoPlaylist[];
  isVideoComplete: (playlistId: string, videoId: string) => boolean;
  onAddPlaylist: (
    entry: Omit<VideoPlaylist, 'id' | 'youtubePlaylistId' | 'youtubeUrl' | 'isCustom'> & { url: string },
  ) => { ok: boolean; error?: string };
  onToggleActive: (playlistId: string, nextActive: boolean) => void;
  onRemoveCustom: (playlistId: string) => void;
  onExportJson: () => string;
  onNavigate: (route: Route) => void;
}

type StatusFilter = 'ALL' | 'not_started' | 'in_progress' | 'completed';

export function VideoLibraryPage({
  manifest,
  playlists,
  isVideoComplete,
  onAddPlaylist,
  onToggleActive,
  onRemoveCustom,
  onExportJson,
  onNavigate,
}: VideoLibraryPageProps) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [showManager, setShowManager] = useState(false);

  const activePlaylists = useMemo(() => playlists.filter((p) => p.active), [playlists]);

  const subjectNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of manifest.subjects) {
      map.set(s.slug, s.name);
    }
    return map;
  }, [manifest.subjects]);

  const subjectIndexBySlug = useMemo(() => {
    const map = new Map<string, number>();
    manifest.subjects.forEach((s, i) => map.set(s.slug, i));
    return map;
  }, [manifest.subjects]);

  // All individual subjects that appear in at least one active playlist (for dropdown filter)
  const availableFilterSubjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pl of activePlaylists) {
      for (const slug of getPlaylistSubjectSlugs(pl)) {
        counts.set(slug, (counts.get(slug) || 0) + 1);
      }
    }
    return manifest.subjects
      .filter((s) => counts.has(s.slug))
      .map((s) => ({ slug: s.slug, name: s.name, count: counts.get(s.slug) || 0 }));
  }, [manifest.subjects, activePlaylists]);

  // Merge playlists that share the exact same subject combination into ONE card (zero duplicates!)
  const mergedGroups = useMemo(() => {
    const bucket = new Map<
      string,
      {
        key: string;
        subjectSlugs: string[];
        primarySlug: string;
        combinedTitle: string;
        playlists: VideoPlaylist[];
      }
    >();

    for (const pl of activePlaylists) {
      const key = getPlaylistGroupKey(pl);
      const slugs = getPlaylistSubjectSlugs(pl);
      const existing = bucket.get(key);
      if (existing) {
        existing.playlists.push(pl);
      } else {
        bucket.set(key, {
          key,
          subjectSlugs: slugs,
          primarySlug: slugs[0] || pl.subjectId,
          combinedTitle: getCombinedSubjectTitle(slugs, subjectNameBySlug),
          playlists: [pl],
        });
      }
    }

    return Array.from(bucket.values()).map((grp) => {
      let totalVideos = 0;
      let completedVideos = 0;
      for (const pl of grp.playlists) {
        const vids = pl.videos || [];
        totalVideos += vids.length > 0 ? vids.length : pl.videoCount || 0;
        for (const v of vids) {
          if (isVideoComplete(pl.id, v.id)) completedVideos += 1;
        }
      }
      const pct = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;
      const status: Exclude<StatusFilter, 'ALL'> =
        totalVideos > 0 && completedVideos === totalVideos
          ? 'completed'
          : completedVideos > 0
            ? 'in_progress'
            : 'not_started';

      return {
        ...grp,
        playlistCount: grp.playlists.length,
        totalVideos,
        completedVideos,
        pct,
        status,
      };
    });
  }, [activePlaylists, subjectNameBySlug, isVideoComplete]);

  // Unique totals across active playlists (never double-counted!)
  const overallStats = useMemo(() => {
    let totalVideos = 0;
    let completedVideos = 0;
    for (const pl of activePlaylists) {
      const vids = pl.videos || [];
      totalVideos += vids.length > 0 ? vids.length : pl.videoCount || 0;
      for (const v of vids) {
        if (isVideoComplete(pl.id, v.id)) completedVideos += 1;
      }
    }
    const pct = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;
    return {
      groupCount: mergedGroups.length,
      totalPlaylists: activePlaylists.length,
      totalVideos,
      completedVideos,
      pct,
    };
  }, [activePlaylists, mergedGroups.length, isVideoComplete]);

  const trimmedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return mergedGroups.filter((grp) => {
      if (subjectFilter !== 'ALL' && !grp.subjectSlugs.includes(subjectFilter)) return false;
      if (statusFilter !== 'ALL' && grp.status !== statusFilter) return false;
      if (trimmedQuery) {
        const titleMatch = grp.combinedTitle.toLowerCase().includes(trimmedQuery);
        const playlistMatch = grp.playlists.some((pl) =>
          `${pl.title} ${pl.channelName} ${pl.description} ${pl.topics.join(' ')} ${(pl.videos || []).map((v) => v.title).join(' ')}`
            .toLowerCase()
            .includes(trimmedQuery),
        );
        if (!titleMatch && !playlistMatch) return false;
      }
      return true;
    });
  }, [mergedGroups, subjectFilter, statusFilter, trimmedQuery]);

  const openGroup = (grp: (typeof mergedGroups)[number]) => {
    if (grp.playlists.length === 1) {
      onNavigate({
        page: 'video-watch',
        subjectSlug: grp.primarySlug,
        playlistId: grp.playlists[0].id,
      });
      return;
    }
    onNavigate({
      page: 'video-subject',
      subjectSlug: grp.primarySlug,
    });
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Independent Video LMS</p>
          <h1 className="page-title">Video Library</h1>
          <p className="section-sub">
            Your complete collection of CSIR NET video lectures, organized by subject and playlist.
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-sm${showManager ? ' btn-primary' : ''}`}
          onClick={() => setShowManager((v) => !v)}
        >
          <Settings2 size={14} />
          {showManager ? 'Hide Manager' : 'Manage Playlists'}
        </button>
      </div>

      {/* Overall Video Stats */}
      <div className="stats-row-4">
        <div className="surface-card">
          <div className="card-kicker">Playlist Groups</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28 }}>
            {overallStats.groupCount}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            no duplicates
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Playlists</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28 }}>
            {overallStats.totalPlaylists}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            unique YouTube series
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Videos Completed</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28 }}>
            {overallStats.completedVideos}
            <span style={{ fontSize: 16, color: 'var(--text-muted)', fontWeight: 400 }}>
              /{overallStats.totalVideos}
            </span>
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            individually tracked
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Watching Progress</div>
          <div
            className="metric-value"
            style={{
              marginTop: 8,
              fontSize: 28,
              color: overallStats.pct === 100 ? 'var(--success)' : 'var(--secondary)',
            }}
          >
            {overallStats.pct}%
          </div>
          <div className="progress-track" style={{ marginTop: 8 }}>
            <div
              className="progress-fill"
              style={{
                width: `${overallStats.pct}%`,
                background: overallStats.pct === 100 ? 'var(--success)' : 'var(--primary)',
              }}
            />
          </div>
        </div>
      </div>

      {showManager && (
        <div style={{ marginBottom: 22 }}>
          <PlaylistManagerPanel
            manifest={manifest}
            playlists={playlists}
            onAddPlaylist={onAddPlaylist}
            onToggleActive={onToggleActive}
            onRemoveCustom={onRemoveCustom}
            onExportJson={onExportJson}
          />
        </div>
      )}

      {/* Search & Filters */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="search-field" style={{ flex: 1, minWidth: 230 }}>
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search subjects, playlists, channels, or video titles…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search subjects and playlists"
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 210 }}
            value={subjectFilter}
            aria-label="Filter by subject"
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="ALL">All subjects with videos</option>
            {availableFilterSubjects.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.count})
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-row" style={{ gap: 6 }}>
          {(
            [
              ['ALL', 'All Status'],
              ['not_started', 'Not started'],
              ['in_progress', 'In progress'],
              ['completed', 'Completed'],
            ] as Array<[StatusFilter, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className="chip"
              aria-pressed={statusFilter === val}
              onClick={() => setStatusFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Merged Unique Playlist Cards (Shared Subjects Combined Into One Card) */}
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">Curated Video Playlists</h2>
          <p className="section-sub">
            Showing {filteredGroups.length} unique{' '}
            {filteredGroups.length === 1 ? 'collection' : 'collections'} — subjects sharing the same playlist
            are merged into one card with no duplicates.
          </p>
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <div className="empty-state">
          <PlaySquare size={32} style={{ color: 'var(--accent)' }} />
          <h3>No video playlists match those filters</h3>
          <p>Try clearing your search text, subject filter, or completion status filter.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setQuery('');
              setSubjectFilter('ALL');
              setStatusFilter('ALL');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="playlists-grid">
          {filteredGroups.map((grp) => {
            const leadPl = grp.playlists[0];
            const visual = getSubjectVisual(grp.primarySlug, subjectIndexBySlug.get(grp.primarySlug) || 0);
            const Icon = visual.icon;
            const ctaLabel =
              grp.playlists.length > 1
                ? 'Explore playlists'
                : grp.completedVideos === 0
                  ? 'Start watching'
                  : grp.completedVideos === grp.totalVideos
                    ? 'Watch again'
                    : 'Continue watching';

            return (
              <article key={grp.key} className="playlist-card">
                <button
                  type="button"
                  className="playlist-thumb-wrap"
                  onClick={() => openGroup(grp)}
                  aria-label={`Open ${grp.combinedTitle}`}
                >
                  {leadPl?.thumbnail ? (
                    <img src={leadPl.thumbnail} alt={leadPl.title} className="playlist-thumb" loading="lazy" />
                  ) : (
                    <div className="playlist-thumb-fallback">
                      <Icon size={34} />
                    </div>
                  )}
                  <div className="playlist-thumb-overlay">
                    <span className="playlist-play-circle">
                      <Play size={16} fill="currentColor" />
                    </span>
                  </div>
                  <span className="playlist-count-badge">
                    {grp.totalVideos} {grp.totalVideos === 1 ? 'video' : 'videos'}
                  </span>
                </button>

                <div className="playlist-card-body">
                  <div className="playlist-card-meta-row">
                    {grp.status === 'completed' ? (
                      <span className="pill pill-success">Completed</span>
                    ) : grp.status === 'in_progress' ? (
                      <span className="pill pill-primary">{grp.pct}% done</span>
                    ) : (
                      <span className="pill">
                        {grp.playlistCount} {grp.playlistCount === 1 ? 'playlist' : 'playlists'}
                      </span>
                    )}
                    {leadPl?.language && <span className="pill">{leadPl.language}</span>}
                  </div>

                  {/* Merged Combined Subject Title (e.g., Cell Biology + Cell Communication and Signalling) */}
                  <h3 className="playlist-card-title">{grp.combinedTitle}</h3>

                  <div className="playlist-channel-row">
                    <Youtube size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    <span>
                      {grp.playlists.length === 1
                        ? leadPl.title
                        : grp.playlists.map((p) => p.title).join(', ')}
                    </span>
                    {grp.playlists.length === 1 && leadPl?.channelName && (
                      <span className="playlist-curator">· {leadPl.channelName}</span>
                    )}
                  </div>

                  {grp.playlists.length === 1 && leadPl?.description && (
                    <p className="playlist-card-desc">{leadPl.description}</p>
                  )}

                  <div style={{ marginTop: 6 }}>
                    <div
                      className="mono"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        marginBottom: 5,
                      }}
                    >
                      <span>
                        {grp.completedVideos} of {grp.totalVideos} videos completed
                      </span>
                      <span style={{ color: grp.pct === 100 ? 'var(--success)' : 'var(--secondary)' }}>
                        {grp.pct}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${grp.pct}%`,
                          background: grp.pct === 100 ? 'var(--success)' : 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="playlist-card-foot">
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {grp.subjectSlugs.length} {grp.subjectSlugs.length === 1 ? 'subject' : 'subjects'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => openGroup(grp)}
                    >
                      {ctaLabel}
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
