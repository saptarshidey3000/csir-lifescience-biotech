import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  HelpCircle,
  Lightbulb,
  ListVideo,
  Network,
  NotebookPen,
  Play,
  Youtube,
} from 'lucide-react';
import { TranscriptUnavailableCard } from '../components/video/TranscriptUnavailableCard';
import { VideoConceptsView } from '../components/video/VideoConceptsView';
import { VideoMindmapView } from '../components/video/VideoMindmapView';
import { VideoNotesView } from '../components/video/VideoNotesView';
import { VideoQuestionsView } from '../components/video/VideoQuestionsView';
import { VideoScratchpadView } from '../components/video/VideoScratchpadView';
import { VideoSummaryView } from '../components/video/VideoSummaryView';
import { getCombinedSubjectTitle, getPlaylistSubjectSlugs } from '../hooks/usePlaylists';
import type {
  Manifest,
  Route,
  UploadedTranscriptRecord,
  VideoLearningContent,
  VideoPlaylist,
  VideoStudioTab,
} from '../types';

interface VideoWatchPageProps {
  manifest: Manifest;
  subjectSlug: string;
  playlistId: string;
  selectedVideoId?: string;
  selectedTab?: VideoStudioTab;
  playlist: VideoPlaylist | null;
  videoScratchpads: Record<string, string>;
  videoQuestionBookmarks: Record<string, boolean>;
  uploadedTranscripts: Record<string, UploadedTranscriptRecord>;
  isVideoComplete: (playlistId: string, videoId: string) => boolean;
  onToggleVideoComplete: (playlistId: string, videoId: string) => void;
  onChangeVideoScratchpad: (videoId: string, text: string) => void;
  onToggleQuestionBookmark: (videoId: string, idx: number) => void;
  onSaveTranscript: (record: UploadedTranscriptRecord) => void;
  onRemoveTranscript: (videoId: string) => void;
  onNavigate: (route: Route, options?: { replace?: boolean; preserveScroll?: boolean }) => void;
}

const STUDIO_TABS: Array<{
  key: VideoStudioTab;
  label: string;
  icon: typeof FileText;
}> = [
  { key: 'summary', label: 'Summary', icon: FileText },
  { key: 'notes', label: 'Study Notes', icon: BookOpen },
  { key: 'concepts', label: 'Key Concepts', icon: Lightbulb },
  { key: 'mindmap', label: 'Mind Map', icon: Network },
  { key: 'questions', label: 'Questions', icon: HelpCircle },
  { key: 'scratchpad', label: 'Scratchpad', icon: NotebookPen },
];

export function VideoWatchPage({
  manifest,
  subjectSlug,
  playlistId,
  selectedVideoId,
  selectedTab,
  playlist,
  videoScratchpads,
  videoQuestionBookmarks,
  uploadedTranscripts,
  isVideoComplete,
  onToggleVideoComplete,
  onChangeVideoScratchpad,
  onToggleQuestionBookmark,
  onSaveTranscript,
  onRemoveTranscript,
  onNavigate,
}: VideoWatchPageProps) {
  const [content, setContent] = useState<VideoLearningContent | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);
  const [seekState, setSeekState] = useState<{ seconds: number; nonce: number } | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);

  const activeTab: VideoStudioTab = selectedTab || 'summary';

  const subject = manifest.subjects.find((s) => s.slug === subjectSlug) || null;
  const subjectNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of manifest.subjects) map.set(s.slug, s.name);
    return map;
  }, [manifest.subjects]);
  const combinedLabel = playlist
    ? getCombinedSubjectTitle(getPlaylistSubjectSlugs(playlist), subjectNameBySlug)
    : subject?.name || subjectSlug;

  const videos = useMemo(() => {
    if (!playlist?.videos) return [];
    return [...playlist.videos].sort((a, b) => a.position - b.position);
  }, [playlist]);

  const currentIdx = useMemo(() => {
    if (videos.length === 0) return -1;
    if (selectedVideoId) {
      const found = videos.findIndex((v) => v.id === selectedVideoId);
      if (found >= 0) return found;
    }
    return 0;
  }, [videos, selectedVideoId]);

  const currentVideo = currentIdx >= 0 ? videos[currentIdx] : null;
  const prevVideo = currentIdx > 0 ? videos[currentIdx - 1] : null;
  const nextVideo = currentIdx >= 0 && currentIdx < videos.length - 1 ? videos[currentIdx + 1] : null;

  // Reset seek offset when changing videos
  useEffect(() => {
    setSeekState(null);
  }, [currentVideo?.id]);

  // Canonicalize initial videoId in URL via replaceState so refreshes keep the exact video
  useEffect(() => {
    if (!playlist || !currentVideo) return;
    if (selectedVideoId !== currentVideo.id) {
      onNavigate(
        {
          page: 'video-watch',
          subjectSlug,
          playlistId: playlist.id,
          videoId: currentVideo.id,
          tab: activeTab,
        },
        { replace: true, preserveScroll: true },
      );
    }
  }, [playlist, currentVideo, selectedVideoId, subjectSlug, activeTab, onNavigate]);

  // Lazy-load per-video learning studio JSON if present (never mixes content across videos!)
  useEffect(() => {
    const vid = currentVideo?.id;
    if (!vid) {
      setContent(null);
      setLoadingContent(false);
      return;
    }

    let cancelled = false;
    setLoadingContent(true);
    setContent(null);

    fetch(`./data/video_content/${encodeURIComponent(vid)}.json`)
      .then((res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('json')) return null;
        return res.json() as Promise<VideoLearningContent>;
      })
      .then((data) => {
        if (!cancelled) {
          if (data && data.video_id === vid) {
            setContent(data);
          } else {
            setContent(null);
          }
          setLoadingContent(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setContent(null);
          setLoadingContent(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentVideo?.id]);

  if (!playlist) {
    return (
      <div className="empty-state">
        <h3>Playlist not found</h3>
        <p>Could not find playlist “{playlistId}” in the Video Library.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate({ page: 'videos' })}
        >
          <ArrowLeft size={14} />
          Back to Video Library
        </button>
      </div>
    );
  }

  const totalVideos = videos.length > 0 ? videos.length : playlist.videoCount || 0;
  const completedCount = videos.filter((v) => isVideoComplete(playlist.id, v.id)).length;
  const pct = totalVideos > 0 ? Math.round((completedCount / totalVideos) * 100) : 0;

  const isCurrentDone = currentVideo ? isVideoComplete(playlist.id, currentVideo.id) : false;

  const baseEmbedUrl = currentVideo
    ? `https://www.youtube.com/embed/${encodeURIComponent(currentVideo.id)}?rel=0`
    : `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlist.youtubePlaylistId)}`;

  const embedSrc =
    currentVideo && seekState
      ? `${baseEmbedUrl}&start=${Math.max(0, Math.floor(seekState.seconds))}&autoplay=1`
      : baseEmbedUrl;

  const watchExternalUrl = currentVideo
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(currentVideo.id)}&list=${encodeURIComponent(playlist.youtubePlaylistId)}`
    : playlist.youtubeUrl;

  const selectVideo = (videoId: string) => {
    onNavigate(
      {
        page: 'video-watch',
        subjectSlug,
        playlistId: playlist.id,
        videoId,
        tab: activeTab,
      },
      { preserveScroll: true },
    );
  };

  const selectTab = (nextTab: VideoStudioTab) => {
    onNavigate(
      {
        page: 'video-watch',
        subjectSlug,
        playlistId: playlist.id,
        videoId: currentVideo?.id,
        tab: nextTab,
      },
      { preserveScroll: true },
    );
  };

  const handleSeek = (seconds: number) => {
    setSeekState((prev) => ({ seconds, nonce: (prev?.nonce || 0) + 1 }));
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasReadyContent = Boolean(content && content.content_status === 'ready');
  const uploadedTx = currentVideo ? uploadedTranscripts[currentVideo.id] : undefined;

  const renderUnavailable = () => {
    if (loadingContent) {
      return (
        <div className="empty-state">
          <h3>Loading learning studio…</h3>
          <p>Checking for generated transcript-based study materials for this video.</p>
        </div>
      );
    }
    if (!currentVideo) return null;
    return (
      <TranscriptUnavailableCard
        videoId={currentVideo.id}
        playlistId={playlist.id}
        subjectSlug={subjectSlug}
        videoTitle={currentVideo.title}
        uploadedTranscript={uploadedTx}
        onSaveTranscript={onSaveTranscript}
        onRemoveTranscript={onRemoveTranscript}
      />
    );
  };

  return (
    <div>
      {/* TOP: Breadcrumb + Subject + Playlist + Video Title */}
      <nav className="breadcrumbs" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
        <button type="button" onClick={() => onNavigate({ page: 'videos' })}>
          Videos
        </button>
        <ChevronRight size={13} />
        <button
          type="button"
          onClick={() => onNavigate({ page: 'video-subject', subjectSlug })}
        >
          {combinedLabel}
        </button>
        <ChevronRight size={13} />
        <span className="crumb-current">{playlist.title}</span>
      </nav>

      {/* MAIN 2-COL LAYOUT: Left Player + Studio Tabs, Right Playlist Queue */}
      <div className="watch-layout">
        <section className="watch-main">
          {/* Embedded YouTube Player (stays mounted/accessible while switching tabs!) */}
          <div className="video-frame-wrap" ref={playerRef}>
            <iframe
              key={`${currentVideo?.id || playlist.youtubePlaylistId}-${seekState?.nonce || 0}`}
              src={embedSrc}
              title={currentVideo?.title || playlist.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>

          {/* Video Header Info + Controls */}
          <div className="surface-card watch-info-card">
            <div className="watch-info-top">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  {currentVideo && (
                    <span className="pill pill-primary mono">
                      Video {String(currentVideo.position).padStart(2, '0')} of {totalVideos}
                    </span>
                  )}
                  {isCurrentDone && (
                    <span className="pill pill-success">
                      <CheckCircle2 size={11} />
                      Completed
                    </span>
                  )}
                  <span className="pill">{playlist.language}</span>
                  {hasReadyContent ? (
                    <span className="pill pill-success">Studio Ready</span>
                  ) : uploadedTx ? (
                    <span className="pill pill-info">Transcript Uploaded</span>
                  ) : (
                    <span className="pill pill-warning">Transcript Pending</span>
                  )}
                </div>
                <h1 className="watch-video-title">
                  {currentVideo?.title || playlist.title}
                </h1>
                <div className="playlist-channel-row" style={{ marginTop: 6 }}>
                  <Youtube size={14} style={{ color: 'var(--accent)' }} />
                  <span>{playlist.channelName}</span>
                  {playlist.curatedBy && (
                    <span className="playlist-curator">· Curated by {playlist.curatedBy}</span>
                  )}
                  <span className="playlist-curator">· {playlist.title}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {currentVideo && (
                  <button
                    type="button"
                    className={`btn btn-sm${isCurrentDone ? ' btn-success' : ' btn-primary'}`}
                    onClick={() => onToggleVideoComplete(playlist.id, currentVideo.id)}
                  >
                    <CheckCircle2 size={14} />
                    {isCurrentDone ? 'Completed' : 'Mark Completed'}
                  </button>
                )}
                <a
                  href={watchExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                >
                  Open on YouTube
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {videos.length > 1 && (
              <div className="watch-nav-row">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!prevVideo}
                  onClick={() => prevVideo && selectVideo(prevVideo.id)}
                >
                  <ArrowLeft size={13} />
                  {prevVideo
                    ? `Prev · Video ${String(prevVideo.position).padStart(2, '0')}`
                    : 'Previous video'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!nextVideo}
                  onClick={() => nextVideo && selectVideo(nextVideo.id)}
                >
                  {nextVideo
                    ? `Next · Video ${String(nextVideo.position).padStart(2, '0')}`
                    : 'Next video'}
                  <ArrowRight size={13} />
                </button>
              </div>
            )}
          </div>

          {/* 6-Tab Video Learning Studio Navigation */}
          <div className="vstudio-tabs-shell">
            <div className="workspace-tabs-bar vstudio-tabs-bar" role="tablist" aria-label="Video learning resources">
              {STUDIO_TABS.map((item) => {
                const TabIcon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`workspace-tab${isActive ? ' active' : ''}`}
                    onClick={() => selectTab(item.key)}
                  >
                    <TabIcon size={14} strokeWidth={1.85} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Learning Resource Panel */}
          <div className="vstudio-panel" role="tabpanel">
            {activeTab === 'summary' &&
              (hasReadyContent && content?.summary ? (
                <VideoSummaryView
                  summary={content.summary}
                  timestamps={content.timestamps}
                  verificationNotes={content.verification_notes}
                  transcriptLanguage={content.transcript_language}
                  generatedAt={content.generated_at}
                  onSeekTimestamp={handleSeek}
                />
              ) : (
                renderUnavailable()
              ))}

            {activeTab === 'notes' &&
              (hasReadyContent && content?.study_notes ? (
                <VideoNotesView
                  title={currentVideo?.title || playlist.title}
                  markdown={content.study_notes}
                  transcriptLanguage={content.transcript_language}
                />
              ) : (
                renderUnavailable()
              ))}

            {activeTab === 'concepts' &&
              (hasReadyContent && content?.key_concepts && content.key_concepts.length > 0 ? (
                <VideoConceptsView concepts={content.key_concepts} />
              ) : (
                renderUnavailable()
              ))}

            {activeTab === 'mindmap' &&
              (hasReadyContent && content?.mindmap_data && currentVideo ? (
                <VideoMindmapView
                  videoId={currentVideo.id}
                  title={currentVideo.title}
                  mindmapMarkdown={content.mindmap_data}
                  isReviewed={isCurrentDone}
                  onMarkReviewed={() => onToggleVideoComplete(playlist.id, currentVideo.id)}
                />
              ) : (
                renderUnavailable()
              ))}

            {activeTab === 'questions' &&
              (hasReadyContent &&
              content?.revision_questions &&
              content.revision_questions.length > 0 &&
              currentVideo ? (
                <VideoQuestionsView
                  videoId={currentVideo.id}
                  questions={content.revision_questions}
                  bookmarks={videoQuestionBookmarks}
                  onToggleBookmark={onToggleQuestionBookmark}
                />
              ) : (
                renderUnavailable()
              ))}

            {activeTab === 'scratchpad' && currentVideo && (
              <VideoScratchpadView
                videoId={currentVideo.id}
                videoTitle={currentVideo.title}
                playlistTitle={playlist.title}
                value={videoScratchpads[currentVideo.id] || ''}
                onChange={(txt) => onChangeVideoScratchpad(currentVideo.id, txt)}
              />
            )}
          </div>
        </section>

        {/* RIGHT: Complete Playlist Video List (Free Selection + Independent Checkboxes) */}
        <aside className="watch-sidebar" aria-label="Playlist videos">
          <div className="watch-sidebar-head">
            <div>
              <div className="card-kicker" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ListVideo size={14} />
                Playlist Queue
              </div>
              <div className="watch-sidebar-title">{playlist.title}</div>
            </div>
            <div className="watch-progress-summary">
              <div
                className="mono"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                <span>
                  {completedCount} of {totalVideos} videos completed
                </span>
                <span style={{ color: pct === 100 ? 'var(--success)' : 'var(--secondary)', fontWeight: 600 }}>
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
          </div>

          {videos.length === 0 ? (
            <div style={{ padding: 18, fontSize: 13, color: 'var(--text-muted)' }}>
              Individual video IDs have not been imported for this playlist yet. Use{' '}
              <span className="mono">scripts/attach_playlist.py</span> to import individual videos.
            </div>
          ) : (
            <ul className="watch-queue-list">
              {videos.map((vid) => {
                const isSelected = currentVideo?.id === vid.id;
                const isDone = isVideoComplete(playlist.id, vid.id);

                return (
                  <li
                    key={`${playlist.id}:${vid.id}:${vid.position}`}
                    className={`watch-queue-item${isSelected ? ' is-selected' : ''}${isDone ? ' is-done' : ''}`}
                  >
                    <button
                      type="button"
                      className={`watch-check-btn${isDone ? ' checked' : ''}`}
                      role="checkbox"
                      aria-checked={isDone}
                      aria-label={`Mark Video ${String(vid.position).padStart(2, '0')} ${isDone ? 'incomplete' : 'completed'}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleVideoComplete(playlist.id, vid.id);
                      }}
                    >
                      {isDone && <Check size={12} strokeWidth={3} />}
                    </button>

                    <button
                      type="button"
                      className="watch-item-btn"
                      onClick={() => selectVideo(vid.id)}
                    >
                      <span className="watch-item-meta">
                        <span className="mono watch-item-num">
                          Video {String(vid.position).padStart(2, '0')}
                        </span>
                        {isSelected && (
                          <span className="watch-playing-tag">
                            <Play size={9} fill="currentColor" />
                            Selected
                          </span>
                        )}
                      </span>
                      <span className="watch-item-title">{vid.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
