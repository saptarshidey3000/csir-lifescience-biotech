import { ArrowRight, Bookmark, CheckCircle2, FileText, NotebookPen, Sparkles } from 'lucide-react';
import type { LectureRecord, Manifest, ProgressState, Route } from '../types';

interface BookmarksPageProps {
  manifest: Manifest;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onToggleBookmark: (lectureId: string) => void;
  onNavigate: (route: Route) => void;
}

export function BookmarksPage({
  manifest,
  progress,
  isLectureDone,
  onToggleBookmark,
  onNavigate,
}: BookmarksPageProps) {
  const bookmarkedItems = manifest.subjects.flatMap((subject) =>
    subject.lectures
      .filter((lec) => Boolean(progress.bookmarks[lec.id]))
      .map((lecture) => ({ subject, lecture })),
  );

  const scratchpadItems = manifest.subjects.flatMap((subject) =>
    subject.lectures
      .filter((lec) => Boolean(progress.scratchpads[lec.id]?.trim()))
      .map((lecture) => ({
        subject,
        lecture,
        note: progress.scratchpads[lecture.id]!.trim(),
      })),
  );

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Saved Collection</p>
          <h1 className="page-title">Bookmarks &amp; Notes</h1>
          <p className="section-sub">
            Revisit chapters you flagged for high-priority revision and review your private scratchpad notes.
          </p>
        </div>
      </div>

      {bookmarkedItems.length === 0 ? (
        <div className="empty-state" style={{ marginBottom: 28 }}>
          <Bookmark size={28} style={{ color: 'var(--gold)' }} />
          <h3>No bookmarked chapters yet</h3>
          <p>
            Click the bookmark icon on any chapter card or inside a chapter workspace to pin it here for
            quick revision.
          </p>
          <button type="button" className="btn btn-gold" onClick={() => onNavigate({ page: 'subjects' })}>
            Browse Subject Library
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="chapter-grid" style={{ marginBottom: 34 }}>
          {bookmarkedItems.map(({ subject, lecture }) => {
            const done = isLectureDone(lecture);
            return (
              <article
                key={lecture.id}
                className={`chapter-card${done ? ' is-complete' : ''}${lecture.hasStudioContent && !done ? ' is-studio' : ''}`}
              >
                <div className="chapter-card-head">
                  <div className="chapter-num-badge">
                    {done ? <CheckCircle2 size={18} /> : lecture.code}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="mono"
                      style={{ fontSize: 10.5, color: 'var(--gold)', marginBottom: 3 }}
                    >
                      {subject.name}
                    </div>
                    <button
                      type="button"
                      className="chapter-card-title-btn"
                      onClick={() =>
                        onNavigate({
                          page: 'chapter',
                          subjectSlug: subject.slug,
                          chapterId: lecture.id,
                          tab: 'overview',
                        })
                      }
                    >
                      <h3 className="chapter-card-title">{lecture.title}</h3>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon-sm"
                    onClick={() => onToggleBookmark(lecture.id)}
                    aria-label="Remove bookmark"
                    style={{ color: 'var(--gold)' }}
                  >
                    <Bookmark size={16} fill="currentColor" />
                  </button>
                </div>

                <div className="chapter-badges">
                  <span className="pill">
                    <FileText size={10} /> PDF Linked
                  </span>
                  {lecture.hasStudioContent && (
                    <span className="pill pill-gold">
                      <Sparkles size={10} /> Studio Ready
                    </span>
                  )}
                  {done && <span className="pill pill-sage">Completed</span>}
                </div>

                <div className="chapter-card-footer">
                  <span className="chapter-resource-meta">{lecture.sizeMB.toFixed(1)} MB PDF</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        subjectSlug: subject.slug,
                        chapterId: lecture.id,
                        tab: 'overview',
                      })
                    }
                  >
                    Open Chapter <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Personal Scratchpad Notes */}
      {scratchpadItems.length > 0 && (
        <section>
          <div className="section-head" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="section-title">Your Personal Scratchpads</h2>
              <p className="section-sub">{scratchpadItems.length} chapter(s) with saved personal notes.</p>
            </div>
          </div>

          <div className="chapter-grid">
            {scratchpadItems.map(({ subject, lecture, note }) => (
              <div key={lecture.id} className="surface-card">
                <div className="surface-card-header">
                  <span className="card-kicker" style={{ color: 'var(--teal)' }}>
                    <NotebookPen size={12} style={{ verticalAlign: -2, marginRight: 5 }} />
                    {subject.name} · Lec {lecture.code}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        subjectSlug: subject.slug,
                        chapterId: lecture.id,
                        tab: 'scratchpad',
                      })
                    }
                  >
                    Edit <ArrowRight size={12} />
                  </button>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 8, color: 'var(--text-primary)' }}>
                  {lecture.title}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    whiteSpace: 'pre-wrap',
                    display: '-webkit-box',
                    WebkitLineClamp: 4,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {note}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
