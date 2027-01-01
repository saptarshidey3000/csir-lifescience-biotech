import { ExternalLink, Play, PlaySquare, Youtube } from 'lucide-react';
import type { VideoPlaylist, WatchStatus } from '../types';

interface VideoPlaylistCardProps {
  playlist: VideoPlaylist;
  watchStatus?: WatchStatus;
  onChangeWatchStatus?: (playlistId: string, status: WatchStatus) => void;
  onWatch: (playlist: VideoPlaylist) => void;
  compact?: boolean;
}

export function VideoPlaylistCard({
  playlist,
  watchStatus = 'not_started',
  onChangeWatchStatus,
  onWatch,
  compact = false,
}: VideoPlaylistCardProps) {
  const statusLabel =
    watchStatus === 'completed'
      ? 'Completed'
      : watchStatus === 'watching'
        ? 'Watching'
        : 'Not started';

  return (
    <article className={`playlist-card${compact ? ' is-compact' : ''}${!playlist.active ? ' is-inactive' : ''}`}>
      <button
        type="button"
        className="playlist-thumb-wrap"
        onClick={() => onWatch(playlist)}
        aria-label={`Watch playlist ${playlist.title}`}
      >
        {playlist.thumbnail ? (
          <img
            src={playlist.thumbnail}
            alt={playlist.title}
            className="playlist-thumb"
            loading="lazy"
          />
        ) : (
          <div className="playlist-thumb-fallback">
            <PlaySquare size={32} />
          </div>
        )}
        <div className="playlist-thumb-overlay">
          <span className="playlist-play-circle">
            <Play size={16} fill="currentColor" />
          </span>
        </div>
        {typeof playlist.videoCount === 'number' && playlist.videoCount > 0 && (
          <span className="playlist-count-badge">
            {playlist.videoCount} {playlist.videoCount === 1 ? 'video' : 'videos'}
          </span>
        )}
      </button>

      <div className="playlist-card-body">
        <div className="playlist-card-meta-row">
          <span
            className={`pill ${
              playlist.scope === 'chapter-specific' ? 'pill-info' : 'pill-primary'
            }`}
          >
            {playlist.scope === 'chapter-specific' ? 'Chapter-Specific' : 'Subject-Wide'}
          </span>
          <span className="pill">{playlist.language}</span>
          {!playlist.active && <span className="pill pill-warning">Inactive</span>}
          {watchStatus === 'completed' && <span className="pill pill-success">Watched</span>}
        </div>

        <h3 className="playlist-card-title">{playlist.title}</h3>

        <div className="playlist-channel-row">
          <Youtube size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>{playlist.channelName}</span>
          {playlist.curatedBy && (
            <span className="playlist-curator">· Curated by {playlist.curatedBy}</span>
          )}
        </div>

        {!compact && playlist.description && (
          <p className="playlist-card-desc">{playlist.description}</p>
        )}

        {playlist.topics.length > 0 && (
          <div className="playlist-topics">
            {playlist.topics.slice(0, compact ? 4 : 6).map((topic) => (
              <span key={topic} className="playlist-topic-chip">
                {topic}
              </span>
            ))}
            {playlist.topics.length > (compact ? 4 : 6) && (
              <span className="playlist-topic-chip">
                +{playlist.topics.length - (compact ? 4 : 6)} more
              </span>
            )}
          </div>
        )}

        <div className="playlist-card-foot">
          {onChangeWatchStatus ? (
            <select
              className="select playlist-status-select"
              value={watchStatus}
              aria-label={`Watching progress for ${playlist.title}`}
              onChange={(e) => onChangeWatchStatus(playlist.id, e.target.value as WatchStatus)}
            >
              <option value="not_started">Not started</option>
              <option value="watching">Watching</option>
              <option value="completed">Completed</option>
            </select>
          ) : (
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {statusLabel}
            </span>
          )}

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <a
              href={playlist.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-icon-sm"
              title="Open playlist on YouTube"
              aria-label={`Open ${playlist.title} on YouTube`}
            >
              <ExternalLink size={13} />
            </a>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onWatch(playlist)}
            >
              <Play size={12} fill="currentColor" />
              Watch Playlist
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
