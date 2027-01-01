import { MindmapView } from '../studio/MindmapView';
import type { ChapterContent } from '../../types';

interface VideoMindmapViewProps {
  videoId: string;
  title: string;
  mindmapMarkdown: string;
  isReviewed: boolean;
  onMarkReviewed: () => void;
}

export function VideoMindmapView({
  videoId,
  title,
  mindmapMarkdown,
  isReviewed,
  onMarkReviewed,
}: VideoMindmapViewProps) {
  // Reuse the existing Markmap engine & controls with zero duplicated mindmap logic
  const adapted: ChapterContent = {
    id: `video-${videoId}`,
    subject: 'Video Learning Studio',
    subjectSlug: 'videos',
    lectureNumber: 1,
    title,
    topicSummary: '',
    sourcePdf: '',
    driveViewUrl: '',
    readTimeMin: 5,
    partBFocus: [],
    partCFocus: [],
    focusTip: '',
    tldr: [],
    notesMarkdown: '',
    mindmapMarkdown,
    infographic: {
      headline: title,
      tagline: '',
      examWeight: '',
      stats: [],
      cards: [],
      examTraps: [],
    },
  };

  return (
    <MindmapView
      chapter={adapted}
      isReviewed={isReviewed}
      onMarkReviewed={onMarkReviewed}
    />
  );
}
