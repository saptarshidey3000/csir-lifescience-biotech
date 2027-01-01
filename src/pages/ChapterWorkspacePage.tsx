import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  HelpCircle,
  LayoutGrid,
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
import { getLectureTaskList, taskKey } from '../hooks/useProgress';
import type {
  ChapterContent,
  LectureRecord,
  Manifest,
  ProgressState,
  ProgressTaskKey,
  Route,
  WorkspaceResourceTab,
} from '../types';

interface ChapterWorkspacePageProps {
  manifest: Manifest;
  subjectSlug: string;
  chapterId: string;
  tab: WorkspaceResourceTab;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onSetCheck: (lectureId: string, task: ProgressTaskKey, value: boolean) => void;
  onToggleCheck: (lectureId: string, task: ProgressTaskKey) => void;
  onSetLectureDone: (lec: LectureRecord, done: boolean) => void;
  onToggleBookmark: (lectureId: string) => void;
  onScratchpadChange: (lectureId: string, text: string) => void;
  onRecordAccess: (subjectSlug: string, chapterId: string, tab: WorkspaceResourceTab) => void;
  onNavigate: (route: Route) => void;
}

const TASK_LABELS: Record<ProgressTaskKey, string> = {
  video: 'Video Lecture',
  notes: 'Notes Read',
  mindmap: 'Mind Map Reviewed',
  infographic: 'Infographic Reviewed',
};

export function ChapterWorkspacePage({
  manifest,
  subjectSlug,
  chapterId,
  tab,
  progress,
  isLectureDone,
  onSetCheck,
  onToggleCheck,
  onSetLectureDone,
  onToggleBookmark,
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
      onRecordAccess(subject.slug, lecture.id, tab);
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
          Back to Subject Library
        </button>
      </div>
    );
  }

  const isDone = isLectureDone(lecture);
  const isBookmarked = Boolean(progress.bookmarks[lecture.id]);
  const hasStudio = Boolean(lecture.hasStudioContent && lecture.chapterPath && chapter && !loadError);
  const hasQuiz = Boolean(hasStudio && chapter?.recallQuiz && chapter.recallQuiz.length > 0);
  const scratchpadText = progress.scratchpads[lecture.id] || '';
  const taskList = getLectureTaskList(lecture);

  const setTab = (nextTab: WorkspaceResourceTab) => {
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
        <button type="button" className="btn btn-gold" onClick={() => setTab('pdf')}>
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
      {/* Breadcrumb */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" onClick={() => onNavigate({ page: 'dashboard' })}>
          Dashboard
        </button>
        <ChevronRight size={13} />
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

      {/* Workspace Header & Resource Tab Bar */}
      <header className="workspace-header-card">
        <div className="workspace-header-top">
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill">{subject.name}</span>
              <span className="pill mono">Lecture {lecture.code}</span>
              {lecture.hasStudioContent ? (
                <span className="pill pill-gold">
                  <Sparkles size={10} />
                  Studio Ready
                </span>
              ) : (
                <span className="pill">PDF Linked</span>
              )}
              {isDone && (
                <span className="pill pill-sage">
                  <CheckCircle2 size={11} />
                  Completed
                </span>
              )}
            </div>
            <h1 className="workspace-title">{chapter?.title || lecture.title}</h1>
            {(chapter?.topicSummary || lecture.topicSummary) && (
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', maxWidth: 780 }}>
                {chapter?.topicSummary || lecture.topicSummary}
              </p>
            )}
          </div>

          <div className="workspace-actions">
            <button
              type="button"
              className={`btn${isBookmarked ? ' btn-gold' : ''}`}
              onClick={() => onToggleBookmark(lecture.id)}
            >
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button
              type="button"
              className={`btn${isDone ? ' btn-sage' : ' btn-gold'}`}
              onClick={() => onSetLectureDone(lecture, !isDone)}
            >
              <CheckCircle2 size={15} />
              {isDone ? 'Completed' : 'Mark Completed'}
            </button>
          </div>
        </div>

        {/* Resource Navigation Tabs */}
        <div className="workspace-tabs-bar" role="tablist" aria-label="Chapter resources">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            className={`workspace-tab${tab === 'overview' ? ' active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <LayoutGrid size={14} />
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pdf'}
            className={`workspace-tab${tab === 'pdf' ? ' active' : ''}`}
            onClick={() => setTab('pdf')}
          >
            <FileText size={14} />
            Original PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notes'}
            className={`workspace-tab${tab === 'notes' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
            onClick={() => setTab('notes')}
          >
            <BookOpen size={14} />
            Website Notes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mindmap'}
            className={`workspace-tab${tab === 'mindmap' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
            onClick={() => setTab('mindmap')}
          >
            <Network size={14} />
            Mind Map
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'infographic'}
            className={`workspace-tab${tab === 'infographic' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
            onClick={() => setTab('infographic')}
          >
            <Sparkles size={14} />
            Infographic
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'video'}
            className={`workspace-tab${tab === 'video' ? ' active' : ''}`}
            onClick={() => setTab('video')}
          >
            <PlayCircle size={14} />
            Video
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'quiz'}
            className={`workspace-tab${tab === 'quiz' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
            onClick={() => setTab('quiz')}
          >
            <HelpCircle size={14} />
            Quiz
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'revision'}
            className={`workspace-tab${tab === 'revision' ? ' active' : ''}${!lecture.hasStudioContent ? ' is-unavailable' : ''}`}
            onClick={() => setTab('revision')}
          >
            <Zap size={14} />
            Revision
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scratchpad'}
            className={`workspace-tab${tab === 'scratchpad' ? ' active' : ''}`}
            onClick={() => setTab('scratchpad')}
          >
            <NotebookPen size={14} />
            Scratchpad
          </button>
        </div>
      </header>

      {/* TAB CONTENT */}
      {tab === 'overview' && (
        <div>
          {/* Primary Learning Resources */}
          <div className="resource-section-label">Primary Learning Resources</div>
          <div className="resource-primary-grid">
            {/* 1. Original PDF Notes */}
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
                  <FileText size={21} />
                </div>
                <span className="pill pill-gold">Available · {lecture.sizeMB.toFixed(1)} MB</span>
              </div>
              <h2 className="resource-card-title">Original PDF Notes</h2>
              <p className="resource-card-desc">
                Read the original mapped class notes PDF directly inside the embedded viewer or open it on
                Google Drive. File: <span className="mono">{lecture.originalFilename}</span>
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
                <button type="button" className="btn btn-gold btn-sm" onClick={() => setTab('pdf')}>
                  Open PDF Viewer <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 2. Detailed Website Notes */}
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
                  <BookOpen size={21} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-sage">
                    Studio Ready{chapter?.readTimeMin ? ` · ${chapter.readTimeMin} min` : ''}
                  </span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Detailed Website Notes</h2>
              <p className="resource-card-desc">
                Structured digital textbook edition with 2-minute TL;DR, Part B vs Part C distinctions,
                tables, exam traps, table of contents, and print/PDF export.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'notes')] ? 'Marked read' : 'Unread'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => setTab('notes')}
                >
                  {lecture.hasStudioContent ? 'Read Notes' : 'Status'} <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 3. Interactive Mind Map */}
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
                  <Network size={21} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-teal">Interactive SVG</span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Interactive Mind Map</h2>
              <p className="resource-card-desc">
                Dark-mode Markmap hierarchy with zoom, pan, expand/collapse nodes, fit-to-screen,
                full-screen study mode, and SVG export.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'mindmap')] ? 'Reviewed' : 'Not reviewed'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => setTab('mindmap')}
                >
                  Open Map <ArrowRight size={13} />
                </button>
              </div>
            </article>

            {/* 4. Scientific Infographic */}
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
                  <Sparkles size={21} />
                </div>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-lavender">Visual Poster</span>
                ) : (
                  <span className="pill">Not Generated</span>
                )}
              </div>
              <h2 className="resource-card-title">Scientific Infographic</h2>
              <p className="resource-card-desc">
                High-yield educational poster summarizing key statistics, biological pathways,
                comparison matrices, mnemonics, and CSIR exam traps.
              </p>
              <div className="resource-card-foot">
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {progress.checks[taskKey(lecture.id, 'infographic')] ? 'Reviewed' : 'Not reviewed'}
                </span>
                <button
                  type="button"
                  className={`btn btn-sm${lecture.hasStudioContent ? ' btn-gold' : ''}`}
                  onClick={() => setTab('infographic')}
                >
                  View Poster <ArrowRight size={13} />
                </button>
              </div>
            </article>
          </div>

          {/* Secondary Resources */}
          <div className="resource-section-label">Secondary Resources</div>
          <div className="resource-secondary-grid">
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
                <span className={`pill${lecture.youtubeUrl ? ' pill-sage' : ''}`}>
                  {lecture.youtubeUrl ? 'Linked' : 'Pending'}
                </span>
              </div>
              <h3 className="resource-card-title">Video Lectures</h3>
              <p className="resource-card-desc">
                {lecture.youtubeUrl
                  ? lecture.youtubeTitle || 'Embedded YouTube lecture ready to watch.'
                  : 'Ready for YouTube playlist attachment via attach_playlist.py.'}
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => setTab('video')}>
                  Open <ArrowRight size={12} />
                </button>
              </div>
            </article>

            <article
              className={`resource-card${!lecture.hasStudioContent ? ' is-pending' : ''}`}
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
                  {hasQuiz ? `${chapter?.recallQuiz?.length} Qs` : 'Pending'}
                </span>
              </div>
              <h3 className="resource-card-title">Active Recall Quiz</h3>
              <p className="resource-card-desc">
                Part B (2-mark) and Part C (4-mark) style practice questions with detailed explanations.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => setTab('quiz')}>
                  Start <ArrowRight size={12} />
                </button>
              </div>
            </article>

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
                  {lecture.hasStudioContent ? 'Ready' : 'Pending'}
                </span>
              </div>
              <h3 className="resource-card-title">Quick Revision</h3>
              <p className="resource-card-desc">
                Rapid pre-exam capsule: TL;DR, Part B/C focus hooks, mnemonic, and trap checklist.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => setTab('revision')}>
                  Revise <ArrowRight size={12} />
                </button>
              </div>
            </article>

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
                <span className={`pill${scratchpadText.trim() ? ' pill-teal' : ''}`}>
                  {scratchpadText.trim() ? `${scratchpadText.trim().split(/\s+/).length} words` : 'Empty'}
                </span>
              </div>
              <h3 className="resource-card-title">Personal Scratchpad</h3>
              <p className="resource-card-desc">
                Private chapter notes, mnemonics, doubts, and PYQ years auto-saved in your browser.
              </p>
              <div className="resource-card-foot">
                <button type="button" className="btn btn-sm" onClick={() => setTab('scratchpad')}>
                  Write <ArrowRight size={12} />
                </button>
              </div>
            </article>
          </div>

          {/* Interactive Study Checklist */}
          <div className="checklist-strip">
            <span className="card-kicker" style={{ marginRight: 6 }}>
              Chapter Checklist
            </span>
            {taskList.map((task) => {
              const checked = Boolean(progress.checks[taskKey(lecture.id, task)]);
              return (
                <button
                  key={task}
                  type="button"
                  className={`checklist-pill-btn${checked ? ' done' : ''}`}
                  onClick={() => onToggleCheck(lecture.id, task)}
                >
                  <CheckCircle2 size={14} />
                  {TASK_LABELS[task]}
                </button>
              );
            })}
          </div>
        </div>
      )}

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
          renderStudioUnavailable('Detailed Website Notes')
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
          renderStudioUnavailable('Interactive Mind Map')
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
          renderStudioUnavailable('Scientific Infographic')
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
          <QuizView chapter={chapter} />
        ) : (
          renderStudioUnavailable('Active Recall Quiz')
        ))}

      {tab === 'revision' &&
        (hasStudio && chapter ? (
          <QuickRevisionView
            chapter={chapter}
            onOpenNotes={() => setTab('notes')}
            onOpenMindmap={() => setTab('mindmap')}
            onOpenInfographic={() => setTab('infographic')}
          />
        ) : (
          renderStudioUnavailable('Quick Revision Capsule')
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
                tab: 'overview',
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
                tab: 'overview',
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
