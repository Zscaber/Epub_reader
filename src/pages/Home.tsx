import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book, BookProgress } from '../types';
import { getAllBooks, getAllProgress } from '../db/database';
import BookCard from '../components/BookCard';
import { BookOpen, Clock, TrendingUp, Plus, Library, CheckCircle } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Map<string, BookProgress>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [allBooks, allProgress] = await Promise.all([
          getAllBooks(),
          getAllProgress(),
        ]);
        setBooks(allBooks);
        const map = new Map(allProgress.map(p => [p.bookId, p]));
        setProgressMap(map);
      } catch (err) {
        console.error('Failed to load:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const continueReading = books
    .filter(b => {
      const p = progressMap.get(b.id);
      return p && p.completedChapters.length > 0 && p.completedChapters.length < b.totalChapters;
    })
    .sort((a, b) => {
      const pa = progressMap.get(a.id)?.lastReadAt || '';
      const pb = progressMap.get(b.id)?.lastReadAt || '';
      return pb.localeCompare(pa);
    });

  const completedBooks = books
    .filter(b => {
      const p = progressMap.get(b.id);
      return p && p.completedChapters.length >= b.totalChapters;
    })
    .sort((a, b) => {
      const pa = progressMap.get(a.id)?.lastReadAt || '';
      const pb = progressMap.get(b.id)?.lastReadAt || '';
      return pb.localeCompare(pa);
    });

  const inProgressBooks = books
    .filter(b => {
      const p = progressMap.get(b.id);
      return p && p.completedChapters.length > 0 && p.completedChapters.length < b.totalChapters;
    })
    .sort((a, b) => {
      const pa = progressMap.get(a.id)?.lastReadAt || '';
      const pb = progressMap.get(b.id)?.lastReadAt || '';
      return pb.localeCompare(pa);
    });

  const totalChaptersRead = Array.from(progressMap.values())
    .reduce((sum, p) => sum + p.completedChapters.length, 0);

  const booksInProgress = inProgressBooks.length;

  const booksCompleted = completedBooks.length;

  const getMotivationalMessage = () => {
    if (books.length === 0) return 'Sua biblioteca está vazia. Importe seu primeiro livro para começar.';
    if (totalChaptersRead === 0) return 'Cada grande jornada começa com um primeiro passo. Abra um livro e comece.';
    if (booksCompleted > 0) return `${booksCompleted} livro${booksCompleted > 1 ? 's' : ''} concluído${booksCompleted > 1 ? 's' : ''}. Sua constância é admirável.`;
    if (totalChaptersRead > 10) return `${totalChaptersRead} capítulos conquistados. O hábito se fortalece a cada página.`;
    return `${totalChaptersRead} capítulo${totalChaptersRead > 1 ? 's' : ''} lido${totalChaptersRead > 1 ? 's' : ''}. Continue avançando.`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-limiar-text">
          Sua biblioteca
        </h1>
        <p className="text-limiar-text-muted mt-1 text-sm">
          {getMotivationalMessage()}
        </p>
      </div>

      {books.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-limiar-surface border border-limiar-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Library className="w-4 h-4 text-limiar-accent" />
              <span className="text-xs text-limiar-text-muted">Livros</span>
            </div>
            <p className="text-2xl font-display font-bold text-limiar-text">{books.length}</p>
          </div>
          <div className="bg-limiar-surface border border-limiar-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-4 h-4 text-limiar-accent" />
              <span className="text-xs text-limiar-text-muted">Em leitura</span>
            </div>
            <p className="text-2xl font-display font-bold text-limiar-text">{booksInProgress}</p>
          </div>
          <div className="bg-limiar-surface border border-limiar-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-limiar-success" />
              <span className="text-xs text-limiar-text-muted">Capítulos</span>
            </div>
            <p className="text-2xl font-display font-bold text-limiar-text">{totalChaptersRead}</p>
          </div>
          <div className="bg-limiar-surface border border-limiar-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-limiar-accent" />
              <span className="text-xs text-limiar-text-muted">Concluídos</span>
            </div>
            <p className="text-2xl font-display font-bold text-limiar-text">{booksCompleted}</p>
          </div>
        </div>
      )}

      {continueReading.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-limiar-accent" />
              <h2 className="text-lg font-display font-semibold text-limiar-text">Continuar lendo</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {continueReading.slice(0, 4).map(book => (
              <BookCard
                key={book.id}
                book={book}
                progress={progressMap.get(book.id)}
                variant="continue"
              />
            ))}
          </div>
        </section>
      )}

      {completedBooks.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-limiar-success" />
              <h2 className="text-lg font-display font-semibold text-limiar-text">Finalizados recentemente</h2>
            </div>
            {completedBooks.length > 4 && (
              <button
                onClick={() => navigate('/read-books')}
                className="text-sm text-limiar-accent hover:text-limiar-accent-hover transition-colors"
              >
                Ver todos →
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {completedBooks.slice(0, 5).map(book => (
              <BookCard
                key={book.id}
                book={book}
                progress={progressMap.get(book.id)}
                variant="grid"
              />
            ))}
          </div>
        </section>
      )}

      {books.length > 0 ? (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-limiar-text">
              {inProgressBooks.length > 0 ? 'Em andamento' : 'Sua biblioteca'}
            </h2>
            {books.length > 4 && (
              <button
                onClick={() => navigate('/library')}
                className="text-sm text-limiar-accent hover:text-limiar-accent-hover transition-colors"
              >
                Ver todos →
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {inProgressBooks.slice(0, 10).map(book => (
              <BookCard
                key={book.id}
                book={book}
                progress={progressMap.get(book.id)}
                variant="grid"
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="text-center py-16 animate-slide-up">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-limiar-surface border border-limiar-border flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-limiar-text-dim" />
          </div>
          <h2 className="text-xl font-display font-semibold text-limiar-text mb-2">
            Comece sua jornada
          </h2>
          <p className="text-limiar-text-muted text-sm mb-6 max-w-md mx-auto">
            Importe seu primeiro livro em formato EPUB e comece a construir sua biblioteca pessoal.
          </p>
          <button
            onClick={() => navigate('/import')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-limiar-accent hover:bg-limiar-accent-hover text-limiar-bg font-medium rounded-lg transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            Adicionar livro
          </button>
        </div>
      )}
    </div>
  );
}
