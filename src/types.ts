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

export interface PlaylistVideoItem {
  id: string; // Real YouTube 11-char video ID
  position: number; // 1-indexed playlist order
  title: string;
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
  videos?: PlaylistVideoItem[];
  isCustom?: boolean;
}

export interface PlaylistCatalog {
  schemaVersion: number;
  playlists: VideoPlaylist[];
}

export type VideoStudioTab =
  | 'summary'
  | 'notes'
  | 'concepts'
  | 'mindmap'
  | 'questions'
  | 'scratchpad';

export type TranscriptStatus = 'available' | 'unavailable' | 'uploaded';

export type VideoContentStatus = 'ready' | 'pending_transcript' | 'needs_review';

export interface TranscriptSegment {
  time: string;
  seconds: number;
  text: string;
}

export interface VideoTimestamp {
  time: string;
  seconds: number;
  title: string;
  description: string;
}

export interface VideoKeyConcept {
  name: string;
  definition: string;
  explanation: string;
  importance: string;
  relatedConcepts: string[];
  source: 'lecture' | 'supplementary';
}

export interface VideoRevisionQuestion {
  type: 'mcq' | 'short_answer' | 'conceptual' | 'definition' | 'application';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options?: string[];
  answerIndex?: number;
  modelAnswer?: string;
  explanation: string;
}

export interface VideoSummaryData {
  overview: string;
  mainTopics: string[];
  importantExplanations: string[];
  keyTakeaways: string[];
  finalSummary: string;
}

export interface VideoLearningContent {
  video_id: string;
  playlist_id: string;
  subject_id: string;
  title: string;
  transcript_status: TranscriptStatus;
  transcript_language?: string;
  transcript_segments?: TranscriptSegment[];
  content_status: VideoContentStatus;
  generated_at: string;
  verification_notes?: string[];
  summary?: VideoSummaryData;
  study_notes?: string;
  key_concepts?: VideoKeyConcept[];
  timestamps?: VideoTimestamp[];
  mindmap_data?: string;
  revision_questions?: VideoRevisionQuestion[];
}

export interface UploadedTranscriptRecord {
  videoId: string;
  rawText: string;
  segments: TranscriptSegment[];
  uploadedAt: string;
  filename?: string;
}

export interface ProgressState {
  userId?: string;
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
  // Video Library progress
  playlistProgress?: Record<string, WatchStatus>;
  // Individual video completion keyed strictly by `${userId}:${playlistId}:${videoId}`
  videoCompletions?: Record<string, boolean>;
  // Video Learning Studio per-video state
  videoScratchpads?: Record<string, string>; // keyed by `${videoId}`
  videoQuestionBookmarks?: Record<string, boolean>; // keyed by `${videoId}:q${idx}`
  uploadedTranscripts?: Record<string, UploadedTranscriptRecord>; // keyed by `${videoId}`
}

export type WorkspaceResourceTab =
  | 'pdf'
  | 'notes'
  | 'mindmap'
  | 'infographic'
  | 'quiz'
  | 'revision'
  | 'scratchpad';

export type Route =
  | { page: 'subjects' }
  | { page: 'subject'; subjectSlug: string }
  | { page: 'videos' }
  | { page: 'video-subject'; subjectSlug: string }
  | {
      page: 'video-watch';
      subjectSlug: string;
      playlistId: string;
      videoId?: string;
      tab?: VideoStudioTab;
    }
  | { page: 'chapter'; subjectSlug: string; chapterId: string; tab: WorkspaceResourceTab | null }
  | { page: 'revision' }
  | { page: 'progress' }
  | { page: 'settings' }
  | { page: 'profile' };
