import { useState } from 'react';
import { Bookmark, CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import type { ChapterContent, SavedQuestion } from '../../types';

interface QuizViewProps {
  chapter: ChapterContent;
  savedQuestions?: SavedQuestion[];
  onToggleSaveQuestion?: (entry: Omit<SavedQuestion, 'id' | 'addedAt'>) => void;
}

export function QuizView({ chapter, savedQuestions = [], onToggleSaveQuestion }: QuizViewProps) {
  const questions = chapter.recallQuiz || [];
  const [selected, setSelected] = useState<Record<number, number>>({});

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        <HelpCircle size={26} style={{ color: 'var(--accent)' }} />
        <h3>No practice questions available</h3>
        <p>Active recall questions have not been added to this chapter JSON yet.</p>
      </div>
    );
  }

  const answeredCount = Object.keys(selected).length;
  const correctCount = questions.reduce(
    (sum, q, i) => (selected[i] === q.answerIndex ? sum + 1 : sum),
    0,
  );

  return (
    <div>
      <div
        className="surface-card"
        style={{
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className="card-kicker">Practice Questions · Part B &amp; C Style</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
            {questions.length} Chapter Practice Questions
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="pill pill-primary mono">
            Score: {correctCount} / {questions.length}
          </span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {answeredCount} answered
          </span>
          {answeredCount > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => setSelected({})}>
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>
      </div>

      {questions.map((q, qi) => {
        const chosen = selected[qi];
        const answered = chosen !== undefined;
        const isSaved = savedQuestions.some((sq) => sq.id === `${chapter.id}:q${qi}`);
        return (
          <div className="quiz-card" key={qi}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span className={`pill ${q.part === 'C' ? 'pill-warning' : 'pill-info'}`}>
                Part {q.part} · {q.part === 'C' ? '4 Marks' : '2 Marks'}
              </span>
              {onToggleSaveQuestion && (
                <button
                  type="button"
                  className={`btn btn-sm${isSaved ? ' btn-primary' : ' btn-ghost'}`}
                  onClick={() =>
                    onToggleSaveQuestion({
                      subjectSlug: chapter.subjectSlug,
                      chapterId: chapter.id,
                      questionIndex: qi,
                      question: q.question,
                      part: q.part,
                    })
                  }
                >
                  <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved for Revision' : 'Save Question'}
                </button>
              )}
            </div>
            <p className="quiz-q">
              {qi + 1}. {q.question}
            </p>
            <div className="quiz-opts">
              {q.options.map((opt, oi) => {
                let cls = 'quiz-opt';
                const isCorrectOpt = oi === q.answerIndex;
                const isWrongChosen = answered && oi === chosen && !isCorrectOpt;
                if (answered) {
                  if (isCorrectOpt) cls += ' correct';
                  else if (isWrongChosen) cls += ' wrong';
                }
                return (
                  <button
                    key={oi}
                    type="button"
                    className={cls}
                    onClick={() => setSelected((prev) => ({ ...prev, [qi]: oi }))}
                  >
                    <span>
                      <strong className="mono" style={{ marginRight: 8 }}>
                        {String.fromCharCode(65 + oi)}.
                      </strong>
                      {opt}
                    </span>
                    {answered && isCorrectOpt && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, flexShrink: 0 }}>
                        <CheckCircle2 size={15} />
                        Correct
                      </span>
                    )}
                    {isWrongChosen && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, flexShrink: 0 }}>
                        <XCircle size={15} />
                        Incorrect
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {answered && <div className="quiz-exp">{q.explanation}</div>}
          </div>
        );
      })}
    </div>
  );
}
