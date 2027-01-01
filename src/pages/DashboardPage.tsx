import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  Clock,
  FileText,
  Sparkles,
  Zap,
} from 'lucide-react';
import { GlobalSearch } from '../components/GlobalSearch';
import { SubjectCard } from '../components/SubjectCard';
import type { LectureRecord, Manifest, ProgressState, Route, SubjectRecord } from '../types';
import { formatRelativeTime } from '../utils/subjects';

interface DashboardPageProps {
  manifest: Manifest;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onNavigate: (route: Route) => void;
}

export function DashboardPage({ manifest, progress, isLectureDone, onNavigate }: DashboardPageProps) {
  const totalChapters = manifest.totalLectures;
  const completedChapters = manifest.subjects.reduce(
    (sum, s) => sum + s.lectures.filter((l) => isLectureDone(l)).length,
    0,
  );
  const overallPct = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  const bookmarkCount = Object.values(progress.bookmarks).filter(Boolean).length;
  const scratchpadCount = Object.values(progress.scratchpads).filter((v) => v && v.trim().length > 0).length;

  // Determine Continue Learning target: lastAccessed if valid, otherwise first incomplete studio chapter
  let continueEntry: { subject: SubjectRecord; lecture: LectureRecord; isRecent: boolean } | null = null;
  if (progress.lastAccessed) {
    const subj = manifest.subjects.find((s) => s.slug === progress.lastAccessed!.subjectSlug);
    const lec = subj?.lectures.find((l) => l.id === progress.lastAccessed!.chapterId);
    if (subj && lec) {
      continueEntry = { subject: subj, lecture: lec, isRecent: true };
    }
  }
  if (!continueEntry) {
    for (const s of manifest.subjects) {
      const studioLec = s.lectures.find((l) => l.hasStudioContent && !isLectureDone(l));
      if (studioLec) {
        continueEntry = { subject: s, lecture: studioLec, isRecent: false };
        break;
      }
    }
  }
  if (!continueEntry && manifest.subjects[0]?.lectures[0]) {
    continueEntry = {
      subject: manifest.subjects[0],
      lecture: manifest.subjects[0].lectures[0],
      isRecent: false,
    };
  }

  return (
    <div>
      {/* A. HERO SECTION */}
      <section className="hero-banner" aria-label="Welcome to BIOPREP">
        <img
          src="./images/hero-study.jpg"
          alt=""
          className="hero-bg-image"
          aria-hidden="true"
        />
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-eyebrow">
            <Sparkles size={13} />
            Joint CSIR-UGC NET · Life Sciences &amp; Biotechnology
          </div>
          <h1 className="hero-heading">
            Your Study Partner, <em>Always.</em>
          </h1>
          <p className="hero-text">
            Get organized, stay focused and achieve your research goals — all in one place.
          </p>

          <GlobalSearch manifest={manifest} onNavigate={onNavigate} />

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-gold btn-lg"
              onClick={() => onNavigate({ page: 'subjects' })}
            >
              <BookOpen size={16} />
              Browse Subject Library
              <ArrowRight size={15} />
            </button>
            {continueEntry && (
              <button
                type="button"
                className="btn btn-lg"
                onClick={() =>
                  onNavigate({
                    page: 'chapter',
                    subjectSlug: continueEntry!.subject.slug,
                    chapterId: continueEntry!.lecture.id,
                    tab: 'overview',
                  })
                }
              >
                Continue Lec {continueEntry.lecture.code}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* C. CONTINUE LEARNING + D. STUDY PROGRESS */}
      <section className="dash-split-grid">
        {continueEntry && (
          <div className="surface-card continue-card">
            <div>
              <div className="surface-card-header">
                <span className="card-kicker">Continue Learning</span>
                <span className="pill pill-gold">
                  <Clock size={11} />
                  {continueEntry.isRecent
                    ? formatRelativeTime(progress.lastAccessed?.accessedAt)
                    : continueEntry.lecture.hasStudioContent
                      ? 'Recommended Studio'
                      : 'Up Next'}
                </span>
              </div>
              <div className="continue-subject">
                {continueEntry.subject.name} · Lecture {continueEntry.lecture.code}
              </div>
              <h2 className="continue-title">{continueEntry.lecture.title}</h2>
              <p className="continue-summary">
                {continueEntry.lecture.topicSummary ||
                  'Open the original mapped class notes PDF and track your study progress inside this chapter workspace.'}
              </p>
            </div>
            <div className="continue-footer">
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {continueEntry.lecture.hasStudioContent ? (
                  <span className="pill pill-sage">Notes · Mindmap · Infographic · Quiz</span>
                ) : (
                  <span className="pill">PDF Linked</span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() =>
                  onNavigate({
                    page: 'chapter',
                    subjectSlug: continueEntry!.subject.slug,
                    chapterId: continueEntry!.lecture.id,
                    tab: 'overview',
                  })
                }
              >
                Open Chapter
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        <div className="surface-card">
          <div className="surface-card-header">
            <span className="card-kicker">Study Progress</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate({ page: 'progress' })}
            >
              View details <ArrowRight size={13} />
            </button>
          </div>
          <div className="metric-grid-2x2">
            <div className="metric-tile">
              <div className="metric-value">{manifest.totalSubjects}</div>
              <div className="metric-label">Total Subjects</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value">{totalChapters}</div>
              <div className="metric-label">Total Chapters</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value">{completedChapters}</div>
              <div className="metric-label">Completed</div>
            </div>
            <div className="metric-tile">
              <div className="metric-value gold">{overallPct}%</div>
              <div className="metric-label">Overall Completion</div>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${overallPct}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* E. QUICK ACCESS */}
      <section className="quick-access-grid" aria-label="Quick access">
        <button type="button" className="quick-tile" onClick={() => onNavigate({ page: 'bookmarks' })}>
          <div
            className="quick-tile-icon"
            style={{ background: 'var(--gold-soft)', color: 'var(--gold)', border: '1px solid var(--gold-border)' }}
          >
            <Bookmark size={17} />
          </div>
          <div>
            <div className="quick-tile-title">Bookmarked Chapters</div>
            <div className="quick-tile-sub">{bookmarkCount} saved</div>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          onClick={() =>
            onNavigate(
              continueEntry
                ? {
                    page: 'chapter',
                    subjectSlug: continueEntry.subject.slug,
                    chapterId: continueEntry.lecture.id,
                    tab: continueEntry.lecture.hasStudioContent ? 'notes' : 'pdf',
                  }
                : { page: 'subjects' },
            )
          }
        >
          <div
            className="quick-tile-icon"
            style={{ background: 'var(--sage-soft)', color: 'var(--sage)', border: '1px solid var(--sage-border)' }}
          >
            <FileText size={17} />
          </div>
          <div>
            <div className="quick-tile-title">Recent Notes</div>
            <div className="quick-tile-sub">
              {scratchpadCount > 0 ? `${scratchpadCount} scratchpads` : 'Resume reading'}
            </div>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          onClick={() =>
            onNavigate({
              page: 'chapter',
              subjectSlug: 'plant-developmental-biology',
              chapterId: 'plant-developmental-biology-01',
              tab: 'revision',
            })
          }
        >
          <div
            className="quick-tile-icon"
            style={{
              background: 'var(--lavender-soft)',
              color: 'var(--lavender)',
              border: '1px solid var(--lavender-border)',
            }}
          >
            <Zap size={17} />
          </div>
          <div>
            <div className="quick-tile-title">Quick Revision</div>
            <div className="quick-tile-sub">5 studio chapters</div>
          </div>
        </button>

        <button type="button" className="quick-tile" onClick={() => onNavigate({ page: 'planner' })}>
          <div
            className="quick-tile-icon"
            style={{ background: 'var(--teal-soft)', color: 'var(--teal)', border: '1px solid var(--teal-border)' }}
          >
            <CalendarClock size={17} />
          </div>
          <div>
            <div className="quick-tile-title">Study Planner</div>
            <div className="quick-tile-sub">Pacing &amp; targets</div>
          </div>
        </button>
      </section>

      {/* B. SUBJECT OVERVIEW (ALL 13 REAL SUBJECTS) */}
      <section aria-label="Subject overview">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">Digital Library</p>
            <h2 className="section-title">All {manifest.totalSubjects} Subjects</h2>
            <p className="section-sub">
              Complete mapped curriculum across {manifest.totalLectures} original PDFs ({manifest.totalSizeMB} MB).
              Select any subject to open its chapter collection.
            </p>
          </div>
          <button type="button" className="btn" onClick={() => onNavigate({ page: 'subjects' })}>
            Open Subject Library
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="subjects-grid">
          {manifest.subjects.map((subject, idx) => {
            const done = subject.lectures.filter((l) => isLectureDone(l)).length;
            const studio = subject.lectures.filter((l) => l.hasStudioContent).length;
            return (
              <SubjectCard
                key={subject.slug}
                subject={subject}
                index={idx}
                completedCount={done}
                studioCount={studio}
                onOpen={(slug) => onNavigate({ page: 'subject', subjectSlug: slug })}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
