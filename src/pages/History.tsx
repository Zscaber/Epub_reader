import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book, BookProgress } from '../types';
import { getAllBooks, getAllProgress } from '../db/database';
import { History as HistoryIcon, BookOpen, Clock } from 'lucide-react';

interface HistoryEntry {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  chapterIndex: number;
  timestamp: string;
}

export default function HistoryPage() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [books, progressList] = await Promise.all([
          getAllBooks(),
          getAllProgress(),
        ]);

        const bookMap = new Map(books.map(b => [b.id, b]));
        const allEntries: HistoryEntry[] = [];

        for (const prog of progressList) {
          const book = bookMap.get(prog.bookId);
          if (!book) continue;

          for (const entry of prog.readingHistory || []) {
            allEntries.push({
              bookId: prog.bookId,
              bookTitle: book.title,
              bookAuthor: book.author,
              chapterIndex: entry.chapterIndex,
              timestamp: entry.timestamp,
            });
          }
        }

        allEntries.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setEntries(allEntries.slice(0, 100));
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes}min atrás`;
    if (hours < 24) return `${hours}h atrás`;
    if (days < 7) return `${days}d atrás`;
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  const groupedEntries = entries.reduce<{ [key: string]: HistoryEntry[] }>((acc, entry) => {
    const date = new Date(entry.timestamp);
    const key = date.toDateString();
    if (!acc[key]) acc[key] = [];
    acc[key].push(entry);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div className="flex items-center gap-2">
        <HistoryIcon className="w-5 h-5 text-limiar-accent" />
        <h1 className="text-2xl font-display font-bold text-limiar-text">Histórico</h1>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-16">
          <Clock className="w-12 h-12 text-limiar-text-dim mx-auto mb-4" />
          <p className="text-limiar-text-muted">Nenhuma atividade de leitura ainda</p>
          <p className="text-sm text-limiar-text-dim mt-1">
            Comece a ler para ver seu histórico aqui
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedEntries).map(([dateKey, dayEntries]) => {
            const date = new Date(dateKey);
            const now = new Date();
            const isToday = date.toDateString() === now.toDateString();
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const isYesterday = date.toDateString() === yesterday.toDateString();
            
            const label = isToday ? 'Hoje' : isYesterday ? 'Ontem' : 
              date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

            return (
              <div key={dateKey}>
                <h3 className="text-xs text-limiar-text-dim uppercase tracking-wider mb-3 font-medium">
                  {label}
                </h3>
                <div className="space-y-1.5">
                  {dayEntries.map((entry, i) => (
                    <button
                      key={`${entry.bookId}-${entry.chapterIndex}-${i}`}
                      onClick={() => navigate(`/read/${entry.bookId}/${entry.chapterIndex}`)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg bg-limiar-surface border border-limiar-border hover:border-limiar-accent/30 hover:bg-limiar-surface-hover transition-all text-left group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-limiar-accent/10 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-4 h-4 text-limiar-accent" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-limiar-text truncate group-hover:text-limiar-accent transition-colors">
                          {entry.bookTitle}
                        </p>
                        <p className="text-xs text-limiar-text-dim truncate">
                          Capítulo {entry.chapterIndex + 1}
                        </p>
                      </div>
                      <span className="text-xs text-limiar-text-dim flex-shrink-0">
                        {formatTime(entry.timestamp)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
