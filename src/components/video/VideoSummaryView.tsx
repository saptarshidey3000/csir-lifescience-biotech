import { AlertTriangle, CheckCircle2, Clock, Play } from 'lucide-react';
import type { VideoSummaryData, VideoTimestamp } from '../../types';

interface VideoSummaryViewProps {
  summary: VideoSummaryData;
  timestamps?: VideoTimestamp[];
  verificationNotes?: string[];
  transcriptLanguage?: string;
  generatedAt: string;
  onSeekTimestamp: (seconds: number) => void;
}

export function VideoSummaryView({
  summary,
  timestamps = [],
  verificationNotes = [],
  transcriptLanguage,
  generatedAt,
  onSeekTimestamp,
}: VideoSummaryViewProps) {
  return (
    <div className="vstudio-stack">
      <div className="surface-card">
        <div className="surface-card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <div className="card-kicker">Lecture-Derived Summary</div>
            <h2 className="section-title" style={{ marginTop: 4 }}>
              Video Summary
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {transcriptLanguage && <span className="pill">{transcriptLanguage} captions</span>}
            <span className="pill pill-primary">
              Generated {generatedAt.slice(0, 10)}
            </span>
          </div>
        </div>

        <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
          {summary.overview}
        </p>
      </div>

      <div className="vstudio-two-col">
        <div className="surface-card">
          <div className="card-kicker" style={{ marginBottom: 10 }}>
            Main Topics Covered
          </div>
          <ul className="vstudio-bullet-list">
            {summary.mainTopics.map((topic, i) => (
              <li key={i}>{topic}</li>
            ))}
          </ul>
        </div>

        <div className="surface-card">
          <div className="card-kicker" style={{ marginBottom: 10 }}>
            Key Takeaways
          </div>
          <ul className="vstudio-bullet-list">
            {summary.keyTakeaways.map((item, i) => (
              <li key={i}>
                <CheckCircle2 size={13} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 4 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {summary.importantExplanations.length > 0 && (
        <div className="surface-card">
          <div className="card-kicker" style={{ marginBottom: 10 }}>
            Important Explanations
          </div>
          <ul className="vstudio-bullet-list">
            {summary.importantExplanations.map((exp, i) => (
              <li key={i}>{exp}</li>
            ))}
          </ul>
        </div>
      )}

      {timestamps.length > 0 && (
        <div className="surface-card">
          <div className="surface-card-header">
            <div>
              <div className="card-kicker" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={13} />
                Important Moments &amp; Timestamps
              </div>
              <h3 className="section-title" style={{ marginTop: 4, fontSize: 18 }}>
                Jump Directly to Lecture Moments
              </h3>
            </div>
          </div>
          <div className="vstudio-timestamps-list">
            {timestamps.map((ts, i) => (
              <button
                key={`${ts.seconds}-${i}`}
                type="button"
                className="vstudio-ts-row"
                onClick={() => onSeekTimestamp(ts.seconds)}
              >
                <span className="vstudio-ts-badge">
                  <Play size={10} fill="currentColor" />
                  {ts.time}
                </span>
                <span className="vstudio-ts-body">
                  <span className="vstudio-ts-title">{ts.title}</span>
                  <span className="vstudio-ts-desc">{ts.description}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tldr-box" style={{ marginBottom: 0 }}>
        <h4>Final Summary</h4>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: 'var(--text-primary)' }}>
          {summary.finalSummary}
        </p>
      </div>

      {verificationNotes.length > 0 && (
        <div className="surface-card" style={{ borderColor: 'var(--warning-border)', background: 'var(--warning-soft)' }}>
          <div className="card-kicker" style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <AlertTriangle size={13} />
            Flagged for Scientific Verification
          </div>
          <ul className="vstudio-bullet-list" style={{ color: 'var(--text-primary)' }}>
            {verificationNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
