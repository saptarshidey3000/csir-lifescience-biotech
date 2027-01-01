import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  EyeOff,
  FileText,
  PlaySquare,
  Search,
  Sparkles,
} from 'lucide-react';
import type { LectureRecord, Manifest, ProgressState, Route } from '../types';
import { getSubjectVisual, shortPhaseLabel } from '../utils/subjects';

interface SubjectDetailPageProps {
  manifest: Manifest;
  subjectSlug: string;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  getLectureCompletion: (lec: LectureRecord) => { done: number; total: number; pct: number };
  onToggleBookmark: (lectureId: string) => void;
  onNavigate: (route: Route) => void;
}

export function SubjectDetailPage({
  manifest,
  subjectSlug,
  progress,
  isLectureDone,
  getLectureCompletion,
  onToggleBookmark,
  onNavigate,
}: SubjectDetailPageProps) {
  const [query, setQuery] = useState('');
  const [onlyStudio, setOnlyStudio] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [hideDone, setHideDone] = useState(false);

  const subjectIndex = manifest.subjects.findIndex((s) => s.slug === subjectSlug);
  const subject = subjectIndex >= 0 ? manifest.subjects[subjectIndex] : null;

  const filteredLectures = useMemo(() => {
    if (!subject) return [];
    const q = query.trim().toLowerCase();
    return subject.lectures.filter((lec) => {
      if (onlyStudio && !lec.hasStudioContent) return false;
      if (onlySaved && !progress.bookmarks[lec.id]) return false;
      if (hideDone && isLectureDone(lec)) return false;
      if (q) {
        const hay = `${lec.code} ${lec.title} ${lec.topicSummary} ${lec.originalFilename}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subject, query, onlyStudio, onlySaved, hideDone, progress.bookmarks, isLectureDone]);

  if (!subject) {
    return (
      <div className="empty-state">
        <h3>Subject not found</h3>
        <p>We could not find a subject matching “{subjectSlug}” in the curriculum manifest.</p>
        <button type="button" className="btn btn-gold" onClick={() => onNavigate({ page: 'subjects' })}>
          <ArrowLeft size={15} />
          Back to Subject Library
        </button>
      </div>
    );
  }

  const visual = getSubjectVisual(subject.slug, subjectIndex);
  const Icon = visual.icon;
  const completedCount = subject.lectures.filter((l) => isLectureDone(l)).length;
  const studioCount = subject.lectures.filter((l) => l.hasStudioContent).length;
  const pct = subject.lectureCount > 0 ? Math.round((completedCount / subject.lectureCount) * 100) : 0;

  const heroStyle = {
    '--card-accent': visual.accentHex,
    '--card-accent-soft': visual.accentSoft,
    '--card-accent-border': visual.accentBorder,
  } as CSSProperties;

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
        <span className="crumb-current">{subject.name}</span>
      </nav>

      {/* Subject Hero */}
      <section className="subject-hero-card" style={heroStyle}>
        <div className="subject-hero-top">
          <div className="subject-hero-identity">
            <div className="subject-hero-icon">
              <Icon size={26} strokeWidth={1.6} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="pill">{visual.orderNumber} · {visual.unitLabel}</span>
                <span className="pill">{shortPhaseLabel(subject.phase)}</span>
                {studioCount > 0 && (
                  <span className="pill pill-gold">
                    <Sparkles size={11} />
                    {studioCount}/{subject.lectureCount} Studio Ready
                  </span>
                )}
              </div>
              <h1 className="page-title" style={{ fontSize: 'clamp(26px, 3.2vw, 36px)' }}>
                {subject.name}
              </h1>
              <p className="section-sub">{subject.subtitle}</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {subject.playlistUrl && (
              <a
                href={subject.playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
              >
                <PlaySquare size={15} />
                YouTube Playlist
                <ExternalLink size={12} />
              </a>
            )}
            <button type="button" className="btn" onClick={() => onNavigate({ page: 'subjects' })}>
              <ArrowLeft size={14} />
              All Subjects
            </button>
          </div>
        </div>

        <div className="subject-hero-stats">
          <div>
            <div className="metric-value">{subject.lectureCount}</div>
            <div className="metric-label">Total Chapters</div>
          </div>
          <div>
            <div className="metric-value">{completedCount}</div>
            <div className="metric-label">Completed</div>
          </div>
          <div>
            <div className="metric-value gold">{pct}%</div>
            <div className="metric-label">Completion</div>
          </div>
          <div>
            <div className="metric-value">{subject.totalSizeMB} MB</div>
            <div className="metric-label">Mapped PDFs</div>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%`, background: visual.accentHex }} />
          </div>
        </div>
      </section>

      {/* Chapter Filters */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="search-field" style={{ flex: 1, minWidth: 220 }}>
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder={`Search chapters inside ${subject.name}…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search chapters"
            />
          </div>

          {studioCount > 0 && (
            <button
              type="button"
              className="chip"
              aria-pressed={onlyStudio}
              onClick={() => setOnlyStudio((v) => !v)}
            >
              <Sparkles size={12} />
              Studio Ready
            </button>
          )}

          <button
            type="button"
            className="chip"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((v) => !v)}
          >
            <Bookmark size={12} />
            Bookmarked
          </button>

          <button
            type="button"
            className="chip"
            aria-pressed={hideDone}
            onClick={() => setHideDone((v) => !v)}
          >
            <EyeOff size={12} />
            Hide Completed
          </button>
        </div>
      </div>

      {/* Chapter Collection */}
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">Chapter Collection</h2>
          <p className="section-sub">
            Showing {filteredLectures.length} of {subject.lectureCount} mapped chapters in original lecture order.
          </p>
        </div>
      </div>

      {filteredLectures.length === 0 ? (
        <div className="empty-state">
          <h3>No chapters match those filters</h3>
          <p>Clear your search or filter toggles to browse all {subject.lectureCount} chapters.</p>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              setQuery('');
              setOnlyStudio(false);
              setOnlySaved(false);
              setHideDone(false);
            }}
          >
            Show all chapters
          </button>
        </div>
      ) : (
        <div className="chapter-grid">
          {filteredLectures.map((lec) => {
            const done = isLectureDone(lec);
            const comp = getLectureCompletion(lec);
            const isBookmarked = Boolean(progress.bookmarks[lec.id]);
            const resourceCount = lec.hasStudioContent ? 8 : 3;

            return (
              <article
                key={lec.id}
                className={`chapter-card${done ? ' is-complete' : ''}${lec.hasStudioContent && !done ? ' is-studio' : ''}`}
              >
                <div className="chapter-card-head">
                  <div className="chapter-num-badge">
                    {done ? <CheckCircle2 size={18} /> : lec.code}
                  </div>
                  <button
                    type="button"
                    className="chapter-card-title-btn"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        subjectSlug: subject.slug,
                        chapterId: lec.id,
                        tab: 'overview',
                      })
                    }
                  >
                    <h3 className="chapter-card-title">{lec.title}</h3>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon-sm"
                    onClick={() => onToggleBookmark(lec.id)}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark chapter'}
                    style={{ color: isBookmarked ? 'var(--gold)' : 'var(--text-muted)' }}
                  >
                    <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {lec.topicSummary && <p className="chapter-card-summary">{lec.topicSummary}</p>}

                <div className="chapter-badges">
                  <span className="pill">
                    <FileText size={10} />
                    PDF Linked
                  </span>
                  {lec.hasStudioContent ? (
                    <span className="pill pill-gold">
                      <Sparkles size={10} />
                      Studio Ready
                    </span>
                  ) : (
                    <span className="pill">Studio Pending</span>
                  )}
                  {done ? (
                    <span className="pill pill-sage">Completed</span>
                  ) : comp.done > 0 ? (
                    <span className="pill pill-teal">{comp.pct}% done</span>
                  ) : null}
                </div>

                <div className="chapter-card-footer">
                  <div className="chapter-resource-meta">
                    <span>{resourceCount} resources</span>
                    <span>·</span>
                    <span>{lec.sizeMB.toFixed(1)} MB PDF</span>
                    <span>·</span>
                    <span>{comp.done}/{comp.total} tasks</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        subjectSlug: subject.slug,
                        chapterId: lec.id,
                        tab: 'overview',
                      })
                    }
                  >
                    Open
                    <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
