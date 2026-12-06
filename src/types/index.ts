export interface Book {
  id: string;
  title: string;
  author: string;
  language: string;
  description: string;
  coverDataUrl: string | null;
  totalChapters: number;
  addedAt: string;
  lastReadAt: string | null;
  filePath: string;
}

export interface Chapter {
  id: string;
  bookId: string;
  index: number;
  title: string;
  htmlContent: string;
  href: string;
}

export interface BookProgress {
  bookId: string;
  currentChapterIndex: number;
  currentScrollPosition: number;
  completedChapters: number[];
  lastReadAt: string;
  startedAt: string;
  readingHistory: ReadingEntry[];
}

export interface ReadingEntry {
  chapterIndex: number;
  timestamp: string;
  duration?: number;
}

export interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  fontFamily: 'serif' | 'sans' | 'mono';
  theme: 'dark' | 'light' | 'sepia';
  maxWidth: number;
  margins: number;
}
