import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book, BookProgress } from '../types';
import { getAllBooks, getAllProgress } from '../db/database';
import BookCard from '../components/BookCard';
import { CheckCircle, BookOpen } from 'lucide-react';

export default function ReadBooks() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Map<string, BookProgress>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [allBooks, allProgress] = await Promise.all([getAllBooks(), getAllProgress()]);
        const map = new Map(allProgress.map(p => [p.bookId, p]));
        
        // Filtrar apenas livros finalizados
        const readBooks = allBooks.filter(book => {
          const progress = map.get(book.id);
          return progress && progress.completedChapters.length === book.totalChapters;
        });
        
        setBooks(readBooks);
        setProgressMap(map);
      } catch (err) {
        console.error('Failed to load books:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-limiar-success" />
          <h1 className="text-2xl font-display font-bold text-limiar-text">Lidos</h1>
          <span className="text-xs text-limiar-text-dim bg-limiar-surface px-2 py-0.5 rounded-full border border-limiar-border">
            {books.length}
          </span>
        </div>
        <button
          onClick={() => navigate('/library')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-limiar-surface border border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover text-sm font-medium rounded-lg transition-all"
        >
          <BookOpen className="w-4 h-4" />
          Ver biblioteca
        </button>
      </div>

      {books.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map(book => (
            <BookCard
              key={book.id}
              book={book}
              progress={progressMap.get(book.id)}
              variant="grid"
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <CheckCircle className="w-16 h-16 text-limiar-text-dim mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold text-limiar-text mb-2">
            Nenhum livro finalizado ainda
          </h2>
          <p className="text-limiar-text-muted text-sm mb-6 max-w-md mx-auto">
            Complete a leitura de um livro para vê-lo aqui. Cada capítulo concluído é um passo na sua jornada literária.
          </p>
          <button
            onClick={() => navigate('/library')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-limiar-accent hover:bg-limiar-accent-hover text-limiar-bg font-medium rounded-lg transition-all duration-200"
          >
            <BookOpen className="w-4 h-4" />
            Ir para a biblioteca
          </button>
        </div>
      )}
    </div>
  );
}
