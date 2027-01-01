import { ArrowRight } from 'lucide-react';
import { taskKey } from '../hooks/useProgress';
import type { LectureRecord, Manifest, ProgressState, Route } from '../types';
import { getSubjectVisual, shortPhaseLabel } from '../utils/subjects';

interface ProgressPageProps {
  manifest: Manifest;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onNavigate: (route: Route) => void;
}

export function ProgressPage({ manifest, progress, isLectureDone, onNavigate }: ProgressPageProps) {
  const allLectures = manifest.subjects.flatMap((s) => s.lectures);
  const totalLectures = allLectures.length;

  let lecturesDone = 0;
  let videosDone = 0;
  let notesDone = 0;
  let mindmapsDone = 0;
  let infographicsDone = 0;
  let estMinutes = 0;

  for (const lec of allLectures) {
    if (isLectureDone(lec)) lecturesDone += 1;
    if (progress.checks[taskKey(lec.id, 'video')]) {
      videosDone += 1;
      estMinutes += Math.round(lec.estMinutes * 0.55);
    }
    if (progress.checks[taskKey(lec.id, 'notes')]) {
      notesDone += 1;
      estMinutes += Math.round(lec.estMinutes * 0.3);
    }
    if (progress.checks[taskKey(lec.id, 'mindmap')]) {
      mindmapsDone += 1;
      estMinutes += 10;
    }
    if (progress.checks[taskKey(lec.id, 'infographic')]) {
      infographicsDone += 1;
      estMinutes += 10;
    }
  }

  const overallPct = totalLectures > 0 ? Math.round((lecturesDone / totalLectures) * 100) : 0;
  const estHours = Math.round((estMinutes / 60) * 10) / 10;

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Analytics Overview</p>
          <h1 className="page-title">My Progress</h1>
          <p className="section-sub">
            Complete breakdown of your study progress across all {manifest.totalSubjects} subjects and{' '}
            {totalLectures} mapped chapters.
          </p>
        </div>
      </div>

      <div className="stats-row-4">
        <div className="surface-card">
          <div className="card-kicker">Overall Completion</div>
          <div className="metric-value gold" style={{ marginTop: 8, fontSize: 30 }}>
            {overallPct}%
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {lecturesDone} / {totalLectures} chapters
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Videos Watched</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {videosDone}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            of {totalLectures} lectures
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Notes Read</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {notesDone}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {mindmapsDone} maps · {infographicsDone} posters
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Estimated Studied</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30, color: 'var(--sage)' }}>
            {estHours}h
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            based on completed tasks
          </div>
        </div>
      </div>

      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">Progress by Subject</h2>
          <p className="section-sub">Click any subject row to jump straight into its chapter list.</p>
        </div>
      </div>

      <div className="progress-row-list">
        {manifest.subjects.map((subject, idx) => {
          const done = subject.lectures.filter((l) => isLectureDone(l)).length;
          const pct = subject.lectureCount > 0 ? Math.round((done / subject.lectureCount) * 100) : 0;
          const visual = getSubjectVisual(subject.slug, idx);

          return (
            <button
              key={subject.slug}
              type="button"
              className="progress-row-item"
              onClick={() => onNavigate({ page: 'subject', subjectSlug: subject.slug })}
              style={{ textAlign: 'left', width: '100%' }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                  {subject.name}
                </div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  {visual.unitLabel} · {shortPhaseLabel(subject.phase)}
                </div>
              </div>

              <div className="progress-row-bar">
                <div className="progress-track" style={{ height: 7 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${pct}%`, background: visual.accentHex }}
                  />
                </div>
              </div>

              <div
                className="mono"
                style={{
                  fontSize: 12,
                  textAlign: 'right',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                }}
              >
                <span>
                  {done}/{subject.lectureCount} ({pct}%)
                </span>
                <ArrowRight size={13} style={{ color: 'var(--text-muted)' }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
