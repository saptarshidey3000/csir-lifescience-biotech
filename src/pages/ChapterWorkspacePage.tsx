import { useEffect, useMemo, useState } from 'react';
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
  onNavigate: (route: Route, options?: { replace?: boolean; preserveScroll?: boolean }) => void;
}

const TAB_ORDER: WorkspaceResourceTab[] = [
  'pdf',
  'notes',
  'mindmap',
  'infographic',
  'video',
  'quiz',
  'revision',
  'scratchpad',
];

function getDefaultTab(lec: LectureRecord, playlistUrl?: string): WorkspaceResourceTab {
  if (lec.driveId || lec.driveViewUrl) return 'pdf';
  if (lec.hasStudioContent) return 'notes';
  if (lec.youtubeUrl || playlistUrl) return 'video';
  return 'scratchpad';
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

  const activeTab: WorkspaceResourceTab = useMemo(() => {
    if (!lecture || !subject) return 'pdf';
    if (tab && TAB_ORDER.includes(tab)) {
      if (tab === 'pdf' && !lecture.driveId && !lecture.driveViewUrl) {
        return getDefaultTab(lecture, subject.playlistUrl);
      }
      return tab;
    }
    return getDefaultTab(lecture, subject.playlistUrl);
  }, [lecture, subject, tab]);

  // Persist resolved default tab in URL via replaceState so refresh & Back behave cleanly
  useEffect(() => {
    if (!subject || !lecture) return;
    if (tab !== activeTab) {
      onNavigate(
        {
          page: 'chapter',
          subjectSlug: subject.slug,
          chapterId: lecture.id,
          tab: activeTab,
        },
        { replace: true, preserveScroll: true },
      );
    }
  }, [subject, lecture, tab, activeTab, onNavigate]);

  useEffect(() => {
    if (subject && lecture) {
      onRecordAccess(subject.slug, lecture.id, activeTab);
    }
  }, [subject?.slug, lecture?.id, activeTab, onRecordAccess]);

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
        <button type="button" className="btn btn-primary" onClick={() => onNavigate({ page: 'subjects' })}>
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
  const hasPdf = Boolean(lecture.driveId || lecture.driveViewUrl);
  const hasStudio = Boolean(lecture.hasStudioContent && lecture.chapterPath && chapter && !loadError);
  const isStudioLoading = Boolean(lecture.hasStudioContent && lecture.chapterPath && loading);
  const scratchpadText = progress.scratchpads[lecture.id] || '';

  const openResource = (nextTab: WorkspaceResourceTab) => {
    if (nextTab === activeTab) return;
    onNavigate(
      {
        page: 'chapter',
        subjectSlug: subject.slug,
        chapterId: lecture.id,
        tab: nextTab,
      },
      { preserveScroll: true },
    );
  };

  const renderStudioUnavailable = (resourceLabel: string) => {
    if (isStudioLoading) {
      return (
        <div className="empty-state">
          <Sparkles size={24} style={{ color: 'var(--accent)' }} />
          <h3>Loading {resourceLabel}…</h3>
          <p>Fetching chapter studio content from local data.</p>
        </div>
      );
    }
    return (
      <div className="empty-state">
        <Sparkles size={26} style={{ color: 'var(--accent)' }} />
        <h3>{resourceLabel} not generated yet</h3>
        <p>
          {loadError
            ? `Could not load chapter JSON (${loadError}).`
            : `This chapter currently has its original PDF mapped from Google Drive. Its interactive ${resourceLabel.toLowerCase()} has not been generated yet.`}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          {hasPdf && (
            <button type="button" className="btn btn-primary" onClick={() => openResource('pdf')}>
              <FileText size={15} />
              Open Original PDF
            </button>
          )}
          {lecture.driveViewUrl && (
            <a
              href={lecture.driveViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Open on Drive
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    );
  };

  const tabItems: Array<{
    key: WorkspaceResourceTab;
    label: string;
    icon: typeof FileText;
    available: boolean;
  }> = [
    { key: 'pdf', label: 'Original PDF', icon: FileText, available: hasPdf },
    { key: 'notes', label: 'Study Notes', icon: BookOpen, available: Boolean(lecture.hasStudioContent) },
    { key: 'mindmap', label: 'Mind Map', icon: Network, available: Boolean(lecture.hasStudioContent) },
    { key: 'infographic', label: 'Infographic', icon: Sparkles, available: Boolean(lecture.hasStudioContent) },
    { key: 'video', label: 'Video', icon: PlayCircle, available: true },
    { key: 'quiz', label: 'Practice Questions', icon: HelpCircle, available: Boolean(lecture.hasStudioContent) },
    { key: 'revision', label: 'Quick Revision', icon: Zap, available: Boolean(lecture.hasStudioContent) },
    { key: 'scratchpad', label: 'Scratchpad', icon: NotebookPen, available: true },
  ];

  return (
    <div className="chapter-workspace">
      {/* Compact Breadcrumb */}
      <nav className="breadcrumbs" aria-label="Breadcrumb" style={{ marginBottom: 10 }}>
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

      {/* 1. COMPACT CHAPTER HEADER */}
      <header className="workspace-header-card has-tabs">
        <div className="workspace-header-top">
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="workspace-subject-kicker">
                {subject.name} · Lecture {lecture.code}
              </span>
              {isDone && (
                <span className="pill pill-success">
                  <CheckCircle2 size={10} />
                  Completed
                </span>
              )}
              {isDifficult && (
                <span className="pill pill-error">
                  <AlertTriangle size={10} />
                  Difficult
                </span>
              )}
            </div>
            <h1 className="workspace-title">{chapter?.title || lecture.title}</h1>
          </div>

          <div className="workspace-actions">
            <select
              className="select"
              style={{ height: 32, width: 'auto', minWidth: 145, fontSize: 12 }}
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
              className={`btn btn-sm${isSaved ? ' btn-primary' : ''}`}
              onClick={() => onToggleSavedChapter(lecture.id)}
            >
              <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save for Revision'}
            </button>

            <button
              type="button"
              className={`btn btn-sm${isDone ? ' btn-success' : ' btn-primary'}`}
              onClick={() => onSetLectureDone(lecture, !isDone)}
            >
              <CheckCircle2 size={14} />
              {isDone ? 'Completed' : 'Mark Completed'}
            </button>
          </div>
        </div>

        {/* 2. HORIZONTAL RESOURCE TAB NAVIGATION (EXACT 8 TABS, NO ALL RESOURCES) */}
        <div className="workspace-tabs-bar" role="tablist" aria-label="Chapter resources">
          {tabItems.map((item) => {
            const TabIcon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                id={`tab-${item.key}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${item.key}`}
                className={`workspace-tab${isActive ? ' active' : ''}${!item.available ? ' is-unavailable' : ''}`}
                onClick={() => openResource(item.key)}
              >
                <TabIcon size={14} strokeWidth={1.85} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 3. SELECTED RESOURCE CONTENT */}
      <section
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="workspace-panel"
      >
        {activeTab === 'pdf' && <PdfViewerView lecture={lecture} subjectName={subject.name} />}

        {activeTab === 'notes' &&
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

        {activeTab === 'mindmap' &&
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

        {activeTab === 'infographic' &&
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

        {activeTab === 'video' && (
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

        {activeTab === 'quiz' &&
          (hasStudio && chapter ? (
            <QuizView
              chapter={chapter}
              savedQuestions={progress.savedQuestions || []}
              onToggleSaveQuestion={onToggleSaveQuestion}
            />
          ) : (
            renderStudioUnavailable('Practice Questions')
          ))}

        {activeTab === 'revision' &&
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

        {activeTab === 'scratchpad' && (
          <ScratchpadView
            lecture={lecture}
            subjectName={subject.name}
            value={scratchpadText}
            onChange={(txt) => onScratchpadChange(lecture.id, txt)}
          />
        )}
      </section>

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
            className="btn btn-primary"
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
            className="btn btn-primary"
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
