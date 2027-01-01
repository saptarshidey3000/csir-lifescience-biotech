import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileVideo,
  Network,
  Sparkles,
  X,
} from 'lucide-react';
import { taskKey } from '../../hooks/useProgress';
import type { ChapterContent, LectureRecord, ProgressTaskKey } from '../../types';
import { InfographicView } from './InfographicView';
import { MindmapView } from './MindmapView';
import { NotesView } from './NotesView';
import { VideoPdfView } from './VideoPdfView';

export type StudioTab = 'notes' | 'mindmap' | 'infographic' | 'video';

interface ChapterStudioProps {
  lecture: LectureRecord;
  subjectName: string;
  initialTab: StudioTab;
  theme: 'light' | 'dark';
  checks: Record<string, boolean>;
  scratchpad: string;
  onScratchpadChange: (text: string) => void;
  onSetCheck: (lectureId: string, task: ProgressTaskKey, value: boolean) => void;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  prevLabel?: string;
  nextLabel?: string;
}

export function ChapterStudio({
  lecture,
  subjectName,
  initialTab,
  theme: _theme,
  checks,
  scratchpad: _scratchpad,
  onScratchpadChange: _onScratchpadChange,
  onSetCheck,
  onClose,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}: ChapterStudioProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [chapter, setChapter] = useState<ChapterContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const backdropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, lecture.id]);

  useEffect(() => {
    if (backdropRef.current) {
      backdropRef.current.scrollTop = 0;
    }
  }, [tab, lecture.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (!lecture.chapterPath) {
      setChapter(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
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
          setError(`Could not load chapter content (${err instanceof Error ? err.message : 'unknown'}).`);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lecture.chapterPath]);

  return (
    <div
      ref={backdropRef}
      className="studio-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={lecture.title}
    >
      <div className="studio-shell">
        <div className="studio-topbar">
          <div className="studio-head-row">
            <div>
              <p className="studio-eyebrow">
                {subjectName} · Lecture {lecture.code}
              </p>
              <h2 className="studio-title">{chapter?.title || lecture.title}</h2>
            </div>
            <button type="button" className="btn" onClick={onClose} aria-label="Close Chapter Studio">
              <X size={15} />
              Close
            </button>
          </div>

          <div className="studio-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'notes'}
              className={`studio-tab${tab === 'notes' ? ' active' : ''}`}
              onClick={() => setTab('notes')}
            >
              <BookOpen size={14} />
              Notes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mindmap'}
              className={`studio-tab${tab === 'mindmap' ? ' active' : ''}`}
              onClick={() => setTab('mindmap')}
            >
              <Network size={14} />
              Mindmap
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'infographic'}
              className={`studio-tab${tab === 'infographic' ? ' active' : ''}`}
              onClick={() => setTab('infographic')}
            >
              <Sparkles size={14} />
              Infographic
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'video'}
              className={`studio-tab${tab === 'video' ? ' active' : ''}`}
              onClick={() => setTab('video')}
            >
              <FileVideo size={14} />
              Video &amp; PDF
            </button>
          </div>
        </div>

        <div className="studio-body" role="tabpanel">
          {loading && <p style={{ color: 'var(--muted)' }}>Loading Chapter Studio…</p>}
          {error && <p style={{ color: 'var(--rose)' }}>{error}</p>}

          {!loading && !error && tab === 'notes' && chapter && (
            <NotesView
              chapter={chapter}
              isRead={Boolean(checks[taskKey(lecture.id, 'notes')])}
              onMarkRead={() => onSetCheck(lecture.id, 'notes', !checks[taskKey(lecture.id, 'notes')])}
            />
          )}

          {!loading && !error && tab === 'mindmap' && chapter && (
            <MindmapView
              chapter={chapter}
              isReviewed={Boolean(checks[taskKey(lecture.id, 'mindmap')])}
              onMarkReviewed={() =>
                onSetCheck(lecture.id, 'mindmap', !checks[taskKey(lecture.id, 'mindmap')])
              }
            />
          )}

          {!loading && !error && tab === 'infographic' && chapter && (
            <InfographicView
              chapter={chapter}
              isReviewed={Boolean(checks[taskKey(lecture.id, 'infographic')])}
              onMarkReviewed={() =>
                onSetCheck(lecture.id, 'infographic', !checks[taskKey(lecture.id, 'infographic')])
              }
            />
          )}

          {!loading && !error && tab === 'video' && (
            <VideoPdfView
              lecture={lecture}
              subjectName={subjectName}
              isVideoWatched={Boolean(checks[taskKey(lecture.id, 'video')])}
              onMarkVideoWatched={() =>
                onSetCheck(lecture.id, 'video', !checks[taskKey(lecture.id, 'video')])
              }
            />
          )}
        </div>

        <div className="studio-nav-footer">
          {onPrev ? (
            <button type="button" className="btn" onClick={onPrev}>
              <ArrowLeft size={14} />
              {prevLabel || 'Previous'}
            </button>
          ) : (
            <span />
          )}
          {onNext ? (
            <button type="button" className="btn btn-primary" onClick={onNext}>
              {nextLabel || 'Next'}
              <ArrowRight size={14} />
            </button>
          ) : (
            <button type="button" className="btn" onClick={onClose}>
              Back to tracker
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
