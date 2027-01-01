import { ArrowRight, Clock, User } from 'lucide-react';
import type { LectureRecord, Manifest, ProgressState, Route } from '../types';
import { formatRelativeTime } from '../utils/subjects';

interface ProfilePageProps {
  manifest: Manifest;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onChangeProfileName: (name: string) => void;
  onNavigate: (route: Route) => void;
}

export function ProfilePage({
  manifest,
  progress,
  isLectureDone,
  onChangeProfileName,
  onNavigate,
}: ProfilePageProps) {
  const completedCount = manifest.subjects.reduce(
    (sum, s) => sum + s.lectures.filter((l) => isLectureDone(l)).length,
    0,
  );
  const bookmarkCount = Object.values(progress.bookmarks).filter(Boolean).length;
  const notesCount = Object.values(progress.scratchpads).filter((v) => v && v.trim().length > 0).length;

  const recentItems = (progress.recentHistory || [])
    .map((entry) => {
      const subject = manifest.subjects.find((s) => s.slug === entry.subjectSlug);
      const lecture = subject?.lectures.find((l) => l.id === entry.chapterId);
      return subject && lecture ? { subject, lecture, accessedAt: entry.accessedAt } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .slice(0, 6);

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Scholar Profile</p>
          <h1 className="page-title">Profile</h1>
          <p className="section-sub">Your local BIOPREP study identity and recent reading history.</p>
        </div>
      </div>

      <section className="surface-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: 'var(--gold-soft)',
              border: '1px solid var(--gold-border)',
              color: 'var(--gold)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <User size={28} />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <label
              htmlFor="profile-name-input"
              className="mono"
              style={{ display: 'block', fontSize: 10.5, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}
            >
              Display Name
            </label>
            <input
              id="profile-name-input"
              type="text"
              className="input"
              style={{ maxWidth: 340 }}
              value={progress.profileName || 'Research Scholar'}
              onChange={(e) => onChangeProfileName(e.target.value)}
            />
          </div>
        </div>

        <div className="subject-hero-stats">
          <div>
            <div className="metric-value gold">{completedCount}</div>
            <div className="metric-label">Chapters Completed</div>
          </div>
          <div>
            <div className="metric-value">{bookmarkCount}</div>
            <div className="metric-label">Bookmarks Saved</div>
          </div>
          <div>
            <div className="metric-value">{notesCount}</div>
            <div className="metric-label">Scratchpads Active</div>
          </div>
          <div>
            <div className="metric-value">{progress.dailyTarget || 2}</div>
            <div className="metric-label">Daily Goal</div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Recently Accessed Chapters</h2>
            <p className="section-sub">Your latest learning sessions stored privately in this browser.</p>
          </div>
        </div>

        {recentItems.length === 0 ? (
          <div className="empty-state">
            <Clock size={26} style={{ color: 'var(--gold)' }} />
            <h3>No recent history yet</h3>
            <p>Open any subject and chapter workspace to start building your study timeline.</p>
            <button type="button" className="btn btn-gold" onClick={() => onNavigate({ page: 'subjects' })}>
              Explore Subjects <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="progress-row-list">
            {recentItems.map(({ subject, lecture, accessedAt }) => (
              <button
                key={lecture.id}
                type="button"
                className="progress-row-item"
                style={{ width: '100%', textAlign: 'left', gridTemplateColumns: '1fr auto auto' }}
                onClick={() =>
                  onNavigate({
                    page: 'chapter',
                    subjectSlug: subject.slug,
                    chapterId: lecture.id,
                    tab: 'overview',
                  })
                }
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                    {lecture.code} · {lecture.title}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {subject.name}
                  </div>
                </div>
                <span className="pill mono">{formatRelativeTime(accessedAt)}</span>
                <ArrowRight size={14} style={{ color: 'var(--gold)' }} />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
