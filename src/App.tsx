import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, PlaySquare } from 'lucide-react';
import { BackupFooter } from './components/BackupFooter';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { LectureCard } from './components/LectureCard';
import { ChapterStudio, type StudioTab } from './components/studio/ChapterStudio';
import { taskKey, useProgress } from './hooks/useProgress';
import type { LectureRecord, Manifest } from './types';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('csir_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [loadError, setLoadError] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);

  const [activePhase, setActivePhase] = useState('ALL');
  const [activeSubject, setActiveSubject] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyStudioReady, setOnlyStudioReady] = useState(false);

  const [openCards, setOpenCards] = useState<Record<string, boolean>>({});
  const [studioTarget, setStudioTarget] = useState<{
    lecture: LectureRecord;
    subjectName: string;
    tab: StudioTab;
  } | null>(null);

  const {
    state,
    toggleCheck,
    setCheck,
    toggleBookmark,
    setScratchpad,
    setExamDate,
    isLectureDone,
    exportBackupCode,
    importBackupCode,
    resetAll,
  } = useProgress();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('csir_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    fetch('./data/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Manifest>;
      })
      .then((data) => {
        setManifest(data);
        // Open the first studio-ready lecture by default (or very first lecture)
        const firstStudio = data.subjects
          .flatMap((s) => s.lectures)
          .find((l) => l.hasStudioContent);
        const initial = firstStudio || data.subjects[0]?.lectures[0];
        if (initial) {
          setOpenCards({ [initial.id]: true });
        }
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load curriculum');
      });
  }, []);

  const allLectures = useMemo(() => {
    if (!manifest) return [];
    return manifest.subjects.flatMap((s) =>
      s.lectures.map((lec) => ({ lecture: lec, subjectName: s.name, subjectSlug: s.slug })),
    );
  }, [manifest]);

  const stats = useMemo(() => {
    let lecturesDone = 0;
    let videosDone = 0;
    let notesDone = 0;
    let estMinutes = 0;
    let studioReadyCount = 0;

    for (const { lecture } of allLectures) {
      if (lecture.hasStudioContent) studioReadyCount += 1;
      const done = isLectureDone(lecture);
      if (done) lecturesDone += 1;
      const v = Boolean(state.checks[taskKey(lecture.id, 'video')]);
      const n = Boolean(state.checks[taskKey(lecture.id, 'notes')]);
      const m = Boolean(state.checks[taskKey(lecture.id, 'mindmap')]);
      const inf = Boolean(state.checks[taskKey(lecture.id, 'infographic')]);
      if (v) {
        videosDone += 1;
        estMinutes += Math.round(lecture.estMinutes * 0.55);
      }
      if (n) {
        notesDone += 1;
        estMinutes += Math.round(lecture.estMinutes * 0.3);
      }
      if (m) estMinutes += 10;
      if (inf) estMinutes += 10;
    }

    return {
      lecturesDone,
      videosDone,
      notesDone,
      estHours: Math.round((estMinutes / 60) * 10) / 10,
      studioReadyCount,
    };
  }, [allLectures, isLectureDone, state.checks]);

  const filteredSubjects = useMemo(() => {
    if (!manifest) return [];
    const q = searchQuery.trim().toLowerCase();

    return manifest.subjects
      .filter((s) => activePhase === 'ALL' || s.phase === activePhase)
      .filter((s) => activeSubject === 'ALL' || s.slug === activeSubject)
      .map((s) => {
        const lectures = s.lectures.filter((l) => {
          if (hideDone && isLectureDone(l)) return false;
          if (onlyBookmarked && !state.bookmarks[l.id]) return false;
          if (onlyStudioReady && !l.hasStudioContent) return false;
          if (q) {
            const hay = `${s.name} ${s.subtitle} ${l.title} ${l.topicSummary} ${l.originalFilename}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...s, filteredLectures: lectures };
      })
      .filter((s) => s.filteredLectures.length > 0);
  }, [
    manifest,
    activePhase,
    activeSubject,
    searchQuery,
    hideDone,
    onlyBookmarked,
    onlyStudioReady,
    isLectureDone,
    state.bookmarks,
  ]);

  const handleJumpToCurrent = () => {
    const next = allLectures.find(({ lecture }) => !isLectureDone(lecture));
    if (!next) return;
    setActivePhase('ALL');
    setActiveSubject('ALL');
    setSearchQuery('');
    setHideDone(false);
    setOnlyBookmarked(false);
    setOnlyStudioReady(false);
    setOpenCards((prev) => ({ ...prev, [next.lecture.id]: true }));
    window.setTimeout(() => {
      const el = document.getElementById(`lec-${next.lecture.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  // Studio prev/next navigation strictly across studio-ready lectures in order
  const studioList = useMemo(
    () => allLectures.filter((x) => x.lecture.hasStudioContent),
    [allLectures],
  );

  const studioIdx = studioTarget
    ? studioList.findIndex((x) => x.lecture.id === studioTarget.lecture.id)
    : -1;

  if (loadError) {
    return (
      <div className="wrap" style={{ paddingTop: 60 }}>
        <h2>Could not load curriculum manifest</h2>
        <p style={{ color: 'var(--rose)' }}>{loadError}</p>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="wrap" style={{ paddingTop: 60, color: 'var(--muted)' }}>
        Loading CSIR UGC NET · LS-BT Study Portal…
      </div>
    );
  }

  const effectiveExamDate = state.examDate || manifest.examDate;

  return (
    <>
      <Header
        manifest={manifest}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onJumpToCurrent={handleJumpToCurrent}
        lecturesDone={stats.lecturesDone}
        videosDone={stats.videosDone}
        notesDone={stats.notesDone}
        estHours={stats.estHours}
        studioReadyCount={stats.studioReadyCount}
        examDate={effectiveExamDate}
      />

      <FilterBar
        phases={manifest.phases}
        activePhase={activePhase}
        onSelectPhase={(p) => {
          setActivePhase(p);
          setActiveSubject('ALL');
        }}
        subjects={manifest.subjects}
        activeSubject={activeSubject}
        onSelectSubject={setActiveSubject}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        hideDone={hideDone}
        onToggleHideDone={() => setHideDone((v) => !v)}
        onlyBookmarked={onlyBookmarked}
        onToggleBookmarked={() => setOnlyBookmarked((v) => !v)}
        onlyStudioReady={onlyStudioReady}
        onToggleStudioReady={() => setOnlyStudioReady((v) => !v)}
      />

      <main className="curriculum">
        <div className="wrap">
          {filteredSubjects.length === 0 ? (
            <div className="empty-state">
              <p style={{ margin: '0 0 10px', fontWeight: 600, color: 'var(--ink)' }}>
                No lectures match those filters.
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setActivePhase('ALL');
                  setActiveSubject('ALL');
                  setSearchQuery('');
                  setHideDone(false);
                  setOnlyBookmarked(false);
                  setOnlyStudioReady(false);
                }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            filteredSubjects.map((subj) => {
              const subjDoneCount = subj.lectures.filter((l) => isLectureDone(l)).length;
              const subjStudioCount = subj.lectures.filter((l) => l.hasStudioContent).length;

              return (
                <section className="subject-section" key={subj.slug} id={`subj-${subj.slug}`}>
                  <div className="phase-head">
                    <h2>{subj.name}</h2>
                    <span className="phase-badge">{subj.phase.replace(/^Phase \d+ · /, '')}</span>
                    {subjStudioCount > 0 && (
                      <span className="phase-badge ready">
                        {subjStudioCount}/{subj.lectureCount} Studio
                      </span>
                    )}
                    <span className="rule" />
                    <span className="cnt">
                      {subjDoneCount}/{subj.lectureCount} done
                    </span>
                  </div>
                  <div className="subject-sub">
                    <span>{subj.subtitle}</span>
                    {subj.playlistUrl && (
                      <a
                        href={subj.playlistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="subject-playlist-link"
                      >
                        <PlaySquare size={12} />
                        YouTube playlist
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  {subj.filteredLectures.map((lec) => (
                    <LectureCard
                      key={lec.id}
                      lecture={lec}
                      subjectName={subj.name}
                      isOpen={Boolean(openCards[lec.id])}
                      onToggleOpen={(id, open) =>
                        setOpenCards((prev) => ({
                          ...prev,
                          [id]: open,
                        }))
                      }
                      checks={state.checks}
                      isBookmarked={Boolean(state.bookmarks[lec.id])}
                      onToggleCheck={toggleCheck}
                      onToggleBookmark={toggleBookmark}
                      onOpenStudio={(lecture, subjectName, tab = 'notes') =>
                        setStudioTarget({ lecture, subjectName, tab })
                      }
                    />
                  ))}
                </section>
              );
            })
          )}
        </div>
      </main>

      <BackupFooter
        manifest={manifest}
        studioReadyCount={stats.studioReadyCount}
        examDate={effectiveExamDate}
        onChangeExamDate={setExamDate}
        onExportCode={exportBackupCode}
        onImportCode={importBackupCode}
        onReset={resetAll}
      />

      {studioTarget && (
        <ChapterStudio
          lecture={studioTarget.lecture}
          subjectName={studioTarget.subjectName}
          initialTab={studioTarget.tab}
          theme={theme}
          checks={state.checks}
          scratchpad={state.scratchpads[studioTarget.lecture.id] || ''}
          onScratchpadChange={(txt) => setScratchpad(studioTarget.lecture.id, txt)}
          onSetCheck={setCheck}
          onClose={() => setStudioTarget(null)}
          onPrev={
            studioIdx > 0
              ? () => {
                  const prev = studioList[studioIdx - 1];
                  setStudioTarget({ lecture: prev.lecture, subjectName: prev.subjectName, tab: studioTarget.tab });
                }
              : undefined
          }
          onNext={
            studioIdx >= 0 && studioIdx < studioList.length - 1
              ? () => {
                  const next = studioList[studioIdx + 1];
                  setStudioTarget({ lecture: next.lecture, subjectName: next.subjectName, tab: studioTarget.tab });
                }
              : undefined
          }
          prevLabel={studioIdx > 0 ? `Lec ${studioList[studioIdx - 1].lecture.code}` : undefined}
          nextLabel={
            studioIdx >= 0 && studioIdx < studioList.length - 1
              ? `Lec ${studioList[studioIdx + 1].lecture.code}`
              : undefined
          }
        />
      )}
    </>
  );
}

export default App;
