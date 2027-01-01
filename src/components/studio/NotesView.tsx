import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CheckCircle2, Printer } from 'lucide-react';
import type { ChapterContent } from '../../types';

interface NotesViewProps {
  chapter: ChapterContent;
  isRead: boolean;
  onMarkRead: () => void;
}

export function NotesView({ chapter, isRead, onMarkRead }: NotesViewProps) {
  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--muted)' }}>
          Source: <strong>{chapter.sourcePdf}</strong>
          {chapter.pageCount ? ` · ${chapter.pageCount} pages` : ''} · ~{chapter.readTimeMin} min read
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={13} />
            Print / PDF
          </button>
          <button
            type="button"
            className={`btn${isRead ? '' : ' btn-primary'}`}
            onClick={onMarkRead}
          >
            <CheckCircle2 size={14} />
            {isRead ? 'Notes marked read' : 'Mark notes read'}
          </button>
        </div>
      </div>

      {chapter.tldr.length > 0 && (
        <div className="tldr-box">
          <h4>2-Minute TL;DR Summary</h4>
          <ul>
            {chapter.tldr.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </div>
      )}

      {(chapter.partBFocus.length > 0 || chapter.partCFocus.length > 0) && (
        <div className="focus-split">
          <div className="focus-panel part-b">
            <h4>Part B · Factual Hooks</h4>
            <ul>
              {chapter.partBFocus.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
          <div className="focus-panel part-c">
            <h4>Part C · Analytical &amp; Experimental</h4>
            <ul>
              {chapter.partCFocus.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <article className="md-prose">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{chapter.notesMarkdown}</ReactMarkdown>
      </article>
    </div>
  );
}
