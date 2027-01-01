import { CheckCircle2, ExternalLink, FileText, PlayCircle } from 'lucide-react';
import type { LectureRecord } from '../../types';

interface VideoPdfViewProps {
  lecture: LectureRecord;
  subjectName: string;
  scratchpad: string;
  onScratchpadChange: (text: string) => void;
  isVideoWatched: boolean;
  onMarkVideoWatched: () => void;
}

function extractYouTubeEmbedUrl(url: string): string | null {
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
  scratchpad,
  onScratchpadChange,
  isVideoWatched,
  onMarkVideoWatched,
}: VideoPdfViewProps) {
  const embedUrl = extractYouTubeEmbedUrl(lecture.youtubeUrl);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 12,
        }}
      >
        <p className="sec-label" style={{ margin: 0 }}>
          Video Lecture · {subjectName} {lecture.code}
        </p>
        <button
          type="button"
          className={`btn${isVideoWatched ? '' : ' btn-primary'}`}
          onClick={onMarkVideoWatched}
        >
          <CheckCircle2 size={14} />
          {isVideoWatched ? 'Video marked watched' : 'Mark video watched'}
        </button>
      </div>

      <div className="video-frame-wrap">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            title={lecture.youtubeTitle || lecture.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="video-placeholder">
            <PlayCircle size={34} />
            <strong style={{ color: 'var(--ink)' }}>YouTube playlist link not added yet</strong>
            <span style={{ maxWidth: 420, fontSize: 13 }}>
              Share the YouTube playlist for <strong>{subjectName}</strong> and this player will automatically
              embed the matching lecture here.
            </span>
          </div>
        )}
      </div>

      <div className="pdf-box">
        <div>
          <p className="sec-label" style={{ margin: '0 0 3px' }}>
            Original Class Notes PDF
          </p>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{lecture.originalFilename}</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--muted)' }}>
            {lecture.sizeMB.toFixed(1)} MB · Google Drive
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <a
            href={lecture.driveViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <FileText size={14} />
            Open on Drive
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      <div>
        <p className="sec-label">Personal Scratchpad (Auto-saved in this browser)</p>
        <textarea
          className="backup-box"
          style={{ minHeight: 150, fontFamily: 'var(--body)', fontSize: 13.5 }}
          value={scratchpad}
          onChange={(e) => onScratchpadChange(e.target.value)}
          placeholder="Jot down doubts, teacher mnemonics, or PYQ years for this lecture…"
        />
      </div>
    </div>
  );
}
