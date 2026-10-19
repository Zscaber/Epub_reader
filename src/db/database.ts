import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Book, Chapter, BookProgress, ReaderSettings } from '../types';

interface LimiarDB extends DBSchema {
  books: {
    key: string;
    value: Book;
    indexes: { 'by-addedAt': string; 'by-lastReadAt': string };
  };
  chapters: {
    key: string;
    value: Chapter;
    indexes: { 'by-bookId': string };
  };
  progress: {
    key: string;
    value: BookProgress;
  };
  settings: {
    key: string;
    value: ReaderSettings & { key: string };
  };
}

const DB_NAME = 'limiar-db';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<LimiarDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<LimiarDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<LimiarDB>(DB_NAME, DB_VERSION, {
    upgrade(db: any) {
      const booksStore = db.createObjectStore('books', { keyPath: 'id' });
      booksStore.createIndex('by-addedAt', 'addedAt');
      booksStore.createIndex('by-lastReadAt', 'lastReadAt');

      const chaptersStore = db.createObjectStore('chapters', { keyPath: 'id' });
      chaptersStore.createIndex('by-bookId', 'bookId');

      db.createObjectStore('progress', { keyPath: 'bookId' });
      db.createObjectStore('settings', { keyPath: 'key' });
    },
  });

  return dbInstance;
}

export async function getAllBooks(): Promise<Book[]> {
  const db = await getDB();
  const books = await db.getAllFromIndex('books', 'by-addedAt');
  return books.reverse();
}

export async function getBook(id: string): Promise<Book | undefined> {
  const db = await getDB();
  return db.get('books', id);
}

export async function saveBook(book: Book): Promise<void> {
  const db = await getDB();
  await db.put('books', book);
}

export async function deleteBook(id: string): Promise<void> {
  const db = await getDB();
  const chapterKeys = await db.getAllKeysFromIndex('chapters', 'by-bookId', id);
  const tx = db.transaction(['books', 'chapters', 'progress'], 'readwrite');
  
  await tx.objectStore('books').delete(id);
  for (const key of chapterKeys) {
    await tx.objectStore('chapters').delete(key);
  }
  await tx.objectStore('progress').delete(id);
  
  await tx.done;
}

export async function getChapters(bookId: string): Promise<Chapter[]> {
  const db = await getDB();
  const chapters = await db.getAllFromIndex('chapters', 'by-bookId', bookId);
  return chapters.sort((a: Chapter, b: Chapter) => a.index - b.index);
}

export async function getChapter(bookId: string, index: number): Promise<Chapter | undefined> {
  const db = await getDB();
  return db.get('chapters', `${bookId}::${index}`);
}

export async function saveChapters(chapters: Chapter[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('chapters', 'readwrite');
  for (const chapter of chapters) {
    await tx.store.put(chapter);
  }
  await tx.done;
}

export async function getProgress(bookId: string): Promise<BookProgress | undefined> {
  const db = await getDB();
  return db.get('progress', bookId);
}

export async function saveProgress(progress: BookProgress): Promise<void> {
  const db = await getDB();
  await db.put('progress', progress);
}

export async function getAllProgress(): Promise<BookProgress[]> {
  const db = await getDB();
  return db.getAll('progress');
}

export async function reprocessChapters(bookId: string, newChapters: Chapter[]): Promise<void> {
  const db = await getDB();
  
  const oldKeys = await db.getAllKeysFromIndex('chapters', 'by-bookId', bookId);
  const progress = await db.get('progress', bookId);
  
  const tx = db.transaction(['chapters', 'progress'], 'readwrite');

  for (const key of oldKeys) {
    tx.objectStore('chapters').delete(key);
  }

  for (const chapter of newChapters) {
    tx.objectStore('chapters').put(chapter);
  }

  if (progress) {
    if (progress.currentChapterIndex >= newChapters.length) {
      progress.currentChapterIndex = Math.max(0, newChapters.length - 1);
    }
    
    progress.completedChapters = progress.completedChapters.filter(
      (idx: number) => idx < newChapters.length
    );
    
    tx.objectStore('progress').put(progress);
  }

  await tx.done;
}

export async function getSettings<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  return db.get('settings', key) as Promise<T | undefined>;
}

export async function saveSettings<T extends { key: string }>(settings: T): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings as any);
}

export const DEFAULT_READER_SETTINGS: ReaderSettings & { key: string } = {
  key: 'reader',
  fontSize: 18,
  lineHeight: 1.7,
  fontFamily: 'serif',
  theme: 'dark',
  maxWidth: 680,
  margins: 24,
};
