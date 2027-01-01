import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Maximize2,
  Minimize2,
  Printer,
  X,
} from 'lucide-react';
import type { ChapterContent } from '../../types';

interface InfographicViewProps {
  chapter: ChapterContent;
  isReviewed: boolean;
  onMarkReviewed: () => void;
}

export function InfographicView({ chapter, isReviewed, onMarkReviewed }: InfographicViewProps) {
  const { infographic } = chapter;
  const [isFullscreen, setIsFullscreen] = useState(false);

  return (
    <div>
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 14,
          padding: '12px 16px',
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Scientific summary poster crafted for rapid pre-exam visual recall.
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setIsFullscreen((v) => !v)}>
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            Fullscreen
          </button>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={13} />
            Print / Export
          </button>
          <button
            type="button"
            className={`btn btn-sm${isReviewed ? ' btn-sage' : ' btn-gold'}`}
            onClick={onMarkReviewed}
          >
            <CheckCircle2 size={14} />
            {isReviewed ? 'Reviewed' : 'Mark Reviewed'}
          </button>
        </div>
      </div>

      <div className={`infographic-poster${isFullscreen ? ' is-fullscreen' : ''}`}>
        {isFullscreen && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button type="button" className="btn btn-sm btn-gold" onClick={() => setIsFullscreen(false)}>
              <X size={14} />
              Exit Fullscreen
            </button>
          </div>
        )}

        <div className="info-hero">
          <span className="pill pill-gold">{infographic.examWeight}</span>
          <h3>{infographic.headline}</h3>
          <p>{infographic.tagline}</p>
        </div>

        {infographic.stats.length > 0 && (
          <div className="info-stats">
            {infographic.stats.map((st, i) => (
              <div className="info-stat" key={i}>
                <div className="big">{st.value}</div>
                <div className="lbl">{st.label}</div>
                {st.note && <div className="nt">{st.note}</div>}
              </div>
            ))}
          </div>
        )}

        {infographic.flowSteps && infographic.flowSteps.length > 0 && (
          <div className="info-panel">
            <h4>{infographic.flowTitle || 'Key Biological Pathway / Sequence'}</h4>
            <div className="flow-track">
              {infographic.flowSteps.map((s, i) => (
                <div className="flow-step" key={i}>
                  <div className="step-num">{s.step}</div>
                  <div className="step-lbl">{s.label}</div>
                  <div className="step-dt">{s.detail}</div>
                  {s.highlight && <span className="step-hl">{s.highlight}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="info-cards-grid">
          {infographic.cards.map((card, i) => (
            <div className={`info-card ${card.accent || 'sage'}`} key={i}>
              <h4>{card.title}</h4>
              <ul>
                {card.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {infographic.comparison && (
          <div className="info-panel">
            <h4>{infographic.comparison.title}</h4>
            <div className="md-prose table-scroll" style={{ maxWidth: '100%', fontSize: 13.5 }}>
              <table>
                <thead>
                  <tr>
                    {infographic.comparison.headers.map((h, i) => (
                      <th key={i}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {infographic.comparison.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) => (
                        <td key={c}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {infographic.mnemonic && (
          <div className="info-mnemonic">
            <div className="mn-tag">
              <Lightbulb size={12} />
              {infographic.mnemonic.title}
            </div>
            <div className="mn-formula">{infographic.mnemonic.formula}</div>
            <div className="mn-desc">{infographic.mnemonic.meaning}</div>
          </div>
        )}

        {infographic.examTraps.length > 0 && (
          <div className="info-traps">
            <h4>
              <AlertTriangle size={13} />
              CSIR-NET Examination Traps
            </h4>
            <ul>
              {infographic.examTraps.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
