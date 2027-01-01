import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Dna, Menu } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { useProgress } from './hooks/useProgress';
import { useRouter } from './hooks/useRouter';
import { BookmarksPage } from './pages/BookmarksPage';
import { ChapterWorkspacePage } from './pages/ChapterWorkspacePage';
import { DashboardPage } from './pages/DashboardPage';
import { PlannerPage } from './pages/PlannerPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { SubjectsPage } from './pages/SubjectsPage';
import type { Manifest } from './types';

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [loadError, setLoadError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { route, navigate } = useRouter();
  const {
    state,
    toggleCheck,
    setCheck,
    setLectureDone,
    toggleBookmark,
    setScratchpad,
    setExamDate,
    setDailyTarget,
    setProfileName,
    recordAccess,
    isLectureDone,
    getLectureCompletion,
    exportBackupCode,
    importBackupCode,
    resetAll,
  } = useProgress();

  useEffect(() => {
    fetch('./data/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Manifest>;
      })
      .then((data) => {
        setManifest(data);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load curriculum manifest');
      });
  }, []);

  const studioReadyCount = useMemo(() => {
    if (!manifest) return 0;
    return manifest.subjects.reduce(
      (sum, s) => sum + s.lectures.filter((l) => l.hasStudioContent).length,
      0,
    );
  }, [manifest]);

  const bookmarkCount = useMemo(
    () => Object.values(state.bookmarks).filter(Boolean).length,
    [state.bookmarks],
  );

  if (loadError) {
    return (
      <div className="page-container" style={{ paddingTop: 80 }}>
        <div className="empty-state">
          <h3>Could not load curriculum manifest</h3>
          <p>{loadError}</p>
        </div>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg-main)',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            className="brand-emblem"
            style={{ width: 48, height: 48, margin: '0 auto 14px', borderRadius: 13 }}
          >
            <Dna size={24} />
          </div>
          <div className="brand-title" style={{ letterSpacing: '0.12em' }}>
            BIOPREP
          </div>
          <p className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
            Loading academic library…
          </p>
        </div>
      </div>
    );
  }

  const effectiveExamDate = state.examDate || manifest.examDate;

  return (
    <ErrorBoundary>
      <div className="app-shell">
        <Sidebar
          route={route}
          onNavigate={navigate}
          totalSubjects={manifest.totalSubjects}
          bookmarkCount={bookmarkCount}
          examDate={effectiveExamDate}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="main-area">
          {/* Mobile Header */}
          <header className="mobile-topbar">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>

            <button
              type="button"
              className="brand-mark-btn"
              onClick={() => navigate({ page: 'dashboard' })}
            >
              <span className="brand-title" style={{ fontSize: 17 }}>
                BIOPREP
              </span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => navigate({ page: 'subjects' })}
              aria-label="Open Subject Library"
              title="Subjects"
            >
              <BookOpen size={17} />
            </button>
          </header>

          <main className="page-container">
            {route.page === 'dashboard' && (
              <DashboardPage
                manifest={manifest}
                progress={state}
                isLectureDone={isLectureDone}
                onNavigate={navigate}
              />
            )}

            {route.page === 'subjects' && (
              <SubjectsPage
                manifest={manifest}
                isLectureDone={isLectureDone}
                onNavigate={navigate}
              />
            )}

            {route.page === 'subject' && (
              <SubjectDetailPage
                manifest={manifest}
                subjectSlug={route.subjectSlug}
                progress={state}
                isLectureDone={isLectureDone}
                getLectureCompletion={getLectureCompletion}
                onToggleBookmark={toggleBookmark}
                onNavigate={navigate}
              />
            )}

            {route.page === 'chapter' && (
              <ChapterWorkspacePage
                manifest={manifest}
                subjectSlug={route.subjectSlug}
                chapterId={route.chapterId}
                tab={route.tab}
                progress={state}
                isLectureDone={isLectureDone}
                onSetCheck={setCheck}
                onToggleCheck={toggleCheck}
                onSetLectureDone={setLectureDone}
                onToggleBookmark={toggleBookmark}
                onScratchpadChange={setScratchpad}
                onRecordAccess={recordAccess}
                onNavigate={navigate}
              />
            )}

            {route.page === 'bookmarks' && (
              <BookmarksPage
                manifest={manifest}
                progress={state}
                isLectureDone={isLectureDone}
                onToggleBookmark={toggleBookmark}
                onNavigate={navigate}
              />
            )}

            {route.page === 'planner' && (
              <PlannerPage
                manifest={manifest}
                progress={state}
                examDate={effectiveExamDate}
                onChangeExamDate={setExamDate}
                onChangeDailyTarget={setDailyTarget}
                isLectureDone={isLectureDone}
                onNavigate={navigate}
              />
            )}

            {route.page === 'progress' && (
              <ProgressPage
                manifest={manifest}
                progress={state}
                isLectureDone={isLectureDone}
                onNavigate={navigate}
              />
            )}

            {route.page === 'settings' && (
              <SettingsPage
                manifest={manifest}
                studioReadyCount={studioReadyCount}
                examDate={effectiveExamDate}
                dailyTarget={state.dailyTarget || 2}
                onChangeExamDate={setExamDate}
                onChangeDailyTarget={setDailyTarget}
                onExportCode={exportBackupCode}
                onImportCode={importBackupCode}
                onReset={resetAll}
              />
            )}

            {route.page === 'profile' && (
              <ProfilePage
                manifest={manifest}
                progress={state}
                isLectureDone={isLectureDone}
                onChangeProfileName={setProfileName}
                onNavigate={navigate}
              />
            )}
          </main>

          <footer className="site-mini-footer">
            <span>
              BIOPREP · Joint CSIR-UGC NET Life Sciences &amp; Biotechnology
            </span>
            <span>
              {manifest.totalSubjects} subjects · {manifest.totalLectures} mapped PDFs · {studioReadyCount} studios ready
            </span>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
