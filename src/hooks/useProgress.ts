import { useCallback, useEffect, useState } from 'react';
import type {
  LectureRecord,
  ProgressState,
  ProgressTaskKey,
  RecentAccessEntry,
  WorkspaceResourceTab,
} from '../types';

const STORAGE_KEY = 'csir_lsbt_progress_v1';

const DEFAULT_STATE: ProgressState = {
  checks: {},
  bookmarks: {},
  scratchpads: {},
};

export function taskKey(lectureId: string, task: ProgressTaskKey): string {
  return `${lectureId}:${task}`;
}

export function getLectureTaskList(lec: LectureRecord): ProgressTaskKey[] {
  if (lec.hasStudioContent) {
    return ['video', 'notes', 'mindmap', 'infographic'];
  }
  return ['video', 'notes'];
}

function normalizeState(parsed: Partial<ProgressState>): ProgressState {
  return {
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
