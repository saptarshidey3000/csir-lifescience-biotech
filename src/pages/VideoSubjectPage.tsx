import { ArrowLeft, ArrowRight, ChevronRight, ExternalLink, Play, PlaySquare, Youtube } from 'lucide-react';
import type { Manifest, Route, VideoPlaylist } from '../types';

interface VideoSubjectPageProps {
  manifest: Manifest;
  subjectSlug: string;
  playlists: VideoPlaylist[];
  isVideoComplete: (playlistId: string, videoId: string) => boolean;
  onNavigate: (route: Route) => void;
}

export function VideoSubjectPage({
  manifest,
  subjectSlug,
  playlists,
  isVideoComplete,
  onNavigate,
}: VideoSubjectPageProps) {
  const subject = manifest.subjects.find((s) => s.slug === subjectSlug) || null;
  const activePlaylists = playlists.filter((p) => p.active);

  if (!subject) {
    return (
      <div className="empty-state">
        <h3>Subject not found</h3>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate({ page: 'videos' })}>
          <ArrowLeft size={14} />
          Back to Video Library
        </button>
      </div>
    );
  }

  let totalVideos = 0;
  let watchedVideos = 0;
  for (const pl of activePlaylists) {
    const vids = pl.videos || [];
    totalVideos += vids.length > 0 ? vids.length : pl.videoCount || 0;
    for (const v of vids) {
      if (isVideoComplete(pl.id, v.id)) watchedVideos += 1;
    }
  }
  const overallPct = totalVideos > 0 ? Math.round((watchedVideos / totalVideos) * 100) : 0;

  return (
    <div>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" onClick={() => onNavigate({ page: 'videos' })}>
          Videos
        </button>
        <ChevronRight size={13} />
        <span className="crumb-current">{subject.name}</span>
      </nav>

      {/* Subject Video Summary Header */}
      <section className="subject-hero-card">
        <div className="subject-hero-top">
          <div>
            <p className="section-eyebrow">Video Library · Subject Collection</p>
            <h1 className="page-title" style={{ fontSize: 'clamp(26px, 3vw, 34px)' }}>
              {subject.name}
            </h1>
            <p className="section-sub">
              Independent YouTube lecture playlists covering {subject.name}. Click any playlist to pick any video
              in any order.
            </p>
          </div>
          <button type="button" className="btn" onClick={() => onNavigate({ page: 'videos' })}>
            <ArrowLeft size={14} />
            All Video Subjects
          </button>
        </div>

        <div className="subject-hero-stats">
          <div>
            <div className="metric-value">{activePlaylists.length}</div>
            <div className="metric-label">Total Playlists</div>
          </div>
          <div>
            <div className="metric-value">{totalVideos}</div>
            <div className="metric-label">Total Videos</div>
          </div>
          <div>
            <div className="metric-value" style={{ color: 'var(--success)' }}>
              {watchedVideos}
            </div>
            <div className="metric-label">Watched Videos</div>
          </div>
          <div>
            <div
              className="metric-value"
              style={{ color: overallPct === 100 ? 'var(--success)' : 'var(--secondary)' }}
            >
              {overallPct}%
            </div>
            <div className="metric-label">Overall Progress</div>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${overallPct}%`,
                background: overallPct === 100 ? 'var(--success)' : 'var(--primary)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Playlists Collection */}
      {activePlaylists.length === 0 ? (
        <div className="empty-state">
          <PlaySquare size={32} style={{ color: 'var(--accent)' }} />
          <h3>No playlists added for {subject.name} yet</h3>
          <p>Head back to the Video Library and open Manage Playlists to add one.</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate({ page: 'videos' })}>
            Back to Video Library
          </button>
        </div>
      ) : (
        <div className="playlists-grid">
          {activePlaylists.map((pl) => {
            const vids = pl.videos || [];
            const total = vids.length > 0 ? vids.length : pl.videoCount || 0;
            const completed = vids.filter((v) => isVideoComplete(pl.id, v.id)).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const ctaLabel =
              completed === 0
                ? 'Start watching'
                : completed === total
                  ? 'Watch again'
                  : 'Continue watching';

            return (
              <article key={pl.id} className="playlist-card">
                <button
                  type="button"
                  className="playlist-thumb-wrap"
                  onClick={() =>
                    onNavigate({
                      page: 'video-watch',
                      subjectSlug: subject.slug,
                      playlistId: pl.id,
                    })
                  }
                  aria-label={`Open playlist ${pl.title}`}
                >
                  {pl.thumbnail ? (
                    <img src={pl.thumbnail} alt={pl.title} className="playlist-thumb" loading="lazy" />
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
                  <span className="playlist-count-badge">
                    {total} {total === 1 ? 'video' : 'videos'}
                  </span>
                </button>

                <div className="playlist-card-body">
                  <div className="playlist-card-meta-row">
                    {pl.language && <span className="pill">{pl.language}</span>}
                    {pct === 100 ? (
                      <span className="pill pill-success">Completed</span>
                    ) : completed > 0 ? (
                      <span className="pill pill-primary">{pct}% done</span>
                    ) : null}
                  </div>

                  <h2 className="playlist-card-title">{pl.title}</h2>

                  <div className="playlist-channel-row">
                    <Youtube size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    <span>{pl.channelName}</span>
                    {pl.curatedBy && (
                      <span className="playlist-curator">· Curated by {pl.curatedBy}</span>
                    )}
                  </div>

                  {pl.description && <p className="playlist-card-desc">{pl.description}</p>}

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
                        {completed} of {total} videos completed
                      </span>
                      <span style={{ color: pct === 100 ? 'var(--success)' : 'var(--secondary)' }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: pct === 100 ? 'var(--success)' : 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="playlist-card-foot">
                    <a
                      href={pl.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-icon-sm"
                      title="Open playlist on YouTube"
                      aria-label={`Open ${pl.title} on YouTube`}
                    >
                      <ExternalLink size={13} />
                    </a>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() =>
                        onNavigate({
                          page: 'video-watch',
                          subjectSlug: subject.slug,
                          playlistId: pl.id,
                        })
                      }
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
