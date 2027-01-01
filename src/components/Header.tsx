import { ArrowDownRight, CalendarDays, Moon, Sun } from 'lucide-react';
import type { Manifest } from '../types';

interface HeaderProps {
  manifest: Manifest;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onJumpToCurrent: () => void;
  lecturesDone: number;
  videosDone: number;
  notesDone: number;
  estHours: number;
  studioReadyCount: number;
  examDate: string;
}

function getDaysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : null;
}

export function Header({
  manifest,
  theme,
  onToggleTheme,
  onJumpToCurrent,
  lecturesDone,
  videosDone,
  notesDone,
  estHours,
  studioReadyCount,
  examDate,
}: HeaderProps) {
  const total = manifest.totalLectures || 1;
  const pct = Math.round((lecturesDone / total) * 100);
  const daysLeft = getDaysUntil(examDate);

  return (
    <header className="top">
      <div className="top-in">
        <div className="brandrow">
          <div>
            <p className="brand">{manifest.eyebrow}</p>
            <h1 className="site-title">{manifest.portalTitle}</h1>
          </div>

          <div className="top-actions">
            {daysLeft !== null && (
              <span className="countdown-pill" title={`Target exam date: ${examDate}`}>
                <CalendarDays size={13} />
                {daysLeft}d left
              </span>
            )}
            <button
              type="button"
              className="btn btn-icon"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button type="button" className="btn btn-primary" onClick={onJumpToCurrent}>
              <ArrowDownRight size={14} />
              Continue studying
            </button>
          </div>
        </div>

        <p className="sub">
          All {manifest.totalSubjects} exact subjects · {manifest.totalLectures} lectures mapped to your Drive PDFs
          {studioReadyCount > 0 ? ` · ${studioReadyCount} NotebookLM-style Chapter Studios ready` : ''}. Progress
          auto-saves locally in your browser.
        </p>

        <div className="meter" aria-label="Overall syllabus completion">
          <div className="bar">
            <i style={{ width: `${pct}%` }} />
          </div>
          <span className="barpct">{pct}%</span>
        </div>

        <div className="tiles">
          <div className="tile">
            <div className="val">
              {lecturesDone}
              <span>/{manifest.totalLectures}</span>
            </div>
            <div className="lbl">Lectures done</div>
          </div>
          <div className="tile">
            <div className="val">
              {videosDone}
              <span>/{manifest.totalLectures}</span>
            </div>
            <div className="lbl">Videos watched</div>
          </div>
          <div className="tile">
            <div className="val">
              {notesDone}
              <span>/{manifest.totalLectures}</span>
            </div>
            <div className="lbl">Notes read</div>
          </div>
          <div className="tile">
            <div className="val">{estHours}h</div>
            <div className="lbl">Est. studied</div>
          </div>
        </div>
      </div>
    </header>
  );
}
