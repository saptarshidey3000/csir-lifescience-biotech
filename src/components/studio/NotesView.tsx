import { useEffect, useMemo, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CheckCircle2, Printer } from 'lucide-react';
import type { ChapterContent } from '../../types';

interface NotesViewProps {
  chapter: ChapterContent;
  isRead: boolean;
  onMarkRead: () => void;
}

interface TocEntry {
  id: string;
  text: string;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return extractText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return '';
}

export function NotesView({ chapter, isRead, onMarkRead }: NotesViewProps) {
  const [progressPct, setProgressPct] = useState(0);
  const [activeId, setActiveId] = useState<string>('');

  const toc = useMemo<TocEntry[]>(() => {
    const entries: TocEntry[] = [];
    const lines = chapter.notesMarkdown.split('\n');
    for (const line of lines) {
      const m = /^##\s+(.+)$/.exec(line.trim());
      if (m) {
        const clean = m[1].replace(/[*_`]/g, '').trim();
        entries.push({ id: slugifyHeading(clean), text: clean });
      }
    }
    return entries;
  }, [chapter.notesMarkdown]);

  useEffect(() => {
    if (toc.length > 0 && !activeId) {
      setActiveId(toc[0].id);
    }
  }, [toc, activeId]);

  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgressPct(Math.min(100, Math.max(0, Math.round((scrollTop / total) * 100))));

      let current = toc[0]?.id || '';
      for (const item of toc) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) current = item.id;
        }
      }
      if (current) setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [toc]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
  };

  return (
    <div>
      {/* Fixed reading progress bar */}
      <div className="reading-progress-bar" aria-hidden="true">
        <i style={{ width: `${progressPct}%` }} />
      </div>

      {/* Action toolbar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 18,
          padding: '12px 16px',
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          Source: <strong style={{ color: 'var(--text-primary)' }}>{chapter.sourcePdf}</strong>
          {chapter.pageCount ? ` · ${chapter.pageCount} pages` : ''} · ~{chapter.readTimeMin} min read ·{' '}
          <span style={{ color: 'var(--gold)' }}>{progressPct}% scrolled</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={13} />
            Print / Export PDF
          </button>
          <button
            type="button"
            className={`btn btn-sm${isRead ? ' btn-sage' : ' btn-gold'}`}
            onClick={onMarkRead}
          >
            <CheckCircle2 size={14} />
            {isRead ? 'Notes Marked Read' : 'Mark as Read'}
          </button>
        </div>
      </div>

      <div className="notes-layout">
        <div className="notes-paper">
          {chapter.tldr.length > 0 && (
            <section className="tldr-box">
              <h4>2-Minute TL;DR Summary</h4>
              <ul>
                {chapter.tldr.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </section>
          )}

          {(chapter.partBFocus.length > 0 || chapter.partCFocus.length > 0) && (
            <section className="focus-split">
              <div className="focus-panel part-b">
                <h4>Part B · Factual Hooks (2 Marks)</h4>
                <ul>
                  {chapter.partBFocus.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div className="focus-panel part-c">
                <h4>Part C · Analytical &amp; Experimental (4 Marks)</h4>
                <ul>
                  {chapter.partCFocus.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <article className="md-prose">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h2: ({ children }) => {
                  const text = extractText(children).replace(/[*_`]/g, '').trim();
                  const id = slugifyHeading(text);
                  return <h2 id={id}>{children}</h2>;
                },
                table: ({ children }) => (
                  <div className="table-scroll">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {chapter.notesMarkdown}
            </ReactMarkdown>
          </article>

          {chapter.focusTip && (
            <div
              style={{
                marginTop: 28,
                padding: '16px 20px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--gold-soft)',
                border: '1px solid var(--gold-border)',
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: 10.5,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--gold)',
                  marginBottom: 5,
                }}
              >
                Chapter Summary Tip
              </div>
              <div style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.55 }}>
                {chapter.focusTip}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Table of Contents */}
        {toc.length > 0 && (
          <aside className="notes-toc" aria-label="Table of contents">
            <div className="notes-toc-title">On This Page</div>
            <div className="notes-toc-list">
              {toc.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notes-toc-link${activeId === item.id ? ' active' : ''}`}
                  onClick={() => jumpTo(item.id)}
                >
                  {item.text}
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
