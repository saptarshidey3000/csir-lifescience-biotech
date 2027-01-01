import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ExternalLink,
  ListVideo,
  PlayCircle,
  Search,
  Settings2,
  Youtube,
} from 'lucide-react';
import { PlaylistManagerPanel } from '../components/PlaylistManagerPanel';
import { VideoPlaylistCard } from '../components/VideoPlaylistCard';
import type { Manifest, Route, VideoPlaylist, WatchStatus } from '../types';

interface SubjectVideoLibraryPageProps {
  manifest: Manifest;
  subjectSlug: string;
  selectedPlaylistId?: string;
  playlists: VideoPlaylist[];
  allPlaylists: VideoPlaylist[];
  playlistProgress: Record<string, WatchStatus>;
  onChangeWatchStatus: (playlistId: string, status: WatchStatus) => void;
  onAddPlaylist: (
    entry: Omit<VideoPlaylist, 'id' | 'youtubePlaylistId' | 'youtubeUrl' | 'isCustom'> & { url: string },
  ) => { ok: boolean; error?: string };
  onToggleActive: (playlistId: string, nextActive: boolean) => void;
  onRemoveCustom: (playlistId: string) => void;
  onExportJson: () => string;
  onNavigate: (route: Route) => void;
}

export function SubjectVideoLibraryPage({
  manifest,
  subjectSlug,
  selectedPlaylistId,
  playlists,
  allPlaylists,
  playlistProgress,
  onChangeWatchStatus,
  onAddPlaylist,
  onToggleActive,
  onRemoveCustom,
  onExportJson,
  onNavigate,
}: SubjectVideoLibraryPageProps) {
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [langFilter, setLangFilter] = useState('ALL');
  const [showManager, setShowManager] = useState(false);

  const subject = manifest.subjects.find((s) => s.slug === subjectSlug) || null;

  const activePlaylists = useMemo(() => playlists.filter((p) => p.active), [playlists]);

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    for (const pl of activePlaylists) {
      for (const t of pl.topics) set.add(t);
    }
    return Array.from(set).sort();
  }, [activePlaylists]);

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const pl of activePlaylists) set.add(pl.language);
    return Array.from(set).sort();
  }, [activePlaylists]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activePlaylists.filter((pl) => {
      if (topicFilter !== 'ALL' && !pl.topics.includes(topicFilter)) return false;
      if (langFilter !== 'ALL' && pl.language !== langFilter) return false;
      if (q) {
        const hay = `${pl.title} ${pl.channelName} ${pl.description} ${pl.topics.join(' ')} ${(pl.sampleVideos || []).map((v) => v.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activePlaylists, query, topicFilter, langFilter]);

  const activePlaylist = useMemo(() => {
    if (!selectedPlaylistId) return null;
    return activePlaylists.find((p) => p.id === selectedPlaylistId) || null;
  }, [activePlaylists, selectedPlaylistId]);

  const activeIdx = activePlaylist
    ? activePlaylists.findIndex((p) => p.id === activePlaylist.id)
    : -1;
  const prevPlaylist = activeIdx > 0 ? activePlaylists[activeIdx - 1] : null;
  const nextPlaylist =
    activeIdx >= 0 && activeIdx < activePlaylists.length - 1
      ? activePlaylists[activeIdx + 1]
      : null;

  useEffect(() => {
    setTopicFilter('ALL');
    setLangFilter('ALL');
    setQuery('');
  }, [subjectSlug]);

  if (!subject) {
    return (
      <div className="empty-state">
        <h3>Subject not found</h3>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate({ page: 'subjects' })}>
          <ArrowLeft size={14} />
          Back to Subjects
        </button>
      </div>
    );
  }

  const watchedCount = activePlaylists.filter((p) => playlistProgress[p.id] === 'completed').length;

  return (
    <div>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" onClick={() => onNavigate({ page: 'subjects' })}>
          Subjects
        </button>
        <ChevronRight size={13} />
        <button type="button" onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}>
          {subject.name}
        </button>
        <ChevronRight size={13} />
        <span className="crumb-current">Video Lectures</span>
      </nav>

      <div className="section-head">
        <div>
          <p className="section-eyebrow">{subject.name} · Independent Video Library</p>
          <h1 className="page-title">Video Lectures</h1>
          <p className="section-sub">
            Curated YouTube playlists for {subject.name}. Playlists are independent of individual PDF chapters
            unless explicitly mapped as chapter-specific.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm${showManager ? ' btn-primary' : ''}`}
            onClick={() => setShowManager((v) => !v)}
          >
            <Settings2 size={14} />
            {showManager ? 'Hide Manager' : 'Manage Playlists'}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}
          >
            <ArrowLeft size={13} />
            Back to Chapters
          </button>
        </div>
      </div>

      {showManager && (
        <div style={{ marginBottom: 22 }}>
          <PlaylistManagerPanel
            manifest={manifest}
            playlists={allPlaylists}
            defaultSubjectSlug={subject.slug}
            onAddPlaylist={onAddPlaylist}
            onToggleActive={onToggleActive}
            onRemoveCustom={onRemoveCustom}
            onExportJson={onExportJson}
          />
        </div>
      )}

      {/* Embedded Playlist Player */}
      {activePlaylist && (
        <section className="playlist-player-section">
          <div className="playlist-player-header">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span
                  className={`pill ${
                    activePlaylist.scope === 'chapter-specific' ? 'pill-info' : 'pill-primary'
                  }`}
                >
                  {activePlaylist.scope === 'chapter-specific' ? 'Chapter-Specific' : 'Subject-Wide'}
                </span>
                <span className="pill">{activePlaylist.language}</span>
                {typeof activePlaylist.videoCount === 'number' && (
                  <span className="pill">{activePlaylist.videoCount} videos</span>
                )}
              </div>
              <h2 className="section-title">{activePlaylist.title}</h2>
              <div className="playlist-channel-row" style={{ marginTop: 4 }}>
                <Youtube size={14} style={{ color: 'var(--accent)' }} />
                <span>{activePlaylist.channelName}</span>
                {activePlaylist.curatedBy && (
                  <span className="playlist-curator">· Curated by {activePlaylist.curatedBy}</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="select"
                style={{ height: 34, width: 'auto', minWidth: 138, fontSize: 12.5 }}
                value={playlistProgress[activePlaylist.id] || 'not_started'}
                aria-label="Playlist watching progress"
                onChange={(e) => onChangeWatchStatus(activePlaylist.id, e.target.value as WatchStatus)}
              >
                <option value="not_started">Not started</option>
                <option value="watching">Watching</option>
                <option value="completed">Completed</option>
              </select>

              <a
                href={activePlaylist.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-primary"
              >
                Open on YouTube
                <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div className="video-frame-wrap">
            <iframe
              src={`https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(activePlaylist.youtubePlaylistId)}`}
              title={activePlaylist.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          {activePlaylist.description && (
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '12px 0 0' }}>
              {activePlaylist.description}
            </p>
          )}

          {activePlaylist.sampleVideos && activePlaylist.sampleVideos.length > 0 && (
            <div className="playlist-videos-preview">
              <div className="card-kicker" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ListVideo size={14} />
                Included Videos (Preview · {activePlaylist.sampleVideos.length} listed
                {typeof activePlaylist.videoCount === 'number' &&
                activePlaylist.videoCount > activePlaylist.sampleVideos.length
                  ? ` of ${activePlaylist.videoCount}`
                  : ''}
                )
              </div>
              <ol className="playlist-videos-list">
                {activePlaylist.sampleVideos.map((vid, idx) => (
                  <li key={`${vid.title}-${idx}`}>
                    <span className="mono playlist-vid-num">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="playlist-vid-title">{vid.title}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="playlist-nav-row">
            {prevPlaylist ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  onNavigate({
                    page: 'subject-videos',
                    subjectSlug: subject.slug,
                    playlistId: prevPlaylist.id,
                  })
                }
              >
                <ArrowLeft size={13} />
                Prev: {prevPlaylist.title}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onNavigate({ page: 'subject-videos', subjectSlug: subject.slug })}
              >
                <ArrowLeft size={13} />
                All Playlists
              </button>
            )}

            {nextPlaylist ? (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() =>
                  onNavigate({
                    page: 'subject-videos',
                    subjectSlug: subject.slug,
                    playlistId: nextPlaylist.id,
                  })
                }
              >
                Next: {nextPlaylist.title}
                <ArrowRight size={13} />
              </button>
            ) : null}
          </div>
        </section>
      )}

      {/* Library Filters */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="search-field" style={{ flex: 1, minWidth: 220 }}>
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder={`Search playlists, channels, or video topics in ${subject.name}…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search video playlists"
            />
          </div>

          {allLanguages.length > 0 && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 140 }}
              value={langFilter}
              aria-label="Filter by language"
              onChange={(e) => setLangFilter(e.target.value)}
            >
              <option value="ALL">All languages</option>
              {allLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          )}

          <span className="pill mono">
            {watchedCount}/{activePlaylists.length} watched
          </span>
        </div>

        {allTopics.length > 0 && (
          <div className="toolbar-row" style={{ gap: 6 }}>
            <button
              type="button"
              className="chip"
              aria-pressed={topicFilter === 'ALL'}
              onClick={() => setTopicFilter('ALL')}
            >
              All Topics
            </button>
            {allTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                className="chip"
                aria-pressed={topicFilter === topic}
                onClick={() => setTopicFilter(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Playlists Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <PlayCircle size={34} style={{ color: 'var(--accent)' }} />
          <h3>
            {activePlaylists.length === 0
              ? `No YouTube playlists added for ${subject.name} yet`
              : 'No playlists match those filters'}
          </h3>
          <p>
            {activePlaylists.length === 0
              ? 'Use Manage Playlists above or run scripts/attach_playlist.py to attach a YouTube playlist.'
              : 'Try clearing your search query or topic/language filters.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            {activePlaylists.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={() => setShowManager(true)}>
                <Settings2 size={14} />
                Add Playlist
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setQuery('');
                  setTopicFilter('ALL');
                  setLangFilter('ALL');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="playlists-grid">
          {filtered.map((pl) => (
            <VideoPlaylistCard
              key={pl.id}
              playlist={pl}
              watchStatus={playlistProgress[pl.id] || 'not_started'}
              onChangeWatchStatus={onChangeWatchStatus}
              onWatch={(p) =>
                onNavigate({
                  page: 'subject-videos',
                  subjectSlug: subject.slug,
                  playlistId: p.id,
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
