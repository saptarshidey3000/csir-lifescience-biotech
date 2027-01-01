import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Dna, Menu } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { usePlaylists } from './hooks/usePlaylists';
import { useProgress } from './hooks/useProgress';
import { useRouter } from './hooks/useRouter';
import { ChapterWorkspacePage } from './pages/ChapterWorkspacePage';
import { ProfilePage } from './pages/ProfilePage';
import { ProgressPage } from './pages/ProgressPage';
import { RevisionPage } from './pages/RevisionPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { VideoLibraryPage } from './pages/VideoLibraryPage';
import { VideoSubjectPage } from './pages/VideoSubjectPage';
import { VideoWatchPage } from './pages/VideoWatchPage';
import type { Manifest } from './types';

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [loadError, setLoadError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { route, navigate } = useRouter();
  const {
    allPlaylists,
    getVideoCount,
    getPlaylistsForSubject,
    addPlaylist,
    togglePlaylistActive,
    removeCustomPlaylist,
    exportPlaylistsJson,
  } = usePlaylists();

  const {
    state,
    setCheck,
    setLectureDone,
    toggleBookmark,
    toggleDifficult,
    setRevisionStatus,
    setRevisionNote,
    addImportantTopic,
    removeImportantTopic,
    toggleSavedQuestion,
    removeSavedQuestion,
    toggleVideoComplete,
    isVideoComplete,
    setVideoScratchpad,
    toggleVideoQuestionBookmark,
    saveUploadedTranscript,
    removeUploadedTranscript,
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

  const totalActiveVideos = useMemo(
    () =>
      allPlaylists
        .filter((p) => p.active)
        .reduce((sum, p) => sum + getVideoCount(p), 0),
    [allPlaylists, getVideoCount],
  );

  const revisionCount = useMemo(() => {
    const savedChapters = Object.values(state.bookmarks).filter(Boolean).length;
    const difficult = Object.values(state.difficultChapters || {}).filter(Boolean).length;
    const topics = (state.importantTopics || []).length;
    const questions = (state.savedQuestions || []).length;
    return savedChapters + difficult + topics + questions;
  }, [state.bookmarks, state.difficultChapters, state.importantTopics, state.savedQuestions]);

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
          background: 'var(--background)',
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
          <div className="brand-title" style={{ letterSpacing: '0.04em' }}>
            CSIR NET Preparation
          </div>
          <p className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
            Loading subject library…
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
          totalVideos={totalActiveVideos}
          revisionCount={revisionCount}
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
              onClick={() => navigate({ page: 'subjects' })}
            >
              <span className="brand-title" style={{ fontSize: 15.5, letterSpacing: '0.02em' }}>
                CSIR NET Preparation
              </span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => navigate({ page: 'subjects' })}
              aria-label="Open Subjects"
              title="Subjects"
            >
              <BookOpen size={17} />
            </button>
          </header>

          <main className="page-container">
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

            {route.page === 'videos' && (
              <VideoLibraryPage
                manifest={manifest}
                playlists={allPlaylists}
                isVideoComplete={isVideoComplete}
                onAddPlaylist={addPlaylist}
                onToggleActive={togglePlaylistActive}
                onRemoveCustom={removeCustomPlaylist}
                onExportJson={exportPlaylistsJson}
                onNavigate={navigate}
              />
            )}

            {route.page === 'video-subject' && (
              <VideoSubjectPage
                manifest={manifest}
                subjectSlug={route.subjectSlug}
                playlists={getPlaylistsForSubject(route.subjectSlug)}
                isVideoComplete={isVideoComplete}
                onNavigate={navigate}
              />
            )}

            {route.page === 'video-watch' && (
              <VideoWatchPage
                manifest={manifest}
                subjectSlug={route.subjectSlug}
                playlistId={route.playlistId}
                selectedVideoId={route.videoId}
                selectedTab={route.tab}
                playlist={allPlaylists.find((p) => p.id === route.playlistId) || null}
                videoScratchpads={state.videoScratchpads || {}}
                videoQuestionBookmarks={state.videoQuestionBookmarks || {}}
                uploadedTranscripts={state.uploadedTranscripts || {}}
                isVideoComplete={isVideoComplete}
                onToggleVideoComplete={toggleVideoComplete}
                onChangeVideoScratchpad={setVideoScratchpad}
                onToggleQuestionBookmark={toggleVideoQuestionBookmark}
                onSaveTranscript={saveUploadedTranscript}
                onRemoveTranscript={removeUploadedTranscript}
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
                onSetLectureDone={setLectureDone}
                onToggleSavedChapter={toggleBookmark}
                onToggleDifficultChapter={toggleDifficult}
                onSetRevisionStatus={setRevisionStatus}
                onToggleSaveQuestion={toggleSavedQuestion}
                onScratchpadChange={setScratchpad}
                onRecordAccess={recordAccess}
                onNavigate={navigate}
              />
            )}

            {route.page === 'revision' && (
              <RevisionPage
                manifest={manifest}
                progress={state}
                isLectureDone={isLectureDone}
                onToggleSavedChapter={toggleBookmark}
                onToggleDifficultChapter={toggleDifficult}
                onSetRevisionStatus={setRevisionStatus}
                onSetRevisionNote={setRevisionNote}
                onAddImportantTopic={addImportantTopic}
                onRemoveImportantTopic={removeImportantTopic}
                onRemoveSavedQuestion={removeSavedQuestion}
                onNavigate={navigate}
              />
            )}

            {route.page === 'progress' && (
              <ProgressPage
                manifest={manifest}
                progress={state}
                playlists={allPlaylists}
                isVideoComplete={isVideoComplete}
                isLectureDone={isLectureDone}
                onNavigate={navigate}
              />
            )}

            {route.page === 'settings' && (
              <SettingsPage
                manifest={manifest}
                studioReadyCount={studioReadyCount}
                playlists={allPlaylists}
                onAddPlaylist={addPlaylist}
                onTogglePlaylistActive={togglePlaylistActive}
                onRemoveCustomPlaylist={removeCustomPlaylist}
                onExportPlaylistsJson={exportPlaylistsJson}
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
              CSIR NET Preparation · Life Sciences &amp; Biotechnology
            </span>
            <span>
              {manifest.totalSubjects} subjects · {manifest.totalLectures} mapped PDFs · {totalActiveVideos} videos
            </span>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
