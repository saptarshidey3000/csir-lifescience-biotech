import { useEffect, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  HelpCircle,
  Network,
  NotebookPen,
  PlayCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { InfographicView } from '../components/studio/InfographicView';
import { MindmapView } from '../components/studio/MindmapView';
import { NotesView } from '../components/studio/NotesView';
import { PdfViewerView } from '../components/studio/PdfViewerView';
import { QuizView } from '../components/studio/QuizView';
import { QuickRevisionView } from '../components/studio/QuickRevisionView';
import { ScratchpadView } from '../components/studio/ScratchpadView';
import { VideoPdfView } from '../components/studio/VideoPdfView';
import { taskKey } from '../hooks/useProgress';
import type {
  ChapterContent,
  LectureRecord,
  Manifest,
  ProgressState,
  ProgressTaskKey,
  RevisionStatus,
  Route,
  SavedQuestion,
  WorkspaceResourceTab,
} from '../types';

interface ChapterWorkspacePageProps {
  manifest: Manifest;
  subjectSlug: string;
  chapterId: string;
  tab: WorkspaceResourceTab | null;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onSetCheck: (lectureId: string, task: ProgressTaskKey, value: boolean) => void;
  onSetLectureDone: (lec: LectureRecord, done: boolean) => void;
  onToggleSavedChapter: (lectureId: string) => void;
  onToggleDifficultChapter: (lectureId: string) => void;
  onSetRevisionStatus: (lectureId: string, status: RevisionStatus) => void;
  onToggleSaveQuestion: (entry: Omit<SavedQuestion, 'id' | 'addedAt'>) => void;
  onScratchpadChange: (lectureId: string, text: string) => void;
  onRecordAccess: (subjectSlug: string, chapterId: string, tab?: WorkspaceResourceTab) => void;
  onNavigate: (route: Route) => void;
}

export function ChapterWorkspacePage({
  manifest,
  subjectSlug,
  chapterId,
  tab,
  progress,
  isLectureDone,
  onSetCheck,
  onSetLectureDone,
  onToggleSavedChapter,
  onToggleDifficultChapter,
  onSetRevisionStatus,
  onToggleSaveQuestion,
  onScratchpadChange,
  onRecordAccess,
  onNavigate,
}: ChapterWorkspacePageProps) {
  const [chapter, setChapter] = useState<ChapterContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const subject = manifest.subjects.find((s) => s.slug === subjectSlug) || null;
  const lecIndex = subject ? subject.lectures.findIndex((l) => l.id === chapterId) : -1;
  const lecture = subject && lecIndex >= 0 ? subject.lectures[lecIndex] : null;
  const prevLecture = subject && lecIndex > 0 ? subject.lectures[lecIndex - 1] : null;
  const nextLecture =
    subject && lecIndex >= 0 && lecIndex < subject.lectures.length - 1
      ? subject.lectures[lecIndex + 1]
      : null;

  useEffect(() => {
    if (subject && lecture) {
      onRecordAccess(subject.slug, lecture.id, tab || undefined);
    }
  }, [subject?.slug, lecture?.id, tab, onRecordAccess]);

  useEffect(() => {
    if (!lecture?.chapterPath) {
      setChapter(null);
      setLoading(false);
      setLoadError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetch(lecture.chapterPath)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ChapterContent>;
      })
      .then((data) => {
        if (!cancelled) {
          setChapter(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChapter(null);
          setLoadError(err instanceof Error ? err.message : 'Failed to load chapter content');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [lecture?.chapterPath]);

  if (!subject || !lecture) {
    return (
      <div className="empty-state">
        <h3>Chapter not found</h3>
        <p>The requested chapter could not be located in the curriculum manifest.</p>
        <button type="button" className="btn btn-gold" onClick={() => onNavigate({ page: 'subjects' })}>
          <ArrowLeft size={15} />
          Back to Subjects
        </button>
      </div>
    );
  }

  const isDone = isLectureDone(lecture);
  const isSaved = Boolean(progress.bookmarks[lecture.id]);
  const isDifficult = Boolean(progress.difficultChapters?.[lecture.id]);
  const revStatus: RevisionStatus = progress.revisionStatus?.[lecture.id] || 'not_revised';
  const hasStudio = Boolean(lecture.hasStudioContent && lecture.chapterPath && chapter && !loadError);
  const hasQuiz = Boolean(hasStudio && chapter?.recallQuiz && chapter.recallQuiz.length > 0);
  const scratchpadText = progress.scratchpads[lecture.id] || '';
  const scratchpadWords = scratchpadText.trim() ? scratchpadText.trim().split(/\s+/).length : 0;

  const openResource = (nextTab: WorkspaceResourceTab | null) => {
    onNavigate({
      page: 'chapter',
      subjectSlug: subject.slug,
      chapterId: lecture.id,
      tab: nextTab,
    });
  };

  const renderStudioUnavailable = (resourceLabel: string) => (
    <div className="empty-state">
      <Sparkles size={26} style={{ color: 'var(--gold)' }} />
      <h3>{resourceLabel} not generated yet</h3>
      <p>
        {loading
          ? 'Loading chapter studio data…'
          : loadError
            ? `Could not load chapter JSON (${loadError}).`
            : `This chapter currently has its original PDF mapped from Google Drive. Its interactive ${resourceLabel.toLowerCase()} has not been generated yet.`}
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-gold" onClick={() => openResource('pdf')}>
          <FileText size={15} />
          Open Original PDF
        </button>
        <a
          href={lecture.driveViewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn"
        >
          Open on Drive
          <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );

  return (
    <div>
      {/* A. COMPACT CHAPTER HEADER */}
      <nav className="breadcrumbs" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
        <button type="button" onClick={() => onNavigate({ page: 'subjects' })}>
          Subjects
        </button>
        <ChevronRight size={13} />
        <button type="button" onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}>
          {subject.name}
        </button>
        <ChevronRight size={13} />
        <span className="crumb-current">Lec {lecture.code}</span>
      </nav>

      <header
        className="workspace-header-card"
        style={{
          padding: tab ? '18px 22px 0' : '18px 22px',
          marginBottom: 20,
        }}
      >
        <div className="workspace-header-top" style={{ alignItems: 'center', gap: 14 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {subject.name} · Lecture {lecture.code}
              </span>
              {isDone && (
                <span className="pill pill-sage">
                  <CheckCircle2 size={10} />
                  Completed
                </span>
              )}
              {isDifficult && (
                <span className="pill pill-terracotta">
                  <AlertTriangle size={10} />
                  Difficult
                </span>
              )}
            </div>
            <h1
              className="workspace-title"
              style={{
                fontSize: 'clamp(21px, 2.5vw, 27px)',
                margin: 0,
              }}
            >
              {chapter?.title || lecture.title}
            </h1>
          </div>

          <div className="workspace-actions" style={{ gap: 7 }}>
            <select
              className="select"
              style={{ height: 34, width: 'auto', minWidth: 140, fontSize: 12 }}
              value={revStatus}
              aria-label="Chapter revision status"
              onChange={(e) => onSetRevisionStatus(lecture.id, e.target.value as RevisionStatus)}
            >
              <option value="not_revised">Not revised</option>
              <option value="pending">Revision pending</option>
              <option value="revised">Revised</option>
            </select>

            <button
              type="button"
              className={`btn btn-sm${isDifficult ? ' btn-danger' : ''}`}
              onClick={() => onToggleDifficultChapter(lecture.id)}
              title="Mark chapter as difficult for extra revision"
            >
              <AlertTriangle size={13} />
              {isDifficult ? 'Difficult' : 'Mark Difficult'}
            </button>

            <button
              type="button"
              className={`btn btn-sm${isSaved ? ' btn-gold' : ''}`}
              onClick={() => onToggleSavedChapter(lecture.id)}
            >
              <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save for Revision'}
            </button>

            <button
              type="button"
              className={`btn btn-sm${isDone ? ' btn-sage' : ' btn-gold'}`}
              onClick={() => onSetLectureDone(lecture, !isDone)}
            >
              <CheckCircle2 size={14} />
              {isDone ? 'Completed' : 'Mark Completed'}
            </button>
          </div>
        </div>

        {/* Resource switcher strip shown ONLY when viewing a specific resource (no Overview tab) */}
        {tab && (
          <div className="workspace-tabs-bar" role="tablist" aria-label="Chapter resources" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="workspace-tab"
              onClick={() => openResource(null)}
              style={{ color: 'var(--gold)' }}
            >
              <ArrowLeft size={13} />
              All Resources
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'pdf'}
              className={`workspace-tab${tab === 'pdf' ? ' active' : ''}`}
              onClick={() => openResource('pdf')}
            >
              <FileText size={14} />
              Original PDF
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'notes'}
              className={`workspace-tab${tab === 'notes' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
              onClick={() => openResource('notes')}
            >
              <BookOpen size={14} />
              Study Notes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mindmap'}
              className={`workspace-tab${tab === 'mindmap' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
              onClick={() => openResource('mindmap')}
            >
              <Network size={14} />
              Mind Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'infographic'}
              className={`workspace-tab${tab === 'infographic' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
              onClick={() => openResource('infographic')}
            >
              <Sparkles size={14} />
              Infographic
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'video'}
              className={`workspace-tab${tab === 'video' ? ' active' : ''}`}
              onClick={() => openResource('video')}
            >
              <PlayCircle size={14} />
              Video
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'quiz'}
              className={`workspace-tab${tab === 'quiz' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
              onClick={() => openResource('quiz')}
            >
              <HelpCircle size={14} />
              Practice Questions
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'revision'}
              className={`workspace-tab${tab === 'revision' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
              onClick={() => openResource('revision')}
            >
              <Zap size={14} />
              Quick Revision
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'scratchpad'}
              className={`workspace-tab${tab === 'scratchpad' ? ' active' : ''}`}
              onClick={() => openResource('scratchpad')}
            >
              <NotebookPen size={14} />
              Scratchpad
            </button>
          </div>
        )}
      </header>

      {/* B. LEARNING RESOURCES (Immediately after compact header — NO Overview section) */}
      {tab === null && (
        <div>
          <div className="resource-section-label" style={{ marginTop: 0 }}>
            Primary Resources
          </div>
          <div className="resource-primary-grid">
            {/* 1. Original PDF */}
            <article
              className="resource-card featured"
              style={
                {
                  '--res-accent': 'var(--gold)',
                  '--res-soft': 'var(--gold-soft)',
                  '--res-border': 'var(--gold-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <FileText size={20} />
                </div>
                <span className="pill pill-gold">Available · {lecture.sizeMB.toFixed(1)} MB</span>
              </div>
              <h2 className="resource-card-title">Original PDF</h2>
              <p className="resource-card-desc">
                Read the original mapped class notes PDF inline or open it directly on Google Drive.
              </p>
              <div className="resource-card-foot">
                <a
                  href={lecture.driveViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-ghost"
                >
                  Open Drive <ExternalLink size={12} />
                </a>
                <button type="button" className="btn btn-gold btn-sm" onClick={() => openResource('pdf')}>
                  Open PDF <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 2. Study Notes */}
            <article
              className={`resource-card featured${!lecture.hasStudioContent ? ' is-pending' : ''}`}
              style={
                {
                  '--res-accent': 'var(--sage)',
                  '--res-soft': 'var(--sage-soft)',
                  '--res-border': 'var(--sage-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <BookOpen size={20} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-sage">
                    Available{chapter?.readTimeMin ? ` · ${chapter.readTimeMin} min` : ''}
                  </span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Study Notes</h2>
              <p className="resource-card-desc">
                Structured digital notes with TL;DR, Part B vs Part C focus, tables, and table of contents.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'notes')] ? 'Marked read' : 'Unread'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => openResource('notes')}
                >
                  {lecture.hasStudioContent ? 'Open Notes' : 'Unavailable'} <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 3. Mind Map */}
            <article
              className={`resource-card featured${!lecture.hasStudioContent ? ' is-pending' : ''}`}
              style={
                {
                  '--res-accent': 'var(--teal)',
                  '--res-soft': 'var(--teal-soft)',
                  '--res-border': 'var(--teal-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <Network size={20} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-teal">Available</span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Mind Map</h2>
              <p className="resource-card-desc">
                Interactive dark-mode hierarchy with zoom, pan, expand/collapse, and SVG export.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'mindmap')] ? 'Reviewed' : 'Not reviewed'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => openResource('mindmap')}
                >
                  {lecture.hasStudioContent ? 'Open Mind Map' : 'Unavailable'} <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 4. Infographic */}
            <article
              className={`resource-card featured${!lecture.hasStudioContent ? ' is-pending' : ''}`}
              style={
                {
                  '--res-accent': 'var(--lavender)',
                  '--res-soft': 'var(--lavender-soft)',
                  '--res-border': 'var(--lavender-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <Sparkles size={20} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-lavender">Available</span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Infographic</h2>
              <p className="resource-card-desc">
                Visual summary poster with pathways, key stats, comparison matrices, mnemonics, and exam traps.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'infographic')] ? 'Reviewed' : 'Not reviewed'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => openResource('infographic')}
                >
                  {lecture.hasStudioContent ? 'Open Infographic' : 'Unavailable'} <ArrowRight size={13} />
                </button>
              </div>
            </article>
          </div>

          <div className="resource-section-label">Additional Resources</div>
          <div className="resource-secondary-grid">
            {/* 5. Video Lectures */}
            <article
              className="resource-card"
              style={
                {
                  '--res-accent': 'var(--terracotta)',
                  '--res-soft': 'var(--terracotta-soft)',
                  '--res-border': 'var(--terracotta-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <PlayCircle size={19} />
                </div>
                <span className={`pill${lecture.youtubeUrl || subject.playlistUrl ? ' pill-sage' : ''}`}>
                  {lecture.youtubeUrl || subject.playlistUrl ? 'Available' : 'Not Linked'}
                </span>
              </div>
              <h3 className="resource-card-title">Video Lectures</h3>
              <p className="resource-card-desc">
                {lecture.youtubeUrl
                  ? lecture.youtubeTitle || 'Embedded YouTube lecture ready to watch.'
                  : 'YouTube lecture playlist attachment ready via script.'}
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => openResource('video')}>
                  Open <ArrowRight size={12} />
                </button>
              </div>
            </article>

            {/* 6. Practice Questions */}
            <article
              className={`resource-card${!hasQuiz ? ' is-pending' : ''}`}
              style={
                {
                  '--res-accent': 'var(--gold)',
                  '--res-soft': 'var(--gold-soft)',
                  '--res-border': 'var(--gold-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <HelpCircle size={19} />
                </div>
                <span className={`pill${hasQuiz ? ' pill-gold' : ''}`}>
                  {hasQuiz ? `${chapter?.recallQuiz?.length} Qs` : 'Not Available'}
                </span>
              </div>
              <h3 className="resource-card-title">Practice Questions</h3>
              <p className="resource-card-desc">
                Part B and Part C active recall quiz with explanations and save-to-Revision.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => openResource('quiz')}>
                  {hasQuiz ? 'Practice' : 'Unavailable'} <ArrowRight size={12} />
                </button>
              </div>
            </article>

            {/* 7. Quick Revision */}
            <article
              className={`resource-card${!lecture.hasStudioContent ? ' is-pending' : ''}`}
              style={
                {
                  '--res-accent': 'var(--lavender)',
                  '--res-soft': 'var(--lavender-soft)',
                  '--res-border': 'var(--lavender-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <Zap size={19} />
                </div>
                <span className={`pill${lecture.hasStudioContent ? ' pill-lavender' : ''}`}>
                  {lecture.hasStudioContent ? 'Available' : 'Not Available'}
                </span>
              </div>
              <h3 className="resource-card-title">Quick Revision</h3>
              <p className="resource-card-desc">
                Condensed TL;DR, Part B/C checklist, mnemonic, and CSIR exam traps.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => openResource('revision')}>
                  {lecture.hasStudioContent ? 'Revise' : 'Unavailable'} <ArrowRight size={12} />
                </button>
              </div>
            </article>

            {/* 8. Personal Scratchpad */}
            <article
              className="resource-card"
              style={
                {
                  '--res-accent': 'var(--teal)',
                  '--res-soft': 'var(--teal-soft)',
                  '--res-border': 'var(--teal-border)',
                } as CSSProperties
              }
            >
              <div className="resource-card-top">
                <div className="resource-icon-wrap">
                  <NotebookPen size={19} />
                </div>
                <span className={`pill${scratchpadWords > 0 ? ' pill-teal' : ''}`}>
                  {scratchpadWords > 0 ? `${scratchpadWords} words` : 'Available'}
                </span>
              </div>
              <h3 className="resource-card-title">Personal Scratchpad</h3>
              <p className="resource-card-desc">
                Auto-saved private chapter notes, doubts, mnemonics, and PYQ references.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => openResource('scratchpad')}>
                  Open <ArrowRight size={12} />
                </button>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* INDIVIDUAL RESOURCE VIEWS */}
      {tab === 'pdf' && <PdfViewerView lecture={lecture} subjectName={subject.name} />}

      {tab === 'notes' &&
        (hasStudio && chapter ? (
          <NotesView
            chapter={chapter}
            isRead={Boolean(progress.checks[taskKey(lecture.id, 'notes')])}
            onMarkRead={() =>
              onSetCheck(lecture.id, 'notes', !progress.checks[taskKey(lecture.id, 'notes')])
            }
          />
        ) : (
          renderStudioUnavailable('Study Notes')
        ))}

      {tab === 'mindmap' &&
        (hasStudio && chapter ? (
          <MindmapView
            chapter={chapter}
            isReviewed={Boolean(progress.checks[taskKey(lecture.id, 'mindmap')])}
            onMarkReviewed={() =>
              onSetCheck(lecture.id, 'mindmap', !progress.checks[taskKey(lecture.id, 'mindmap')])
            }
          />
        ) : (
          renderStudioUnavailable('Mind Map')
        ))}

      {tab === 'infographic' &&
        (hasStudio && chapter ? (
          <InfographicView
            chapter={chapter}
            isReviewed={Boolean(progress.checks[taskKey(lecture.id, 'infographic')])}
            onMarkReviewed={() =>
              onSetCheck(
                lecture.id,
                'infographic',
                !progress.checks[taskKey(lecture.id, 'infographic')],
              )
            }
          />
        ) : (
          renderStudioUnavailable('Infographic')
        ))}

      {tab === 'video' && (
        <VideoPdfView
          lecture={lecture}
          subjectName={subject.name}
          subjectPlaylistUrl={subject.playlistUrl}
          isVideoWatched={Boolean(progress.checks[taskKey(lecture.id, 'video')])}
          onMarkVideoWatched={() =>
            onSetCheck(lecture.id, 'video', !progress.checks[taskKey(lecture.id, 'video')])
          }
        />
      )}

      {tab === 'quiz' &&
        (hasStudio && chapter ? (
          <QuizView
            chapter={chapter}
            savedQuestions={progress.savedQuestions || []}
            onToggleSaveQuestion={onToggleSaveQuestion}
          />
        ) : (
          renderStudioUnavailable('Practice Questions')
        ))}

      {tab === 'revision' &&
        (hasStudio && chapter ? (
          <QuickRevisionView
            chapter={chapter}
            onOpenNotes={() => openResource('notes')}
            onOpenMindmap={() => openResource('mindmap')}
            onOpenInfographic={() => openResource('infographic')}
          />
        ) : (
          renderStudioUnavailable('Quick Revision')
        ))}

      {tab === 'scratchpad' && (
        <ScratchpadView
          lecture={lecture}
          subjectName={subject.name}
          value={scratchpadText}
          onChange={(txt) => onScratchpadChange(lecture.id, txt)}
        />
      )}

      {/* Prev / Next Chapter Navigation */}
      <footer className="chapter-nav-footer">
        {prevLecture ? (
          <button
            type="button"
            className="btn"
            onClick={() =>
              onNavigate({
                page: 'chapter',
                subjectSlug: subject.slug,
                chapterId: prevLecture.id,
                tab: null,
              })
            }
          >
            <ArrowLeft size={14} />
            Prev · Lec {prevLecture.code}
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}
          >
            <ArrowLeft size={14} />
            Back to {subject.name}
          </button>
        )}

        {nextLecture ? (
          <button
            type="button"
            className="btn btn-gold"
            onClick={() =>
              onNavigate({
                page: 'chapter',
                subjectSlug: subject.slug,
                chapterId: nextLecture.id,
                tab: null,
              })
            }
          >
            Next · Lec {nextLecture.code}
            <ArrowRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}
          >
            Finish {subject.name}
            <ArrowRight size={14} />
          </button>
        )}
      </footer>
    </div>
  );
}
