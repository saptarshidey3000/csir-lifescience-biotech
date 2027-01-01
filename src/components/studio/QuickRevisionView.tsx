import { AlertTriangle, ArrowRight, BookOpen, Lightbulb, Network, Sparkles } from 'lucide-react';
import type { ChapterContent } from '../../types';

interface QuickRevisionViewProps {
  chapter: ChapterContent;
  onOpenNotes: () => void;
  onOpenMindmap: () => void;
  onOpenInfographic: () => void;
}

export function QuickRevisionView({
  chapter,
  onOpenNotes,
  onOpenMindmap,
  onOpenInfographic,
}: QuickRevisionViewProps) {
  return (
    <div>
      <div className="surface-card" style={{ marginBottom: 18 }}>
        <div className="surface-card-header">
          <div>
            <div className="card-kicker">Quick Revision Capsule</div>
            <h2 className="section-title" style={{ marginTop: 4 }}>
              High-Yield Pre-Exam Recap
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={onOpenNotes}>
              <BookOpen size={13} />
              Full Notes
            </button>
            <button type="button" className="btn btn-sm" onClick={onOpenMindmap}>
              <Network size={13} />
              Mind Map
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={onOpenInfographic}>
              <Sparkles size={13} />
              Poster <ArrowRight size={12} />
            </button>
          </div>
        </div>
        {chapter.focusTip && (
          <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-primary)', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--secondary)' }}>Priority Focus:</strong> {chapter.focusTip}
          </p>
        )}
      </div>

      {chapter.tldr.length > 0 && (
        <section className="tldr-box">
          <h4>Core Takeaways (2-Minute Read)</h4>
          <ul>
            {chapter.tldr.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {(chapter.partBFocus.length > 0 || chapter.partCFocus.length > 0) && (
        <section className="focus-split">
          <div className="focus-panel part-b">
            <h4>Part B Checklist</h4>
            <ul>
              {chapter.partBFocus.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
          <div className="focus-panel part-c">
            <h4>Part C Checklist</h4>
            <ul>
              {chapter.partCFocus.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {chapter.infographic.mnemonic && (
        <div className="info-mnemonic">
          <div className="mn-tag">
            <Lightbulb size={12} />
            {chapter.infographic.mnemonic.title}
          </div>
          <div className="mn-formula">{chapter.infographic.mnemonic.formula}</div>
          <div className="mn-desc">{chapter.infographic.mnemonic.meaning}</div>
        </div>
      )}

      {chapter.infographic.examTraps.length > 0 && (
        <div className="info-traps">
          <h4>
            <AlertTriangle size={13} />
            Must-Avoid Exam Traps
          </h4>
          <ul>
            {chapter.infographic.examTraps.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
