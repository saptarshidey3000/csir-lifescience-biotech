import type { CSSProperties } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import type { SubjectRecord } from '../types';
import { getSubjectVisual, shortPhaseLabel } from '../utils/subjects';

interface SubjectCardProps {
  subject: SubjectRecord;
  index: number;
  completedCount: number;
  studioCount: number;
  onOpen: (slug: string) => void;
}

export function SubjectCard({ subject, index, completedCount, studioCount, onOpen }: SubjectCardProps) {
  const visual = getSubjectVisual(subject.slug, index);
  const Icon = visual.icon;
  const pct = subject.lectureCount > 0 ? Math.round((completedCount / subject.lectureCount) * 100) : 0;

  const style = {
    '--card-accent': visual.accentHex,
    '--card-accent-soft': visual.accentSoft,
    '--card-accent-border': visual.accentBorder,
  } as CSSProperties;

  return (
    <button type="button" className="subject-card" style={style} onClick={() => onOpen(subject.slug)}>
      <div className="subject-card-top">
        <div className="subject-icon-box">
          <Icon size={21} strokeWidth={1.7} />
        </div>
        <div className="subject-order-meta">
          <span className="subject-order-num">
            {visual.orderNumber} · {visual.unitLabel}
          </span>
          {studioCount > 0 ? (
            <span className="pill pill-gold">
              <Sparkles size={10} />
              {studioCount}/{subject.lectureCount} Studio
            </span>
          ) : (
            <span className="pill">{shortPhaseLabel(subject.phase)}</span>
          )}
        </div>
      </div>

      <h3 className="subject-card-name">{subject.name}</h3>
      <p className="subject-card-subtitle">{subject.subtitle}</p>

      <div className="subject-card-stats">
        <span>
          {completedCount} / {subject.lectureCount} chapters
        </span>
        <span style={{ color: pct > 0 ? visual.accentHex : 'var(--text-muted)', fontWeight: 600 }}>
          {pct}%
        </span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${pct}%`, background: visual.accentHex }}
        />
      </div>

      <div className="subject-card-footer">
        <span className="mono">{subject.totalSizeMB} MB PDFs</span>
        <span className="subject-card-cta">
          Explore <ArrowUpRight size={14} />
        </span>
      </div>
    </button>
  );
}
