import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Printer } from 'lucide-react';
import 'katex/dist/katex.min.css';

interface VideoNotesViewProps {
  title: string;
  markdown: string;
  transcriptLanguage?: string;
}

interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function VideoNotesView({ title, markdown, transcriptLanguage }: VideoNotesViewProps) {
  const [readPct, setReadPct] = useState(0);
  const articleRef = useRef<HTMLDivElement | null>(null);

  const headings = useMemo<TocHeading[]>(() => {
    const lines = markdown.split('\n');
    const list: TocHeading[] = [];
    for (const line of lines) {
      const m2 = line.match(/^##\s+(.+)$/);
      if (m2) {
        const text = m2[1].trim();
        list.push({ id: slugifyHeading(text), text, level: 2 });
        continue;
      }
      const m3 = line.match(/^###\s+(.+)$/);
      if (m3) {
        const text = m3[1].trim();
        list.push({ id: slugifyHeading(text), text, level: 3 });
      }
    }
    return list;
  }, [markdown]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.5);
      const passed = Math.max(0, -rect.top + window.innerHeight * 0.25);
      setReadPct(Math.min(100, Math.round((passed / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [markdown]);

  return (
    <div>
      <div className="notes-toolbar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="pill pill-primary">Lecture-Derived Digital Notes</span>
          {transcriptLanguage && <span className="pill">{transcriptLanguage} source</span>}
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Reading progress: {readPct}%
          </span>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => window.print()}>
          <Printer size={13} />
          Print / Save PDF
        </button>
      </div>

      <div className="progress-track" style={{ marginBottom: 16 }}>
        <div className="progress-fill" style={{ width: `${readPct}%` }} />
      </div>

      <div ref={articleRef}>
        {headings.length > 0 && (
          <nav className="vstudio-inline-toc no-print" aria-label="On this page">
            <span className="notes-toc-title" style={{ margin: 0, flexShrink: 0 }}>
              Jump to:
            </span>
            <div className="vstudio-inline-toc-links">
              {headings
                .filter((h) => h.level === 2)
                .map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className="chip"
                    style={{ height: 28, fontSize: 11.5, padding: '0 10px' }}
                    onClick={() => {
                      const target = document.getElementById(h.id);
                      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    {h.text}
                  </button>
                ))}
            </div>
          </nav>
        )}

        <article className="notes-paper" style={{ padding: '28px 30px' }}>
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Website Study Notes · {title}
          </div>
          <div className="md-prose" style={{ maxWidth: '100%' }}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                h2: ({ children }) => {
                  const text = String(children);
                  return <h2 id={slugifyHeading(text)}>{children}</h2>;
                },
                h3: ({ children }) => {
                  const text = String(children);
                  return <h3 id={slugifyHeading(text)}>{children}</h3>;
                },
                table: ({ children }) => (
                  <div className="table-scroll">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        </article>
      </div>
    </div>
  );
}
