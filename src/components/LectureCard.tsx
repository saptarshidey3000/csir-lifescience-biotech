import { BookOpen, Bookmark, ExternalLink, FileText, Network, PlayCircle, Sparkles } from 'lucide-react';
import { getLectureTaskList, taskKey } from '../hooks/useProgress';
import type { LectureRecord, ProgressTaskKey } from '../types';

interface LectureCardProps {
  lecture: LectureRecord;
  subjectName: string;
  isOpen: boolean;
  onToggleOpen: (id: string, open: boolean) => void;
  checks: Record<string, boolean>;
  isBookmarked: boolean;
  onToggleCheck: (lectureId: string, task: ProgressTaskKey) => void;
  onToggleBookmark: (lectureId: string) => void;
  onOpenStudio: (lecture: LectureRecord, subjectName: string, tab?: 'notes' | 'mindmap' | 'infographic' | 'video') => void;
}

export function LectureCard({
  lecture,
  subjectName,
  isOpen,
  onToggleOpen,
  checks,
  isBookmarked,
  onToggleCheck,
  onToggleBookmark,
  onOpenStudio,
}: LectureCardProps) {
  const tasks = getLectureTaskList(lecture);
  const doneCount = tasks.filter((t) => Boolean(checks[taskKey(lecture.id, t)])).length;
  const isDone = doneCount === tasks.length;
  const pct = Math.round((doneCount / tasks.length) * 100);

  const metaParts: string[] = [];
  metaParts.push(lecture.youtubeUrl ? '1 video' : 'Playlist pending');
  metaParts.push(lecture.hasStudioContent ? 'Notes · Mindmap · Infographic' : 'PDF notes');
  metaParts.push(`${doneCount}/${tasks.length}`);

  return (
    <details
      id={`lec-${lecture.id}`}
      className="day"
      open={isOpen}
      data-done={isDone ? '1' : '0'}
      onToggle={(e) => {
        const el = e.currentTarget;
        if (el.open !== isOpen) {
          onToggleOpen(lecture.id, el.open);
        }
      }}
    >
      <summary>
        <div className="dnum">{lecture.code}</div>
        <div className="dtop">
          <div className="t-row">
            <span className="t">{lecture.title}</span>
            {lecture.hasStudioContent ? (
              <span className="studio-pill">Studio Ready</span>
            ) : (
              <span className="pending-pill">PDF Linked</span>
            )}
          </div>
          <div className="m">{metaParts.join(' · ')}</div>
        </div>

        <button
          type="button"
          className={`bookmark-btn${isBookmarked ? ' active' : ''}`}
          aria-label={isBookmarked ? 'Remove from revision bookmarks' : 'Bookmark for revision'}
          title={isBookmarked ? 'Saved for revision' : 'Save for revision'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleBookmark(lecture.id);
          }}
        >
          <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>

        <div className="mini" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </div>
        <span className="caret" aria-hidden="true">
          ▶
        </span>
      </summary>

      {isOpen && (
        <div className="day-body">
          {lecture.topicSummary && (
            <p style={{ margin: '0 0 11px', fontSize: 13.5, color: 'var(--ink-soft)' }}>
              {lecture.topicSummary}
            </p>
          )}

          <p className="sec-label">Study Checklist · ~{Math.round(lecture.estMinutes / 60 * 10) / 10} hrs</p>
          <ul className="checklist">
            <li className={checks[taskKey(lecture.id, 'video')] ? 'on' : ''}>
              <input
                type="checkbox"
                checked={Boolean(checks[taskKey(lecture.id, 'video')])}
                onChange={() => onToggleCheck(lecture.id, 'video')}
                aria-label={`Mark video watched for ${lecture.title}`}
              />
              <span className="item-label">
                {lecture.youtubeUrl ? (
                  <a href={lecture.youtubeUrl} target="_blank" rel="noopener noreferrer">
                    {lecture.youtubeTitle || `Watch ${subjectName} Lecture ${lecture.code}`}
                  </a>
                ) : (
                  <span>Video lecture (share YouTube playlist to link directly)</span>
                )}
              </span>
              <span className="tag tag-vid">
                <PlayCircle size={10} style={{ verticalAlign: -1, marginRight: 3 }} />
                Video
              </span>
            </li>

            <li className={checks[taskKey(lecture.id, 'notes')] ? 'on' : ''}>
              <input
                type="checkbox"
                checked={Boolean(checks[taskKey(lecture.id, 'notes')])}
                onChange={() => onToggleCheck(lecture.id, 'notes')}
                aria-label={`Mark notes read for ${lecture.title}`}
              />
              <span className="item-label">
                {lecture.hasStudioContent ? (
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--accent-ink)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onClick={() => onOpenStudio(lecture, subjectName, 'notes')}
                  >
                    Read site-based structured notes
                  </button>
                ) : (
                  <a href={lecture.driveViewUrl} target="_blank" rel="noopener noreferrer">
                    Read class notes PDF on Google Drive
                  </a>
                )}
              </span>
              <span className={lecture.hasStudioContent ? 'tag tag-note' : 'tag tag-pdf'}>
                {lecture.hasStudioContent ? 'Notes' : 'PDF'}
              </span>
            </li>

            {lecture.hasStudioContent && (
              <>
                <li className={checks[taskKey(lecture.id, 'mindmap')] ? 'on' : ''}>
                  <input
                    type="checkbox"
                    checked={Boolean(checks[taskKey(lecture.id, 'mindmap')])}
                    onChange={() => onToggleCheck(lecture.id, 'mindmap')}
                    aria-label={`Mark mindmap reviewed for ${lecture.title}`}
                  />
                  <span className="item-label">
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--accent-ink)',
                        fontWeight: 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onClick={() => onOpenStudio(lecture, subjectName, 'mindmap')}
                    >
                      Explore interactive concept mindmap
                    </button>
                  </span>
                  <span className="tag tag-map">
                    <Network size={10} style={{ verticalAlign: -1, marginRight: 3 }} />
                    Map
                  </span>
                </li>

                <li className={checks[taskKey(lecture.id, 'infographic')] ? 'on' : ''}>
                  <input
                    type="checkbox"
                    checked={Boolean(checks[taskKey(lecture.id, 'infographic')])}
                    onChange={() => onToggleCheck(lecture.id, 'infographic')}
                    aria-label={`Mark infographic reviewed for ${lecture.title}`}
                  />
                  <span className="item-label">
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--accent-ink)',
                        fontWeight: 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onClick={() => onOpenStudio(lecture, subjectName, 'infographic')}
                    >
                      Review 1-page visual infographic cheat sheet
                    </button>
                  </span>
                  <span className="tag tag-pdf">
                    <Sparkles size={10} style={{ verticalAlign: -1, marginRight: 3 }} />
                    Sheet
                  </span>
                </li>
              </>
            )}
          </ul>

          {lecture.focusTip && (
            <div className="note-callout">
              <strong>Exam Focus · Part B &amp; C</strong>
              {lecture.focusTip}
            </div>
          )}

          <div className="card-actions">
            {lecture.hasStudioContent && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenStudio(lecture, subjectName, 'notes')}
              >
                <BookOpen size={14} />
                Open Chapter Studio →
              </button>
            )}

            <a
              href={lecture.driveViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              <FileText size={14} />
              Open PDF
              <ExternalLink size={12} />
            </a>

            <span className="pdf-meta" title={lecture.originalFilename}>
              {lecture.sizeMB.toFixed(1)} MB PDF
            </span>
          </div>
        </div>
      )}
    </details>
  );
}
