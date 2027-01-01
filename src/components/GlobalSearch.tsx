import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { Manifest, Route } from '../types';

interface GlobalSearchProps {
  manifest: Manifest;
  onNavigate: (route: Route) => void;
  placeholder?: string;
}

export function GlobalSearch({
  manifest,
  onNavigate,
  placeholder = 'Search any of the 13 subjects or 219 chapters…',
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { subjects: [], chapters: [] };

    const subjects = manifest.subjects
      .filter((s) => `${s.name} ${s.subtitle} ${s.phase}`.toLowerCase().includes(q))
      .slice(0, 5);

    const chapters = manifest.subjects
      .flatMap((s) =>
        s.lectures
          .filter((l) => `${s.name} ${l.title} ${l.topicSummary} ${l.originalFilename} ${l.code}`.toLowerCase().includes(q))
          .map((l) => ({ subject: s, lecture: l })),
      )
      .slice(0, 10);

    return { subjects, chapters };
  }, [manifest, query]);

  const hasResults = results.subjects.length > 0 || results.chapters.length > 0;

  return (
    <div className="global-search-wrap" ref={wrapRef}>
      <Search size={17} className="global-search-icon" />
      <input
        type="search"
        className="global-search-input"
        value={query}
        placeholder={placeholder}
        aria-label="Global subject and chapter search"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {query && (
        <button
          type="button"
          className="global-search-clear"
          onClick={() => {
            setQuery('');
            setOpen(false);
          }}
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}

      {open && query.trim().length > 0 && (
        <div className="search-results-popover" role="listbox">
          {!hasResults ? (
            <div style={{ padding: '16px 12px', fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
              No subjects or chapters matched “{query}”.
            </div>
          ) : (
            <>
              {results.subjects.length > 0 && (
                <>
                  <div className="search-group-label">Subjects</div>
                  {results.subjects.map((s) => (
                    <button
                      key={s.slug}
                      type="button"
                      className="search-result-row"
                      onClick={() => {
                        setOpen(false);
                        setQuery('');
                        onNavigate({ page: 'subject', subjectSlug: s.slug });
                      }}
                    >
                      <span className="search-result-title">{s.name}</span>
                      <span className="search-result-meta">
                        {s.lectureCount} chapters <ArrowRight size={11} style={{ verticalAlign: -1 }} />
                      </span>
                    </button>
                  ))}
                </>
              )}

              {results.chapters.length > 0 && (
                <>
                  <div className="search-group-label">Chapters</div>
                  {results.chapters.map(({ subject, lecture }) => (
                    <button
                      key={lecture.id}
                      type="button"
                      className="search-result-row"
                      onClick={() => {
                        setOpen(false);
                        setQuery('');
                        onNavigate({
                          page: 'chapter',
                          subjectSlug: subject.slug,
                          chapterId: lecture.id,
                          tab: 'overview',
                        });
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="search-result-title">
                          {lecture.code} · {lecture.title}
                        </div>
                        <div className="search-result-meta">
                          {subject.name}
                          {lecture.hasStudioContent ? ' · Studio Ready' : ' · PDF Linked'}
                        </div>
                      </div>
                      <ArrowRight size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
