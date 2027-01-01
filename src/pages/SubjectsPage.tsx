import { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { SubjectCard } from '../components/SubjectCard';
import type { LectureRecord, Manifest, Route } from '../types';
import { shortPhaseLabel } from '../utils/subjects';

interface SubjectsPageProps {
  manifest: Manifest;
  isLectureDone: (lec: LectureRecord) => boolean;
  onNavigate: (route: Route) => void;
}

type SortOption = 'order' | 'completion' | 'chapters';

export function SubjectsPage({ manifest, isLectureDone, onNavigate }: SubjectsPageProps) {
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState('ALL');
  const [onlyStudio, setOnlyStudio] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('order');

  const studioSubjectCount = useMemo(
    () => manifest.subjects.filter((s) => s.lectures.some((l) => l.hasStudioContent)).length,
    [manifest],
  );

  const enrichedSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = manifest.subjects
      .map((subject, index) => {
        const done = subject.lectures.filter((l) => isLectureDone(l)).length;
        const studio = subject.lectures.filter((l) => l.hasStudioContent).length;
        const pct = subject.lectureCount > 0 ? Math.round((done / subject.lectureCount) * 100) : 0;
        return { subject, index, done, studio, pct };
      })
      .filter(({ subject, studio }) => {
        if (phase !== 'ALL' && subject.phase !== phase) return false;
        if (onlyStudio && studio === 0) return false;
        if (q) {
          const hay = `${subject.name} ${subject.subtitle} ${subject.phase}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (sortBy === 'completion') {
      list.sort((a, b) => b.pct - a.pct || b.done - a.done || a.index - b.index);
    } else if (sortBy === 'chapters') {
      list.sort((a, b) => b.subject.lectureCount - a.subject.lectureCount || a.index - b.index);
    }
    return list;
  }, [manifest, isLectureDone, query, phase, onlyStudio, sortBy]);

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">CSIR NET Preparation</p>
          <h1 className="page-title">Subjects</h1>
          <p className="section-sub">
            Your Study Partner, Always. Browse all {manifest.totalSubjects} CSIR NET Life Sciences &amp; Biotechnology
            subjects containing {manifest.totalLectures} original mapped PDFs. {studioSubjectCount} subject currently
            has complete Chapter Studios ready.
          </p>
        </div>
      </div>

      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="search-field" style={{ flex: 1, minWidth: 240 }}>
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Filter subjects by name, unit, or topic…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search subjects"
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 200 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort subjects"
          >
            <option value="order">Sort: Curriculum Order</option>
            <option value="completion">Sort: Completion %</option>
            <option value="chapters">Sort: Chapter Count</option>
          </select>
        </div>

        <div className="toolbar-row">
          <button
            type="button"
            className="chip"
            aria-pressed={phase === 'ALL'}
            onClick={() => setPhase('ALL')}
          >
            All Phases
          </button>
          {manifest.phases.map((p) => (
            <button
              key={p}
              type="button"
              className="chip"
              aria-pressed={phase === p}
              onClick={() => setPhase(p)}
            >
              {shortPhaseLabel(p)}
            </button>
          ))}
          <span className="toolbar-spacer" />
          <button
            type="button"
            className="chip"
            aria-pressed={onlyStudio}
            onClick={() => setOnlyStudio((v) => !v)}
          >
            <Sparkles size={13} />
            Studio Ready
          </button>
        </div>
      </div>

      {enrichedSubjects.length === 0 ? (
        <div className="empty-state">
          <h3>No subjects match your filters</h3>
          <p>Try clearing your search term or selecting “All Phases” to view all 13 subjects.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setQuery('');
              setPhase('ALL');
              setOnlyStudio(false);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="subjects-grid">
          {enrichedSubjects.map(({ subject, index, done, studio }) => (
            <SubjectCard
              key={subject.slug}
              subject={subject}
              index={index}
              completedCount={done}
              studioCount={studio}
              onOpen={(slug) => onNavigate({ page: 'subject', subjectSlug: slug })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
