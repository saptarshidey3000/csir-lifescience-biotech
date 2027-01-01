export interface LectureRecord {
  id: string;
  number: number;
  code: string;
  title: string;
  topicSummary: string;
  originalFilename: string;
  driveId: string;
  driveViewUrl: string;
  driveDownloadUrl: string;
  sizeMB: number;
  modifiedTime: string;
  estMinutes: number;
  focusTip: string;
  youtubeUrl: string;
  youtubeTitle: string;
  hasStudioContent: boolean;
  hasNotes: boolean;
  hasMindmap: boolean;
  hasInfographic: boolean;
  chapterPath: string | null;
}

export interface SubjectRecord {
  name: string;
  slug: string;
  phase: string;
  subtitle: string;
  lectureCount: number;
  totalSizeMB: number;
  playlistUrl: string;
  lectures: LectureRecord[];
}

export interface Manifest {
  schemaVersion: number;
  portalTitle: string;
  eyebrow: string;
  driveFolderUrl: string;
  examDate: string;
  totalSubjects: number;
  totalLectures: number;
  totalSizeMB: number;
  phases: string[];
  subjects: SubjectRecord[];
}

export interface InfographicFlowStep {
  step: string;
  label: string;
  detail: string;
  highlight?: string;
}

export interface InfographicComparison {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface InfographicStat {
  value: string;
  label: string;
  note?: string;
}

export interface InfographicCard {
  title: string;
  accent?: 'sage' | 'amber' | 'teal' | 'rose';
  items: string[];
}

export interface InfographicData {
  headline: string;
  tagline: string;
  examWeight: string;
  stats: InfographicStat[];
  flowTitle?: string;
  flowSteps?: InfographicFlowStep[];
  cards: InfographicCard[];
  comparison?: InfographicComparison;
  mnemonic?: {
    title: string;
    formula: string;
    meaning: string;
  };
  examTraps: string[];
}

export interface RecallQuestion {
  part: 'B' | 'C';
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface ChapterContent {
  id: string;
  subject: string;
  subjectSlug: string;
  lectureNumber: number;
  title: string;
  topicSummary: string;
  sourcePdf: string;
  driveViewUrl: string;
  pageCount?: number;
  readTimeMin: number;
  partBFocus: string[];
  partCFocus: string[];
  focusTip: string;
  tldr: string[];
  notesMarkdown: string;
  mindmapMarkdown: string;
  infographic: InfographicData;
  recallQuiz?: RecallQuestion[];
}

export type ProgressTaskKey = 'video' | 'notes' | 'mindmap' | 'infographic';

export interface RecentAccessEntry {
  subjectSlug: string;
  chapterId: string;
  accessedAt: string;
  resource?: WorkspaceResourceTab;
}

export interface ProgressState {
  checks: Record<string, boolean>; // `${lectureId}:${taskKey}`
  bookmarks: Record<string, boolean>; // `${lectureId}`
  scratchpads: Record<string, string>; // `${lectureId}`
  examDate?: string;
  dailyTarget?: number;
  profileName?: string;
  lastAccessed?: RecentAccessEntry;
  recentHistory?: RecentAccessEntry[];
}

export type WorkspaceResourceTab =
  | 'overview'
  | 'pdf'
  | 'notes'
  | 'mindmap'
  | 'infographic'
  | 'video'
  | 'quiz'
  | 'revision'
  | 'scratchpad';

export type Route =
  | { page: 'dashboard' }
  | { page: 'subjects' }
  | { page: 'subject'; subjectSlug: string }
  | { page: 'chapter'; subjectSlug: string; chapterId: string; tab: WorkspaceResourceTab }
  | { page: 'bookmarks' }
  | { page: 'planner' }
  | { page: 'progress' }
  | { page: 'settings' }
  | { page: 'profile' };
