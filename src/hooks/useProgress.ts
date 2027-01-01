import { useCallback, useEffect, useState } from 'react';
import type { LectureRecord, ProgressState, ProgressTaskKey } from '../types';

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

export function useProgress() {
  const [state, setState] = useState<ProgressState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STATE;
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      return {
        checks: parsed.checks && typeof parsed.checks === 'object' ? parsed.checks : {},
        bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
        scratchpads: parsed.scratchpads && typeof parsed.scratchpads === 'object' ? parsed.scratchpads : {},
        examDate: typeof parsed.examDate === 'string' ? parsed.examDate : undefined,
      };
    } catch {
      return DEFAULT_STATE;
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

  const isLectureDone = useCallback(
    (lec: LectureRecord): boolean => {
      const tasks = getLectureTaskList(lec);
      return tasks.every((t) => Boolean(state.checks[taskKey(lec.id, t)]));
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
      setState({
        checks: parsed.checks && typeof parsed.checks === 'object' ? parsed.checks : {},
        bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
        scratchpads: parsed.scratchpads && typeof parsed.scratchpads === 'object' ? parsed.scratchpads : {},
        examDate: typeof parsed.examDate === 'string' ? parsed.examDate : undefined,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAll = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  return {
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
  };
}
