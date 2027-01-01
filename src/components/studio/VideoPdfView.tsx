import { ArrowRight, CheckCircle2, ExternalLink, Library, PlayCircle, PlaySquare } from 'lucide-react';
import type { LectureRecord, VideoPlaylist, WatchStatus } from '../../types';
import { VideoPlaylistCard } from '../VideoPlaylistCard';

interface VideoPdfViewProps {
  lecture: LectureRecord;
  subjectName: string;
  subjectSlug?: string;
  chapterSpecificPlaylists?: VideoPlaylist[];
  subjectWidePlaylists?: VideoPlaylist[];
  playlistProgress?: Record<string, WatchStatus>;
  isVideoWatched: boolean;
  onMarkVideoWatched: () => void;
  onChangeWatchStatus?: (playlistId: string, status: WatchStatus) => void;
  onOpenVideoLibrary?: (playlistId?: string) => void;
}

function extractYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      const list = u.searchParams.get('list');
      if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function VideoPdfView({
  lecture,
  subjectName,
  chapterSpecificPlaylists = [],
  subjectWidePlaylists = [],
  playlistProgress = {},
  isVideoWatched,
  onMarkVideoWatched,
  onChangeWatchStatus,
  onOpenVideoLibrary = () => {},
}: VideoPdfViewProps) {
  const directVideoEmbed = extractYouTubeEmbedUrl(lecture.youtubeUrl);
  const hasChapterSpecific = chapterSpecificPlaylists.length > 0 || Boolean(directVideoEmbed);
  const hasSubjectWide = subjectWidePlaylists.length > 0;

  // Case 1: Explicit chapter-specific video/playlists exist
  if (hasChapterSpecific) {
    const primaryPl = chapterSpecificPlaylists[0] || null;
    const embedSrc =
      directVideoEmbed ||
      (primaryPl
        ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(primaryPl.youtubePlaylistId)}`
        : null);

    return (
      <div>
        <div
          className="surface-card"
          style={{
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
              <span className="pill pill-info">Chapter-Specific Lectures</span>
              <span className="card-kicker">
                {subjectName} · Lecture {lecture.code}
              </span>
            </div>
            <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              {lecture.youtubeTitle || primaryPl?.title || lecture.title}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(lecture.youtubeUrl || primaryPl?.youtubeUrl) && (
              <a
                href={lecture.youtubeUrl || primaryPl?.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
              >
                <PlaySquare size={13} />
                Open on YouTube
                <ExternalLink size={12} />
              </a>
            )}
            <button
              type="button"
              className={`btn btn-sm${isVideoWatched ? ' btn-success' : ' btn-primary'}`}
              onClick={onMarkVideoWatched}
            >
              <CheckCircle2 size={14} />
              {isVideoWatched ? 'Marked Watched' : 'Mark Watched'}
            </button>
          </div>
        </div>

        {embedSrc && (
          <div className="video-frame-wrap">
            <iframe
              src={embedSrc}
              title={lecture.youtubeTitle || primaryPl?.title || lecture.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {chapterSpecificPlaylists.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <div className="card-kicker" style={{ marginBottom: 10 }}>
              Mapped Chapter-Specific Playlists ({chapterSpecificPlaylists.length})
            </div>
            <div className="playlists-grid">
              {chapterSpecificPlaylists.map((pl) => (
                <VideoPlaylistCard
                  key={pl.id}
                  playlist={pl}
                  watchStatus={playlistProgress[pl.id] || 'not_started'}
                  onChangeWatchStatus={onChangeWatchStatus}
                  onWatch={(p) => onOpenVideoLibrary(p.id)}
                  compact
                />
              ))}
            </div>
          </div>
        )}

        {hasSubjectWide && (
          <div className="surface-card" style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                {subjectWidePlaylists.length} additional subject-wide {subjectWidePlaylists.length === 1 ? 'playlist is' : 'playlists are'} available
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                Browse the independent {subjectName} Video Library for general topic lectures and revisions.
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => onOpenVideoLibrary()}>
              Open Video Library
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Case 2: Only subject-wide playlists exist (NO chapter-specific mapping)
  if (hasSubjectWide) {
    return (
      <div className="surface-card" style={{ padding: '32px 26px', textAlign: 'center' }}>
        <div
          className="resource-icon-wrap"
          style={{ width: 52, height: 52, margin: '0 auto 14px', borderRadius: 14 }}
        >
          <Library size={24} />
        </div>
        <div style={{ marginBottom: 8 }}>
          <span className="pill pill-primary">Subject-Wide Playlists Available</span>
        </div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-primary)', margin: '0 0 8px' }}>
          No chapter-specific video is linked to Lecture {lecture.code}
        </h3>
        <p style={{ maxWidth: 560, margin: '0 auto 20px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          This chapter does not have an individually mapped video yet, but{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {subjectWidePlaylists.length} subject-wide YouTube{' '}
            {subjectWidePlaylists.length === 1 ? 'playlist is' : 'playlists are'}
          </strong>{' '}
          available in the independent <strong>{subjectName}</strong> Video Library. Those playlists cover
          broader subject topics and may not follow the exact order of this PDF chapter.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenVideoLibrary()}
          >
            <PlaySquare size={15} />
            Open {subjectName} Video Library
            <ArrowRight size={14} />
          </button>
          <button
            type="button"
            className={`btn${isVideoWatched ? ' btn-success' : ''}`}
            onClick={onMarkVideoWatched}
          >
            <CheckCircle2 size={14} />
            {isVideoWatched ? 'Marked Watched' : 'Mark Video Watched'}
          </button>
        </div>

        <div className="playlists-grid" style={{ marginTop: 26, textAlign: 'left' }}>
          {subjectWidePlaylists.map((pl) => (
            <VideoPlaylistCard
              key={pl.id}
              playlist={pl}
              watchStatus={playlistProgress[pl.id] || 'not_started'}
              onChangeWatchStatus={onChangeWatchStatus}
              onWatch={(p) => onOpenVideoLibrary(p.id)}
              compact
            />
          ))}
        </div>
      </div>
    );
  }

  // Case 3: No playlists exist at all for this chapter or subject
  return (
    <div className="empty-state">
      <PlayCircle size={40} style={{ color: 'var(--accent)' }} />
      <h3>No video lectures available yet</h3>
      <p>
        Neither chapter-specific videos nor subject-wide YouTube playlists have been added for{' '}
        <strong>{subjectName}</strong> yet.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={() => onOpenVideoLibrary()}>
          Open Video Library
          <ArrowRight size={13} />
        </button>
        <button
          type="button"
          className={`btn${isVideoWatched ? ' btn-success' : ''}`}
          onClick={onMarkVideoWatched}
        >
          <CheckCircle2 size={14} />
          {isVideoWatched ? 'Marked Watched' : 'Mark Watched'}
        </button>
      </div>
    </div>
  );
}
