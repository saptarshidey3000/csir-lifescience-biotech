import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  FileText,
  HelpCircle,
  Lightbulb,
  NotebookPen,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ImportantTopic,
  LectureRecord,
  Manifest,
  ProgressState,
  RevisionStatus,
  Route,
  SubjectRecord,
} from '../types';

interface RevisionPageProps {
  manifest: Manifest;
  progress: ProgressState;
  isLectureDone: (lec: LectureRecord) => boolean;
  onToggleSavedChapter: (lectureId: string) => void;
  onToggleDifficultChapter: (lectureId: string) => void;
  onSetRevisionStatus: (lectureId: string, status: RevisionStatus) => void;
  onSetRevisionNote: (lectureId: string, note: string) => void;
  onAddImportantTopic: (entry: Omit<ImportantTopic, 'id' | 'createdAt'>) => void;
  onRemoveImportantTopic: (id: string) => void;
  onRemoveSavedQuestion: (id: string) => void;
  onNavigate: (route: Route) => void;
}

const STATUS_META: Record<RevisionStatus, { label: string; pillClass: string }> = {
  not_revised: { label: 'Not revised', pillClass: 'pill' },
  pending: { label: 'Revision pending', pillClass: 'pill pill-gold' },
  revised: { label: 'Revised', pillClass: 'pill pill-sage' },
};

export function RevisionPage({
  manifest,
  progress,
  isLectureDone,
  onToggleSavedChapter,
  onToggleDifficultChapter,
  onSetRevisionStatus,
  onSetRevisionNote,
  onAddImportantTopic,
  onRemoveImportantTopic,
  onRemoveSavedQuestion,
  onNavigate,
}: RevisionPageProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | RevisionStatus>('ALL');

  // Add Important Topic form state
  const [topicSubjectSlug, setTopicSubjectSlug] = useState(manifest.subjects[0]?.slug || '');
  const selectedTopicSubject = useMemo(
    () => manifest.subjects.find((s) => s.slug === topicSubjectSlug) || manifest.subjects[0],
    [manifest, topicSubjectSlug],
  );
  const [topicChapterId, setTopicChapterId] = useState(
    selectedTopicSubject?.lectures[0]?.id || '',
  );
  const [topicTitle, setTopicTitle] = useState('');
  const [topicNote, setTopicNote] = useState('');

  // Quick Revision Note editor state
  const [noteSubjectSlug, setNoteSubjectSlug] = useState(manifest.subjects[0]?.slug || '');
  const selectedNoteSubject = useMemo(
    () => manifest.subjects.find((s) => s.slug === noteSubjectSlug) || manifest.subjects[0],
    [manifest, noteSubjectSlug],
  );
  const [noteChapterId, setNoteChapterId] = useState(
    selectedNoteSubject?.lectures[0]?.id || '',
  );
  const [noteDraft, setNoteDraft] = useState('');

  const chapterLookup = useMemo(() => {
    const map = new Map<string, { subject: SubjectRecord; lecture: LectureRecord }>();
    for (const s of manifest.subjects) {
      for (const l of s.lectures) {
        map.set(l.id, { subject: s, lecture: l });
      }
    }
    return map;
  }, [manifest]);

  const savedChapters = useMemo(
    () =>
      manifest.subjects.flatMap((subject) =>
        subject.lectures
          .filter((lec) => Boolean(progress.bookmarks[lec.id]))
          .map((lecture) => ({
            subject,
            lecture,
            status: progress.revisionStatus?.[lecture.id] || 'not_revised',
          })),
      ),
    [manifest, progress.bookmarks, progress.revisionStatus],
  );

  const difficultChapters = useMemo(
    () =>
      manifest.subjects.flatMap((subject) =>
        subject.lectures
          .filter((lec) => Boolean(progress.difficultChapters?.[lec.id]))
          .map((lecture) => ({
            subject,
            lecture,
            status: progress.revisionStatus?.[lecture.id] || 'not_revised',
          })),
      ),
    [manifest, progress.difficultChapters, progress.revisionStatus],
  );

  const importantTopics = progress.importantTopics || [];
  const savedQuestions = progress.savedQuestions || [];

  const revisionNoteEntries = useMemo(() => {
    const combined = new Map<
      string,
      { subject: SubjectRecord; lecture: LectureRecord; revisionNote: string; scratchpad: string }
    >();

    for (const [chapterId, txt] of Object.entries(progress.revisionNotes || {})) {
      if (!txt?.trim()) continue;
      const found = chapterLookup.get(chapterId);
      if (found) {
        combined.set(chapterId, {
          ...found,
          revisionNote: txt.trim(),
          scratchpad: progress.scratchpads[chapterId]?.trim() || '',
        });
      }
    }

    for (const [chapterId, txt] of Object.entries(progress.scratchpads || {})) {
      if (!txt?.trim()) continue;
      if (combined.has(chapterId)) continue;
      const found = chapterLookup.get(chapterId);
      if (found) {
        combined.set(chapterId, {
          ...found,
          revisionNote: '',
          scratchpad: txt.trim(),
        });
      }
    }

    return Array.from(combined.values());
  }, [progress.revisionNotes, progress.scratchpads, chapterLookup]);

  // Combined tracked chapters for Revision Status overview
  const statusTrackedChapters = useMemo(() => {
    const ids = new Set<string>();
    for (const item of savedChapters) ids.add(item.lecture.id);
    for (const item of difficultChapters) ids.add(item.lecture.id);
    for (const [id, st] of Object.entries(progress.revisionStatus || {})) {
      if (st && st !== 'not_revised') ids.add(id);
    }
    return Array.from(ids)
      .map((id) => {
        const found = chapterLookup.get(id);
        if (!found) return null;
        return {
          ...found,
          status: (progress.revisionStatus?.[id] || 'not_revised') as RevisionStatus,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [savedChapters, difficultChapters, progress.revisionStatus, chapterLookup]);

  const statusCounts = useMemo(() => {
    let not_revised = 0;
    let pending = 0;
    let revised = 0;
    for (const item of statusTrackedChapters) {
      if (item.status === 'revised') revised += 1;
      else if (item.status === 'pending') pending += 1;
      else not_revised += 1;
    }
    return { not_revised, pending, revised };
  }, [statusTrackedChapters]);

  const filteredSavedChapters = savedChapters.filter(
    (item) => statusFilter === 'ALL' || item.status === statusFilter,
  );

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim() || !selectedTopicSubject) return;
    const targetChapter =
      selectedTopicSubject.lectures.find((l) => l.id === topicChapterId) ||
      selectedTopicSubject.lectures[0];
    if (!targetChapter) return;
    onAddImportantTopic({
      subjectSlug: selectedTopicSubject.slug,
      chapterId: targetChapter.id,
      title: topicTitle.trim(),
      note: topicNote.trim() || undefined,
    });
    setTopicTitle('');
    setTopicNote('');
  };

  const handleSaveRevisionNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteDraft.trim() || !selectedNoteSubject) return;
    const targetChapter =
      selectedNoteSubject.lectures.find((l) => l.id === noteChapterId) ||
      selectedNoteSubject.lectures[0];
    if (!targetChapter) return;
    onSetRevisionNote(targetChapter.id, noteDraft.trim());
    setNoteDraft('');
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Centralized Recall Hub</p>
          <h1 className="page-title">Revision</h1>
          <p className="section-sub">
            Track saved chapters, important concepts, difficult topics, revision notes, and saved practice
            questions — all linked straight back to their source chapter.
          </p>
        </div>
      </div>

      {/* F. REVISION STATUS SUMMARY */}
      <section className="stats-row-4" aria-label="Revision status summary">
        <div className="surface-card">
          <div className="card-kicker">Saved Chapters</div>
          <div className="metric-value gold" style={{ marginTop: 8, fontSize: 28 }}>
            {savedChapters.length}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Pinned for revision
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Not Revised</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28 }}>
            {statusCounts.not_revised}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Awaiting first pass
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Revision Pending</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28, color: 'var(--gold)' }}>
            {statusCounts.pending}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            In revision queue
          </div>
        </div>

        <div className="surface-card">
          <div className="card-kicker">Revised</div>
          <div className="metric-value" style={{ marginTop: 8, fontSize: 28, color: 'var(--sage)' }}>
            {statusCounts.revised}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Marked complete
          </div>
        </div>
      </section>

      {/* A. SAVED CHAPTERS */}
      <section style={{ marginBottom: 34 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Saved Chapters</h2>
            <p className="section-sub">
              Chapters saved from subject lists or chapter workspaces (includes all previously saved items).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['ALL', 'not_revised', 'pending', 'revised'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className="chip"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? 'All' : STATUS_META[st].label}
              </button>
            ))}
          </div>
        </div>

        {filteredSavedChapters.length === 0 ? (
          <div className="empty-state">
            <Bookmark size={26} style={{ color: 'var(--gold)' }} />
            <h3>{savedChapters.length === 0 ? 'No saved chapters yet' : 'No chapters match this status'}</h3>
            <p>
              {savedChapters.length === 0
                ? 'Save any chapter from the Subjects library or inside a chapter workspace to pin it here for revision.'
                : 'Select another revision status filter to view your saved chapters.'}
            </p>
            {savedChapters.length === 0 && (
              <button type="button" className="btn btn-gold" onClick={() => onNavigate({ page: 'subjects' })}>
                Browse Subjects <ArrowRight size={14} />
              </button>
            )}
          </div>
        ) : (
          <div className="chapter-grid">
            {filteredSavedChapters.map(({ subject, lecture, status }) => {
              const done = isLectureDone(lecture);
              return (
                <article
                  key={lecture.id}
                  className={`chapter-card${done ? ' is-complete' : ''}${lecture.hasStudioContent && !done ? ' is-studio' : ''}`}
                >
                  <div className="chapter-card-head">
                    <div className="chapter-num-badge">
                      {done ? <CheckCircle2 size={18} /> : lecture.code}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="mono" style={{ fontSize: 10.5, color: 'var(--gold)', marginBottom: 3 }}>
                        {subject.name}
                      </div>
                      <button
                        type="button"
                        className="chapter-card-title-btn"
                        onClick={() =>
                          onNavigate({
                            page: 'chapter',
                            subjectSlug: subject.slug,
                            chapterId: lecture.id,
                            tab: null,
                          })
                        }
                      >
                        <h3 className="chapter-card-title">{lecture.title}</h3>
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => onToggleSavedChapter(lecture.id)}
                      aria-label="Remove from revision"
                      title="Remove from saved chapters"
                      style={{ color: 'var(--gold)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="chapter-badges">
                    <span className="pill">
                      <FileText size={10} /> PDF Linked
                    </span>
                    {lecture.hasStudioContent && (
                      <span className="pill pill-gold">
                        <Sparkles size={10} /> Studio Ready
                      </span>
                    )}
                    <span className={STATUS_META[status].pillClass}>{STATUS_META[status].label}</span>
                  </div>

                  <div className="chapter-card-footer">
                    <select
                      className="select"
                      style={{ height: 32, width: 'auto', minWidth: 155, fontSize: 12 }}
                      value={status}
                      aria-label={`Revision status for ${lecture.title}`}
                      onChange={(e) => onSetRevisionStatus(lecture.id, e.target.value as RevisionStatus)}
                    >
                      <option value="not_revised">Not revised</option>
                      <option value="pending">Revision pending</option>
                      <option value="revised">Revised</option>
                    </select>

                    <button
                      type="button"
                      className="btn btn-sm btn-gold"
                      onClick={() =>
                        onNavigate({
                          page: 'chapter',
                          subjectSlug: subject.slug,
                          chapterId: lecture.id,
                          tab: null,
                        })
                      }
                    >
                      Open <ArrowRight size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* B. IMPORTANT TOPICS */}
      <section style={{ marginBottom: 34 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Important Topics</h2>
            <p className="section-sub">
              Pin specific concepts, pathways, or sections to revisit right before the exam.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddTopic} className="surface-card" style={{ marginBottom: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <select
              className="select"
              value={topicSubjectSlug}
              aria-label="Subject for important topic"
              onChange={(e) => {
                const slug = e.target.value;
                setTopicSubjectSlug(slug);
                const s = manifest.subjects.find((x) => x.slug === slug);
                setTopicChapterId(s?.lectures[0]?.id || '');
              }}
            >
              {manifest.subjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={topicChapterId}
              aria-label="Chapter for important topic"
              onChange={(e) => setTopicChapterId(e.target.value)}
            >
              {selectedTopicSubject?.lectures.map((l) => (
                <option key={l.id} value={l.id}>
                  Lec {l.code} · {l.title}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="input"
              placeholder="Concept / topic title (e.g. WUS–CLV3 loop)"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              aria-label="Important topic title"
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Optional short cue or page number…"
              value={topicNote}
              onChange={(e) => setTopicNote(e.target.value)}
              aria-label="Optional topic note"
            />
            <button type="submit" className="btn btn-gold" disabled={!topicTitle.trim()}>
              <Plus size={15} />
              Add Topic
            </button>
          </div>
        </form>

        {importantTopics.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 20px' }}>
            <Lightbulb size={22} style={{ color: 'var(--gold)' }} />
            <p style={{ marginTop: 8, marginBottom: 0 }}>
              No important topics pinned yet. Use the form above to bookmark high-yield concepts.
            </p>
          </div>
        ) : (
          <div className="chapter-grid">
            {importantTopics.map((topic) => {
              const found = chapterLookup.get(topic.chapterId);
              return (
                <article key={topic.id} className="surface-card" style={{ padding: 18 }}>
                  <div className="surface-card-header" style={{ marginBottom: 8 }}>
                    <span className="pill pill-gold">Important Topic</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => onRemoveImportantTopic(topic.id)}
                      aria-label="Remove important topic"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 15.5, color: 'var(--text-primary)' }}>
                    {topic.title}
                  </div>
                  {topic.note && (
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '6px 0 10px' }}>
                      {topic.note}
                    </p>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-subtle)',
                      marginTop: 10,
                    }}
                  >
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {found ? `${found.subject.name} · Lec ${found.lecture.code}` : topic.chapterId}
                    </span>
                    {found && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          onNavigate({
                            page: 'chapter',
                            subjectSlug: found.subject.slug,
                            chapterId: found.lecture.id,
                            tab: found.lecture.hasStudioContent ? 'notes' : 'pdf',
                          })
                        }
                      >
                        Open <ArrowRight size={12} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* C. DIFFICULT TOPICS */}
      <section style={{ marginBottom: 34 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Difficult Topics</h2>
            <p className="section-sub">
              Chapters marked as difficult inside a chapter workspace for extra focus and repeated review.
            </p>
          </div>
        </div>

        {difficultChapters.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 20px' }}>
            <AlertTriangle size={22} style={{ color: 'var(--terracotta)' }} />
            <p style={{ marginTop: 8, marginBottom: 0 }}>
              No chapters marked difficult yet. Open any chapter and click “Mark Difficult” in its header to
              track it here.
            </p>
          </div>
        ) : (
          <div className="chapter-grid">
            {difficultChapters.map(({ subject, lecture, status }) => (
              <article
                key={lecture.id}
                className="chapter-card"
                style={{ borderColor: 'var(--terracotta-border)' }}
              >
                <div className="chapter-card-head">
                  <div
                    className="chapter-num-badge"
                    style={{
                      background: 'var(--terracotta-soft)',
                      borderColor: 'var(--terracotta-border)',
                      color: 'var(--terracotta)',
                    }}
                  >
                    {lecture.code}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="mono" style={{ fontSize: 10.5, color: 'var(--terracotta)', marginBottom: 3 }}>
                      {subject.name}
                    </div>
                    <h3 className="chapter-card-title">{lecture.title}</h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon-sm"
                    onClick={() => onToggleDifficultChapter(lecture.id)}
                    aria-label="Remove difficult flag"
                    title="Unmark difficult"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="chapter-card-footer">
                  <span className={STATUS_META[status].pillClass}>{STATUS_META[status].label}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() =>
                      onNavigate({
                        page: 'chapter',
                        subjectSlug: subject.slug,
                        chapterId: lecture.id,
                        tab: null,
                      })
                    }
                  >
                    Review <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* D. REVISION NOTES */}
      <section style={{ marginBottom: 34 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Revision Notes</h2>
            <p className="section-sub">
              Quick chapter-linked revision summaries alongside any saved personal scratchpads.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveRevisionNote} className="surface-card" style={{ marginBottom: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <select
              className="select"
              value={noteSubjectSlug}
              aria-label="Subject for revision note"
              onChange={(e) => {
                const slug = e.target.value;
                setNoteSubjectSlug(slug);
                const s = manifest.subjects.find((x) => x.slug === slug);
                setNoteChapterId(s?.lectures[0]?.id || '');
              }}
            >
              {manifest.subjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              className="select"
              value={noteChapterId}
              aria-label="Chapter for revision note"
              onChange={(e) => setNoteChapterId(e.target.value)}
            >
              {selectedNoteSubject?.lectures.map((l) => (
                <option key={l.id} value={l.id}>
                  Lec {l.code} · {l.title}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: 240 }}
              placeholder="Write a quick revision note or formula for this chapter…"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              aria-label="Quick revision note"
            />
            <button type="submit" className="btn btn-gold" disabled={!noteDraft.trim()}>
              <Plus size={15} />
              Save Note
            </button>
          </div>
        </form>

        {revisionNoteEntries.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 20px' }}>
            <NotebookPen size={22} style={{ color: 'var(--teal)' }} />
            <p style={{ marginTop: 8, marginBottom: 0 }}>
              No revision notes yet. Save a quick note above or write inside any chapter’s Personal Scratchpad.
            </p>
          </div>
        ) : (
          <div className="chapter-grid">
            {revisionNoteEntries.map(({ subject, lecture, revisionNote, scratchpad }) => (
              <div key={lecture.id} className="surface-card">
                <div className="surface-card-header">
                  <span className="pill pill-teal">
                    {subject.name} · Lec {lecture.code}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {revisionNote && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon-sm"
                        onClick={() => onSetRevisionNote(lecture.id, '')}
                        aria-label="Delete revision note"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        onNavigate({
                          page: 'chapter',
                          subjectSlug: subject.slug,
                          chapterId: lecture.id,
                          tab: 'scratchpad',
                        })
                      }
                    >
                      Open <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 6, color: 'var(--text-primary)' }}>
                  {lecture.title}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    whiteSpace: 'pre-wrap',
                    display: '-webkit-box',
                    WebkitLineClamp: 4,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {revisionNote || scratchpad}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* E. SAVED QUESTIONS */}
      <section>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Saved Questions</h2>
            <p className="section-sub">
              Practice questions starred inside chapter quizzes for focused re-testing.
            </p>
          </div>
        </div>

        {savedQuestions.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 20px' }}>
            <HelpCircle size={22} style={{ color: 'var(--lavender)' }} />
            <p style={{ marginTop: 8, marginBottom: 0 }}>
              No saved questions yet. Click “Save Question” on any practice question inside a studio chapter’s
              quiz to pin it here.
            </p>
          </div>
        ) : (
          <div className="progress-row-list">
            {savedQuestions.map((sq) => {
              const found = chapterLookup.get(sq.chapterId);
              return (
                <div
                  key={sq.id}
                  className="surface-card"
                  style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className={`pill ${sq.part === 'C' ? 'pill-terracotta' : 'pill-teal'}`}>
                        Part {sq.part}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {found ? `${found.subject.name} · Lec ${found.lecture.code}` : sq.chapterId}
                      </span>
                    </div>
                    <div style={{ fontSize: 14.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                      {sq.question}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {found && (
                      <button
                        type="button"
                        className="btn btn-sm btn-gold"
                        onClick={() =>
                          onNavigate({
                            page: 'chapter',
                            subjectSlug: found.subject.slug,
                            chapterId: found.lecture.id,
                            tab: 'quiz',
                          })
                        }
                      >
                        Practice <ArrowRight size={12} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => onRemoveSavedQuestion(sq.id)}
                      aria-label="Remove saved question"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
