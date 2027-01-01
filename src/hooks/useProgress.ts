import { useCallback, useEffect, useState } from 'react';
import type {
  ImportantTopic,
  LectureRecord,
  ProgressState,
  ProgressTaskKey,
  RecentAccessEntry,
  RevisionStatus,
  SavedQuestion,
  UploadedTranscriptRecord,
  WatchStatus,
  WorkspaceResourceTab,
} from '../types';

const STORAGE_KEY = 'csir_lsbt_progress_v1';

const DEFAULT_USER_ID = 'local-scholar';

const DEFAULT_STATE: ProgressState = {
  userId: DEFAULT_USER_ID,
  checks: {},
  bookmarks: {},
  scratchpads: {},
  revisionStatus: {},
  difficultChapters: {},
  importantTopics: [],
  revisionNotes: {},
  savedQuestions: [],
  playlistProgress: {},
  videoCompletions: {},
  videoScratchpads: {},
  videoQuestionBookmarks: {},
  uploadedTranscripts: {},
};

export function videoCompletionKey(userId: string, playlistId: string, videoId: string): string {
  return `${userId}:${playlistId}:${videoId}`;
}

export function taskKey(lectureId: string, task: ProgressTaskKey): string {
  return `${lectureId}:${task}`;
}

export function getLectureTaskList(lec: LectureRecord): ProgressTaskKey[] {
  if (lec.hasStudioContent) {
    return ['notes', 'mindmap', 'infographic'];
  }
  return ['notes'];
}

function normalizeState(parsed: Partial<ProgressState>): ProgressState {
  return {
    userId: typeof parsed.userId === 'string' && parsed.userId.trim() ? parsed.userId : DEFAULT_USER_ID,
    checks: parsed.checks && typeof parsed.checks === 'object' ? parsed.checks : {},
    bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
    scratchpads: parsed.scratchpads && typeof parsed.scratchpads === 'object' ? parsed.scratchpads : {},
    examDate: typeof parsed.examDate === 'string' ? parsed.examDate : undefined,
    dailyTarget:
      typeof parsed.dailyTarget === 'number' && parsed.dailyTarget >= 1 && parsed.dailyTarget <= 12
        ? parsed.dailyTarget
        : 2,
    profileName: typeof parsed.profileName === 'string' ? parsed.profileName : 'Research Scholar',
    lastAccessed:
      parsed.lastAccessed &&
      typeof parsed.lastAccessed.chapterId === 'string' &&
      typeof parsed.lastAccessed.subjectSlug === 'string'
        ? parsed.lastAccessed
        : undefined,
    recentHistory: Array.isArray(parsed.recentHistory)
      ? parsed.recentHistory.filter(
          (x): x is RecentAccessEntry =>
            Boolean(x) && typeof x.chapterId === 'string' && typeof x.subjectSlug === 'string',
        )
      : undefined,
    revisionStatus:
      parsed.revisionStatus && typeof parsed.revisionStatus === 'object' ? parsed.revisionStatus : {},
    difficultChapters:
      parsed.difficultChapters && typeof parsed.difficultChapters === 'object'
        ? parsed.difficultChapters
        : {},
    importantTopics: Array.isArray(parsed.importantTopics)
      ? parsed.importantTopics.filter(
          (t): t is ImportantTopic =>
            Boolean(t) && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.chapterId === 'string',
        )
      : [],
    revisionNotes:
      parsed.revisionNotes && typeof parsed.revisionNotes === 'object' ? parsed.revisionNotes : {},
    savedQuestions: Array.isArray(parsed.savedQuestions)
      ? parsed.savedQuestions.filter(
          (q): q is SavedQuestion =>
            Boolean(q) && typeof q.id === 'string' && typeof q.chapterId === 'string' && typeof q.question === 'string',
        )
      : [],
    playlistProgress:
      parsed.playlistProgress && typeof parsed.playlistProgress === 'object'
        ? parsed.playlistProgress
        : {},
    videoCompletions:
      parsed.videoCompletions && typeof parsed.videoCompletions === 'object'
        ? parsed.videoCompletions
        : {},
    videoScratchpads:
      parsed.videoScratchpads && typeof parsed.videoScratchpads === 'object'
        ? parsed.videoScratchpads
        : {},
    videoQuestionBookmarks:
      parsed.videoQuestionBookmarks && typeof parsed.videoQuestionBookmarks === 'object'
        ? parsed.videoQuestionBookmarks
        : {},
    uploadedTranscripts:
      parsed.uploadedTranscripts && typeof parsed.uploadedTranscripts === 'object'
        ? parsed.uploadedTranscripts
        : {},
  };
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return normalizeState(DEFAULT_STATE);
      return normalizeState(JSON.parse(raw) as Partial<ProgressState>);
    } catch {
      return normalizeState(DEFAULT_STATE);
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [state]);

  const toggleCheck = useCallback((lectureId: string, task: ProgressTaskKey) => {
    const k = taskKey(lectureId, task);
    setState((prev) => ({
      ...prev,
      checks: {
        ...prev.checks,
        [k]: !prev.checks[k],
      },
    }));
  }, []);

  const setCheck = useCallback((lectureId: string, task: ProgressTaskKey, value: boolean) => {
    const k = taskKey(lectureId, task);
    setState((prev) => ({
      ...prev,
      checks: {
        ...prev.checks,
        [k]: value,
      },
    }));
  }, []);

  const setLectureDone = useCallback((lec: LectureRecord, done: boolean) => {
    const tasks = getLectureTaskList(lec);
    setState((prev) => {
      const nextChecks = { ...prev.checks };
      for (const t of tasks) {
        nextChecks[taskKey(lec.id, t)] = done;
      }
      return { ...prev, checks: nextChecks };
    });
  }, []);

  const toggleBookmark = useCallback((lectureId: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: {
        ...prev.bookmarks,
        [lectureId]: !prev.bookmarks[lectureId],
      },
    }));
  }, []);

  const toggleDifficult = useCallback((lectureId: string) => {
    setState((prev) => {
      const current = prev.difficultChapters || {};
      return {
        ...prev,
        difficultChapters: {
          ...current,
          [lectureId]: !current[lectureId],
        },
      };
    });
  }, []);

  const setRevisionStatus = useCallback((lectureId: string, status: RevisionStatus) => {
    setState((prev) => ({
      ...prev,
      revisionStatus: {
        ...(prev.revisionStatus || {}),
        [lectureId]: status,
      },
    }));
  }, []);

  const setRevisionNote = useCallback((lectureId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      revisionNotes: {
        ...(prev.revisionNotes || {}),
        [lectureId]: note,
      },
    }));
  }, []);

  const addImportantTopic = useCallback(
    (entry: Omit<ImportantTopic, 'id' | 'createdAt'>) => {
      const topic: ImportantTopic = {
        ...entry,
        id: `topic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        importantTopics: [topic, ...(prev.importantTopics || [])],
      }));
    },
    [],
  );

  const removeImportantTopic = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      importantTopics: (prev.importantTopics || []).filter((t) => t.id !== id),
    }));
  }, []);

  const toggleSavedQuestion = useCallback(
    (entry: Omit<SavedQuestion, 'id' | 'addedAt'>) => {
      const qid = `${entry.chapterId}:q${entry.questionIndex}`;
      setState((prev) => {
        const list = prev.savedQuestions || [];
        const exists = list.some((q) => q.id === qid);
        return {
          ...prev,
          savedQuestions: exists
            ? list.filter((q) => q.id !== qid)
            : [{ ...entry, id: qid, addedAt: new Date().toISOString() }, ...list],
        };
      });
    },
    [],
  );

  const removeSavedQuestion = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedQuestions: (prev.savedQuestions || []).filter((q) => q.id !== id),
    }));
  }, []);

  const setPlaylistProgress = useCallback((playlistId: string, status: WatchStatus) => {
    setState((prev) => ({
      ...prev,
      playlistProgress: {
        ...(prev.playlistProgress || {}),
        [playlistId]: status,
      },
    }));
  }, []);

  const toggleVideoComplete = useCallback((playlistId: string, videoId: string) => {
    setState((prev) => {
      const uid = prev.userId || DEFAULT_USER_ID;
      const key = videoCompletionKey(uid, playlistId, videoId);
      const current = prev.videoCompletions || {};
      const next = { ...current };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = true;
      }
      return {
        ...prev,
        videoCompletions: next,
      };
    });
  }, []);

  const isVideoComplete = useCallback(
    (playlistId: string, videoId: string): boolean => {
      const uid = state.userId || DEFAULT_USER_ID;
      return Boolean(state.videoCompletions?.[videoCompletionKey(uid, playlistId, videoId)]);
    },
    [state.userId, state.videoCompletions],
  );

  const setVideoScratchpad = useCallback((videoId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      videoScratchpads: {
        ...(prev.videoScratchpads || {}),
        [videoId]: text,
      },
    }));
  }, []);

  const toggleVideoQuestionBookmark = useCallback((videoId: string, questionIndex: number) => {
    const key = `${videoId}:q${questionIndex}`;
    setState((prev) => ({
      ...prev,
      videoQuestionBookmarks: {
        ...(prev.videoQuestionBookmarks || {}),
        [key]: !prev.videoQuestionBookmarks?.[key],
      },
    }));
  }, []);

  const saveUploadedTranscript = useCallback((record: UploadedTranscriptRecord) => {
    setState((prev) => ({
      ...prev,
      uploadedTranscripts: {
        ...(prev.uploadedTranscripts || {}),
        [record.videoId]: record,
      },
    }));
  }, []);

  const removeUploadedTranscript = useCallback((videoId: string) => {
    setState((prev) => {
      const next = { ...(prev.uploadedTranscripts || {}) };
      delete next[videoId];
      return { ...prev, uploadedTranscripts: next };
    });
  }, []);

  const setScratchpad = useCallback((lectureId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      scratchpads: {
        ...prev.scratchpads,
        [lectureId]: text,
      },
    }));
  }, []);

  const setExamDate = useCallback((dateStr: string) => {
    setState((prev) => ({ ...prev, examDate: dateStr }));
  }, []);

  const setDailyTarget = useCallback((count: number) => {
    const clamped = Math.max(1, Math.min(12, Math.round(count)));
    setState((prev) => ({ ...prev, dailyTarget: clamped }));
  }, []);

  const setProfileName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, profileName: name }));
  }, []);

  const recordAccess = useCallback(
    (subjectSlug: string, chapterId: string, resource?: WorkspaceResourceTab) => {
      setState((prev) => {
        const entry: RecentAccessEntry = {
          subjectSlug,
          chapterId,
          accessedAt: new Date().toISOString(),
          resource,
        };
        const existing = (prev.recentHistory || []).filter((x) => x.chapterId !== chapterId);
        return {
          ...prev,
          lastAccessed: entry,
          recentHistory: [entry, ...existing].slice(0, 12),
        };
      });
    },
    [],
  );

  const isLectureDone = useCallback(
    (lec: LectureRecord): boolean => {
      const tasks = getLectureTaskList(lec);
      return tasks.every((t) => Boolean(state.checks[taskKey(lec.id, t)]));
    },
    [state.checks],
  );

  const getLectureCompletion = useCallback(
    (lec: LectureRecord): { done: number; total: number; pct: number } => {
      const tasks = getLectureTaskList(lec);
      const done = tasks.filter((t) => Boolean(state.checks[taskKey(lec.id, t)])).length;
      return {
        done,
        total: tasks.length,
        pct: Math.round((done / tasks.length) * 100),
      };
    },
    [state.checks],
  );

  const exportBackupCode = useCallback((): string => {
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }, [state]);

  const importBackupCode = useCallback((code: string): boolean => {
    try {
      const trimmed = code.trim();
      if (!trimmed) return false;
      const binary = atob(trimmed);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const decoded = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(decoded) as Partial<ProgressState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState(normalizeState(parsed));
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAll = useCallback(() => {
    setState(normalizeState(DEFAULT_STATE));
  }, []);

  return {
    state,
    toggleCheck,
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
    setPlaylistProgress,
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
  };
}
