export interface NovelImporterProps {
  isCollapsed?: boolean;
}

export interface ChapterItem {
  index: number;
  id: string;
  title: string;
  url: string;
  status?: 'pending' | 'completed' | 'failed';
  charCount?: number;
}

export interface NovelManifest {
  version: string;
  bookId: string;
  title: string;
  author: string;
  cover?: string;
  description?: string;
  url: string;
  domain: string;
  createdAt: number;
  updatedAt: number;
  adapterVersion: string;
  status: string;
  totalChapters: number;
  totalDownloaded: number;
  chapters: ChapterItem[];
}

export interface NovelImporterState {
  activeTab: 'new' | 'saved';
  inputUrl: string;
  isInspecting: boolean;
  inspectResult: any | null;
  startChapter: number;
  endChapter: number;
  requestDelay: number;
  jobState: {
    status: string;
    total: number;
    completed: number;
    currentChapterIndex: number;
    currentChapterTitle: string;
    error: string | null;
  } | null;
  savedNovels: NovelManifest[];
  selectedNovelForDetail: NovelManifest | null;
  viewingChapterContent: any | null;
  storageBaseDir?: string;
  chapterAudio?: {
    exists: boolean;
    dataUrl?: string;
    fileName?: string;
    size?: number;
    durationSec?: number;
    voice?: string;
  } | null;
  selectedVoice?: string;
  isGeneratingAudio?: boolean;
}
