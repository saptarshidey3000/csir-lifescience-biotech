import { ArrowRight } from 'lucide-react';
import { taskKey } from '../hooks/useProgress';
import type { LectureRecord, Manifest, ProgressState, Route, VideoPlaylist } from '../types';
import { getSubjectVisual, shortPhaseLabel } from '../utils/subjects';

interface ProgressPageProps {
  manifest: Manifest;
  progress: ProgressState;
  playlists: VideoPlaylist[];
  isVideoComplete: (playlistId: string, videoId: string) => boolean;
  isLectureDone: (lec: LectureRecord) => boolean;
  onNavigate: (route: Route) => void;
}

export function ProgressPage({
  manifest,
  progress,
  playlists,
  isVideoComplete,
  isLectureDone,
  onNavigate,
}: ProgressPageProps) {
  const allLectures = manifest.subjects.flatMap((s) => s.lectures);
  const totalLectures = allLectures.length;

  let lecturesDone = 0;
  let notesDone = 0;
  let mindmapsDone = 0;
  let infographicsDone = 0;
  let estMinutes = 0;

  for (const lec of allLectures) {
    if (isLectureDone(lec)) lecturesDone += 1;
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

  // Independent Video Library stats (real playlists & videos)
  const activePlaylists = playlists.filter((p) => p.active);
  let totalVideos = 0;
  let videosDone = 0;
  for (const pl of activePlaylists) {
    const vids = pl.videos || [];
    totalVideos += vids.length;
    for (const v of vids) {
      if (isVideoComplete(pl.id, v.id)) videosDone += 1;
    }
  }

  const overallPct = totalLectures > 0 ? Math.round((lecturesDone / totalLectures) * 100) : 0;
  const estHours = Math.round((estMinutes / 60) * 10) / 10;

  const revisedCount = Object.values(progress.revisionStatus || {}).filter((v) => v === 'revised').length;
  const pendingCount = Object.values(progress.revisionStatus || {}).filter((v) => v === 'pending').length;
  const difficultCount = Object.values(progress.difficultChapters || {}).filter(Boolean).length;

  // Bar chart values for task completion using official Deep Indigo chart colors
  const taskSeries = [
    { label: 'Videos', value: videosDone, color: '#8B5CF6' },
    { label: 'Notes', value: notesDone, color: '#A78BFA' },
    { label: 'Mind Maps', value: mindmapsDone, color: '#60A5FA' },
    { label: 'Completed', value: lecturesDone, color: '#34D399' },
    { label: 'Rev. Pending', value: pendingCount, color: '#FBBF24' },
    { label: 'Difficult', value: difficultCount, color: '#FB7185' },
  ];
  const maxVal = Math.max(5, ...taskSeries.map((s) => s.value));

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Analytics</p>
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
          <div className="metric-value accent" style={{ marginTop: 8, fontSize: 30 }}>
            {overallPct}%
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {lecturesDone} / {totalLectures} chapters
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Videos Completed</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {videosDone}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            of {totalVideos} videos across {activePlaylists.length} playlists
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Notes &amp; Studios</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30 }}>
            {notesDone}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {mindmapsDone} maps · {infographicsDone} posters
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Estimated Studied</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 30, color: 'var(--success)' }}>
            {estHours}h
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {revisedCount} chapters revised
          </div>
        </div>
      </div>

      {/* Activity Distribution Chart (Solid #28203F card, #39304F grid lines, #A49BB9 labels) */}
      <section className="chart-card" aria-label="Study activity breakdown">
        <div className="surface-card-header" style={{ marginBottom: 14 }}>
          <div>
            <div className="card-kicker">Study Breakdown</div>
            <h2 className="section-title" style={{ marginTop: 4, fontSize: 20 }}>
              Activity &amp; Revision Distribution
            </h2>
          </div>
        </div>

        <svg
          viewBox="0 0 640 190"
          width="100%"
          role="img"
          aria-label="Bar chart of study activity metrics"
          style={{ display: 'block', maxHeight: 220 }}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
            const y = 148 - frac * 124;
            return (
              <g key={idx}>
                <line x1="36" x2="624" y1={y} y2={y} stroke="#39304F" strokeWidth="1" />
                <text
                  x="28"
                  y={y + 4}
                  textAnchor="end"
                  fill="#A49BB9"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {Math.round(maxVal * frac)}
                </text>
              </g>
            );
          })}

          {taskSeries.map((item, i) => {
            const barWidth = 54;
            const slot = 580 / taskSeries.length;
            const x = 44 + i * slot + (slot - barWidth) / 2;
            const h = Math.max(item.value > 0 ? 4 : 0, (item.value / maxVal) * 124);
            const y = 148 - h;
            return (
              <g key={item.label}>
                <rect x={x} y={y} width={barWidth} height={h} rx="5" fill={item.color} />
                <text
                  x={x + barWidth / 2}
                  y={y - 7}
                  textAnchor="middle"
                  fill="#F5F3FF"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {item.value}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={170}
                  textAnchor="middle"
                  fill="#A49BB9"
                  fontSize="11"
                  fontFamily="Inter, sans-serif"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="chart-legend">
          {taskSeries.map((s) => (
            <span key={s.label}>
              <span className="chart-legend-dot" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </section>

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
                    style={{
                      width: `${pct}%`,
                      background: pct === 100 ? 'var(--success)' : 'var(--primary)',
                    }}
                  />
                </div>
              </div>

              <div
                className="mono"
                style={{
                  fontSize: 12,
                  textAlign: 'right',
                  color: pct === 100 ? 'var(--success)' : 'var(--text-secondary)',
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
