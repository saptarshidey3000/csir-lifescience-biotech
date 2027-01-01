import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lightbulb, Printer } from 'lucide-react';
import type { ChapterContent } from '../../types';

interface InfographicViewProps {
  chapter: ChapterContent;
  isReviewed: boolean;
  onMarkReviewed: () => void;
}

export function InfographicView({ chapter, isReviewed, onMarkReviewed }: InfographicViewProps) {
  const { infographic, recallQuiz } = chapter;
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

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
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          1-page visual summary &amp; quick recall sheet designed for rapid pre-exam revision.
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={13} />
            Print sheet
          </button>
          <button
            type="button"
            className={`btn${isReviewed ? '' : ' btn-primary'}`}
            onClick={onMarkReviewed}
          >
            <CheckCircle2 size={14} />
            {isReviewed ? 'Sheet reviewed' : 'Mark reviewed'}
          </button>
        </div>
      </div>

      <div className="infographic-sheet">
        <div className="info-hero">
          <span className="weight-pill">{infographic.examWeight}</span>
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
          <div className="info-flow-box">
            <h4>{infographic.flowTitle || 'Key Pathway / Sequence'}</h4>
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
          <div className="info-flow-box">
            <h4>{infographic.comparison.title}</h4>
            <div className="md-prose" style={{ fontSize: 13 }}>
              <table style={{ margin: 0 }}>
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
              <Lightbulb size={11} style={{ verticalAlign: -2, marginRight: 4 }} />
              {infographic.mnemonic.title}
            </div>
            <div className="mn-formula">{infographic.mnemonic.formula}</div>
            <div className="mn-desc">{infographic.mnemonic.meaning}</div>
          </div>
        )}

        {infographic.examTraps.length > 0 && (
          <div className="info-traps">
            <h4>
              <AlertTriangle size={12} style={{ verticalAlign: -2, marginRight: 5 }} />
              Common CSIR-NET Traps to Watch
            </h4>
            <ul>
              {infographic.examTraps.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {recallQuiz && recallQuiz.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{ fontFamily: 'var(--display)', fontSize: 18, margin: '0 0 12px' }}>
            Quick Active-Recall Check (Part B &amp; C Style)
          </h3>
          {recallQuiz.map((q, qi) => {
            const chosen = selectedAnswers[qi];
            const answered = chosen !== undefined;
            return (
              <div className="quiz-card" key={qi}>
                <span
                  className={q.part === 'C' ? 'tag tag-pdf' : 'tag tag-map'}
                  style={{ marginLeft: 0 }}
                >
                  Part {q.part} · {q.part === 'C' ? '4 marks' : '2 marks'}
                </span>
                <p className="quiz-q">
                  {qi + 1}. {q.question}
                </p>
                <div className="quiz-opts">
                  {q.options.map((opt, oi) => {
                    let cls = 'quiz-opt';
                    if (answered) {
                      if (oi === q.answerIndex) cls += ' correct';
                      else if (oi === chosen) cls += ' wrong';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        className={cls}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [qi]: oi,
                          }))
                        }
                      >
                        {String.fromCharCode(65 + oi)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {answered && <div className="quiz-exp">{q.explanation}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
