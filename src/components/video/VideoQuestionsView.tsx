import { useState } from 'react';
import { Bookmark, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type { VideoRevisionQuestion } from '../../types';

interface VideoQuestionsViewProps {
  videoId: string;
  questions: VideoRevisionQuestion[];
  bookmarks: Record<string, boolean>;
  onToggleBookmark: (videoId: string, idx: number) => void;
}

export function VideoQuestionsView({
  videoId,
  questions,
  bookmarks,
  onToggleBookmark,
}: VideoQuestionsViewProps) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [onlyIncorrect, setOnlyIncorrect] = useState(false);

  const mcqs = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => q.type === 'mcq');
  const answeredCount = mcqs.filter(({ idx }) => answers[idx] !== undefined).length;
  const correctCount = mcqs.filter(
    ({ q, idx }) => answers[idx] !== undefined && answers[idx] === q.answerIndex,
  ).length;
  const wrongIndices = new Set(
    mcqs
      .filter(({ q, idx }) => answers[idx] !== undefined && answers[idx] !== q.answerIndex)
      .map(({ idx }) => idx),
  );

  const visible = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ idx }) => !onlyIncorrect || wrongIndices.has(idx));

  return (
    <div>
      <div
        className="surface-card"
        style={{
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span className="pill pill-info">AI-Generated Practice</span>
            <span className="pill pill-warning">Not Official CSIR NET PYQs</span>
          </div>
          <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            MCQ Score: <strong style={{ color: 'var(--text-primary)' }}>{correctCount}/{mcqs.length}</strong>{' '}
            ({answeredCount} answered · {wrongIndices.size} incorrect)
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="chip"
            aria-pressed={onlyIncorrect}
            onClick={() => setOnlyIncorrect((v) => !v)}
          >
            Incorrect Only ({wrongIndices.size})
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setAnswers({});
              setRevealed({});
              setOnlyIncorrect(false);
            }}
          >
            <RotateCcw size={13} />
            Reset Quiz
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <h3>No incorrect questions to review</h3>
          <p>Switch off Incorrect Only to practice all questions.</p>
        </div>
      ) : (
        visible.map(({ q, idx }) => {
          const isBookmarked = Boolean(bookmarks[`${videoId}:q${idx}`]);
          const chosen = answers[idx];
          const isAnswered = chosen !== undefined;
          const isOpen = Boolean(revealed[idx]);

          return (
            <div key={idx} className="quiz-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="pill pill-primary" style={{ textTransform: 'uppercase' }}>
                    {q.type.replace('_', ' ')}
                  </span>
                  <span
                    className={`pill ${
                      q.difficulty === 'hard'
                        ? 'pill-error'
                        : q.difficulty === 'medium'
                          ? 'pill-warning'
                          : 'pill-success'
                    }`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {q.difficulty}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-icon-sm"
                  onClick={() => onToggleBookmark(videoId, idx)}
                  aria-label={isBookmarked ? 'Remove question bookmark' : 'Bookmark question'}
                  style={{ color: isBookmarked ? 'var(--accent)' : 'var(--text-muted)' }}
                >
                  <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>

              <p className="quiz-q">
                {idx + 1}. {q.question}
              </p>

              {q.type === 'mcq' && q.options ? (
                <>
                  <div className="quiz-opts">
                    {q.options.map((opt, oi) => {
                      let cls = 'quiz-opt';
                      if (isAnswered) {
                        if (oi === q.answerIndex) cls += ' correct';
                        else if (oi === chosen) cls += ' wrong';
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          className={cls}
                          onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oi }))}
                        >
                          <span>
                            {String.fromCharCode(65 + oi)}. {opt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && <div className="quiz-exp">{q.explanation}</div>}
                </>
              ) : (
                <div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setRevealed((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  >
                    {isOpen ? <EyeOff size={13} /> : <Eye size={13} />}
                    {isOpen ? 'Hide Answer' : 'Reveal Model Answer'}
                  </button>
                  {isOpen && (
                    <div className="quiz-exp" style={{ marginTop: 10 }}>
                      {q.modelAnswer && (
                        <p style={{ margin: '0 0 6px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {q.modelAnswer}
                        </p>
                      )}
                      <div>{q.explanation}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
