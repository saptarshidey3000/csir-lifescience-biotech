import { CheckCircle2, ExternalLink, PlayCircle, PlaySquare } from 'lucide-react';
import type { LectureRecord } from '../../types';

interface VideoPdfViewProps {
  lecture: LectureRecord;
  subjectName: string;
  subjectPlaylistUrl?: string;
  isVideoWatched: boolean;
  onMarkVideoWatched: () => void;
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
  subjectPlaylistUrl,
  isVideoWatched,
  onMarkVideoWatched,
}: VideoPdfViewProps) {
  const videoEmbed = extractYouTubeEmbedUrl(lecture.youtubeUrl);
  const playlistEmbed = !videoEmbed ? extractYouTubeEmbedUrl(subjectPlaylistUrl) : null;
  const activeEmbed = videoEmbed || playlistEmbed;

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
          <div className="card-kicker">
            Video Lectures · {subjectName} · Lecture {lecture.code}
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
            {lecture.youtubeTitle || lecture.title}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(lecture.youtubeUrl || subjectPlaylistUrl) && (
            <a
              href={lecture.youtubeUrl || subjectPlaylistUrl}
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

      <div className="video-frame-wrap">
        {activeEmbed ? (
          <iframe
            src={activeEmbed}
            title={lecture.youtubeTitle || lecture.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="video-placeholder">
            <PlayCircle size={40} style={{ color: 'var(--accent)' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-primary)', margin: 0 }}>
              No YouTube playlist attached yet
            </h3>
            <p style={{ maxWidth: 480, fontSize: 13.5, margin: 0 }}>
              This platform is ready for YouTube playlists and individual lecture embeds. Run{' '}
              <span className="mono" style={{ color: 'var(--secondary)' }}>
                python scripts/attach_playlist.py {lecture.id.replace(/-\d+$/, '')} "&lt;playlist-url&gt;"
              </span>{' '}
              to link videos for <strong>{subjectName}</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
