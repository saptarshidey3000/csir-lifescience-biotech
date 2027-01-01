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

export type RevisionStatus = 'not_revised' | 'pending' | 'revised';

export interface ImportantTopic {
  id: string;
  subjectSlug: string;
  chapterId: string;
  title: string;
  note?: string;
  createdAt: string;
}

export interface SavedQuestion {
  id: string;
  subjectSlug: string;
  chapterId: string;
  questionIndex: number;
  question: string;
  part: 'B' | 'C';
  addedAt: string;
}

export interface RecentAccessEntry {
  subjectSlug: string;
  chapterId: string;
  accessedAt: string;
  resource?: WorkspaceResourceTab;
}

export type PlaylistScope = 'subject-wide' | 'chapter-specific';

export type WatchStatus = 'not_started' | 'watching' | 'completed';

export interface PlaylistVideoPreview {
  title: string;
  videoId?: string;
}

export interface VideoPlaylist {
  id: string;
  subjectId: string;
  subjectIds?: string[];
  title: string;
  youtubePlaylistId: string;
  youtubeUrl: string;
  thumbnail: string;
  channelName: string;
  curatedBy?: string;
  videoCount?: number;
  language: string;
  description: string;
  topics: string[];
  scope: PlaylistScope;
  chapterIds: string[];
  active: boolean;
  sampleVideos?: PlaylistVideoPreview[];
  isCustom?: boolean;
}

export interface PlaylistCatalog {
  schemaVersion: number;
  playlists: VideoPlaylist[];
}

export interface ProgressState {
  checks: Record<string, boolean>; // `${lectureId}:${taskKey}`
  bookmarks: Record<string, boolean>; // Preserved for saved chapters in Revision
  scratchpads: Record<string, string>; // `${lectureId}`
  examDate?: string;
  dailyTarget?: number;
  profileName?: string;
  lastAccessed?: RecentAccessEntry;
  recentHistory?: RecentAccessEntry[];
  // Revision additions (optional for full backward compatibility)
  revisionStatus?: Record<string, RevisionStatus>;
  difficultChapters?: Record<string, boolean>;
  importantTopics?: ImportantTopic[];
  revisionNotes?: Record<string, string>;
  savedQuestions?: SavedQuestion[];
  // Video Library watch progress (keyed by playlist.id)
  playlistProgress?: Record<string, WatchStatus>;
}

export type WorkspaceResourceTab =
  | 'pdf'
  | 'notes'
  | 'mindmap'
  | 'infographic'
  | 'video'
  | 'quiz'
  | 'revision'
  | 'scratchpad';

export type Route =
  | { page: 'subjects' }
  | { page: 'subject'; subjectSlug: string }
  | { page: 'subject-videos'; subjectSlug: string; playlistId?: string }
  | { page: 'chapter'; subjectSlug: string; chapterId: string; tab: WorkspaceResourceTab | null }
  | { page: 'revision' }
  | { page: 'progress' }
  | { page: 'settings' }
  | { page: 'profile' };
