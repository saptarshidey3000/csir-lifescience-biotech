import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Sparkles, Target } from 'lucide-react';
import type { LectureRecord, Manifest, ProgressState, Route } from '../types';
import { getDaysUntil, shortPhaseLabel } from '../utils/subjects';

interface PlannerPageProps {
  manifest: Manifest;
  progress: ProgressState;
  examDate: string;
  onChangeExamDate: (d: string) => void;
  onChangeDailyTarget: (n: number) => void;
  isLectureDone: (lec: LectureRecord) => boolean;
  onNavigate: (route: Route) => void;
}

export function PlannerPage({
  manifest,
  progress,
  examDate,
  onChangeExamDate,
  onChangeDailyTarget,
  isLectureDone,
  onNavigate,
}: PlannerPageProps) {
  const [activePhase, setActivePhase] = useState('ALL');
  const dailyTarget = progress.dailyTarget || 2;
  const daysLeft = getDaysUntil(examDate) ?? 0;

  const totalChapters = manifest.totalLectures;
  const completedChapters = manifest.subjects.reduce(
    (sum, s) => sum + s.lectures.filter((l) => isLectureDone(l)).length,
    0,
  );
  const remaining = Math.max(0, totalChapters - completedChapters);
  const requiredPace = daysLeft > 0 ? (remaining / daysLeft).toFixed(2) : String(remaining);
  const daysToFinishAtTarget = Math.ceil(remaining / Math.max(1, dailyTarget));

  const nextQueue = useMemo(() => {
    const candidates = manifest.subjects
      .filter((s) => activePhase === 'ALL' || s.phase === activePhase)
      .flatMap((subject) =>
        subject.lectures
          .filter((l) => !isLectureDone(l))
          .map((lecture) => ({ subject, lecture })),
      );
    // Prioritize studio-ready incomplete chapters slightly first when viewing ALL
    candidates.sort((a, b) => {
      if (a.lecture.hasStudioContent !== b.lecture.hasStudioContent) {
        return a.lecture.hasStudioContent ? -1 : 1;
      }
      return 0;
    });
    return candidates.slice(0, 12);
  }, [manifest, activePhase, isLectureDone]);

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Pacing &amp; Schedule</p>
          <h1 className="page-title">Study Planner</h1>
          <p className="section-sub">
            Plan your CSIR NET preparation across all 4 study phases with an exam countdown and recommended
            daily lecture queue.
          </p>
        </div>
      </div>

      <div className="stats-row-4">
        <div className="surface-card">
          <div className="card-kicker" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CalendarDays size={13} /> Days Remaining
          </div>
          <div className="metric-value gold" style={{ marginTop: 8, fontSize: 30 }}>
            {daysLeft}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Target: {examDate}
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Remaining Chapters</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {remaining}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            of {totalChapters} total mapped
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Required Pace</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {requiredPace}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            chapters / day
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Target size={13} /> At Your Target
          </div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30, color: 'var(--sage)' }}>
            {daysToFinishAtTarget}d
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            at {dailyTarget} chapters / day
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="planner-exam-date" className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Exam Date:
            </label>
            <input
              id="planner-exam-date"
              type="date"
              className="input"
              style={{ width: 180, height: 36 }}
              value={examDate}
              onChange={(e) => onChangeExamDate(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="planner-daily-target" className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Daily Target:
            </label>
            <select
              id="planner-daily-target"
              className="select"
              style={{ width: 150, height: 36 }}
              value={dailyTarget}
              onChange={(e) => onChangeDailyTarget(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'chapter' : 'chapters'} / day
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="toolbar-row">
          <button
            type="button"
            className="chip"
            aria-pressed={activePhase === 'ALL'}
            onClick={() => setActivePhase('ALL')}
          >
            All Phases
          </button>
          {manifest.phases.map((p) => (
            <button
              key={p}
              type="button"
              className="chip"
              aria-pressed={activePhase === p}
              onClick={() => setActivePhase(p)}
            >
              {shortPhaseLabel(p)}
            </button>
          ))}
        </div>
      </div>

      {/* Next Up Queue */}
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="section-title">Recommended Study Queue</h2>
          <p className="section-sub">
            Next {nextQueue.length} incomplete chapters (Studio Ready chapters appear first).
          </p>
        </div>
      </div>

      {nextQueue.length === 0 ? (
        <div className="empty-state">
          <h3>Phase complete</h3>
          <p>Every chapter in this phase has been marked complete. Choose another phase to keep going!</p>
        </div>
      ) : (
        <div className="chapter-grid">
          {nextQueue.map(({ subject, lecture }) => (
            <article key={lecture.id} className={`chapter-card${lecture.hasStudioContent ? ' is-studio' : ''}`}>
              <div className="chapter-card-head">
                <div className="chapter-num-badge">{lecture.code}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', marginBottom: 3 }}>
                    {subject.name}
                  </div>
                  <h3 className="chapter-card-title">{lecture.title}</h3>
                </div>
              </div>
              <div className="chapter-badges">
                <span className="pill">{shortPhaseLabel(subject.phase)}</span>
                {lecture.hasStudioContent ? (
                  <span className="pill pill-gold">
                    <Sparkles size={10} /> Studio Ready
                  </span>
                ) : (
                  <span className="pill">PDF Linked</span>
                )}
              </div>
              <div className="chapter-card-footer">
                <span className="chapter-resource-meta">~{lecture.estMinutes} min est.</span>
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
                  Start <ArrowRight size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
