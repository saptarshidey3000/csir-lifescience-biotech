import { Bookmark, EyeOff, Search, Sparkles } from 'lucide-react';
import type { SubjectRecord } from '../types';

interface FilterBarProps {
  phases: string[];
  activePhase: string;
  onSelectPhase: (phase: string) => void;
  subjects: SubjectRecord[];
  activeSubject: string;
  onSelectSubject: (slug: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hideDone: boolean;
  onToggleHideDone: () => void;
  onlyBookmarked: boolean;
  onToggleBookmarked: () => void;
  onlyStudioReady: boolean;
  onToggleStudioReady: () => void;
}

export function FilterBar({
  phases,
  activePhase,
  onSelectPhase,
  subjects,
  activeSubject,
  onSelectSubject,
  searchQuery,
  onSearchChange,
  hideDone,
  onToggleHideDone,
  onlyBookmarked,
  onToggleBookmarked,
  onlyStudioReady,
  onToggleStudioReady,
}: FilterBarProps) {
  return (
    <div className="top-in" style={{ marginTop: 10 }}>
      <div className="controls">
        <button
          type="button"
          className="chip"
          aria-pressed={activePhase === 'ALL'}
          onClick={() => onSelectPhase('ALL')}
        >
          All
        </button>
        {phases.map((p) => (
          <button
            key={p}
            type="button"
            className="chip"
            aria-pressed={activePhase === p}
            onClick={() => onSelectPhase(p)}
          >
            {p.replace(/^Phase \d+ · /, '')}
          </button>
        ))}

        <span className="spacer" />

        <button
          type="button"
          className="chip"
          aria-pressed={onlyStudioReady}
          onClick={onToggleStudioReady}
          title="Show chapters with full Notes, Mindmap & Infographic ready"
        >
          <Sparkles size={12} />
          Studio ready
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={onlyBookmarked}
          onClick={onToggleBookmarked}
        >
          <Bookmark size={12} />
          Saved
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={hideDone}
          onClick={onToggleHideDone}
        >
          <EyeOff size={12} />
          Hide done
        </button>
      </div>

      <div className="secondary-controls">
        <div className="search-box">
          <Search size={14} />
          <input
            type="search"
            className="search-input"
            placeholder="Search subjects, lecture titles, or topics…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search lectures"
          />
        </div>

        <select
          className="subj-select"
          value={activeSubject}
          onChange={(e) => onSelectSubject(e.target.value)}
          aria-label="Filter by subject"
        >
          <option value="ALL">All 13 subjects</option>
          {subjects.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name} ({s.lectureCount})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
