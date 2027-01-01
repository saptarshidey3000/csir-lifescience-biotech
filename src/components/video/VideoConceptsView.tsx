import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { VideoKeyConcept } from '../../types';

interface VideoConceptsViewProps {
  concepts: VideoKeyConcept[];
}

export function VideoConceptsView({ concepts }: VideoConceptsViewProps) {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'lecture' | 'supplementary'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return concepts.filter((c) => {
      if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.definition} ${c.explanation} ${c.importance} ${c.relatedConcepts.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [concepts, query, sourceFilter]);

  return (
    <div>
      <div className="toolbar-card" style={{ marginBottom: 16 }}>
        <div className="toolbar-row">
          <div className="search-field" style={{ flex: 1, minWidth: 200 }}>
            <Search size={14} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search key concepts, definitions, or related terms…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search key concepts"
            />
          </div>
          <button
            type="button"
            className="chip"
            aria-pressed={sourceFilter === 'all'}
            onClick={() => setSourceFilter('all')}
          >
            All ({concepts.length})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={sourceFilter === 'lecture'}
            onClick={() => setSourceFilter('lecture')}
          >
            Lecture
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={sourceFilter === 'supplementary'}
            onClick={() => setSourceFilter('supplementary')}
          >
            Supplementary
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No concepts match that filter</h3>
          <p>Try clearing your search or switching back to All concepts.</p>
        </div>
      ) : (
        <div className="vstudio-concepts-grid">
          {filtered.map((concept, i) => (
            <article key={`${concept.name}-${i}`} className="surface-card vstudio-concept-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <h3 className="vstudio-concept-name">{concept.name}</h3>
                <span
                  className={`pill ${
                    concept.source === 'supplementary' ? 'pill-info' : 'pill-primary'
                  }`}
                >
                  {concept.source === 'supplementary' ? 'Supplementary' : 'Lecture'}
                </span>
              </div>
              <p className="vstudio-concept-def">{concept.definition}</p>
              <p className="vstudio-concept-exp">{concept.explanation}</p>
              <div className="vstudio-concept-imp">
                <span className="card-kicker" style={{ color: 'var(--secondary)' }}>
                  Why It Matters:{' '}
                </span>
                {concept.importance}
              </div>
              {concept.relatedConcepts.length > 0 && (
                <div className="playlist-topics" style={{ marginTop: 10 }}>
                  {concept.relatedConcepts.map((rel) => (
                    <span key={rel} className="playlist-topic-chip">
                      {rel}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
