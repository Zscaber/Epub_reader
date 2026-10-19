import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book, BookProgress } from '../types';
import { getAllBooks, getAllProgress } from '../db/database';
import BookCard from '../components/BookCard';
import { Library, Search, Plus } from 'lucide-react';

export default function LibraryPage() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Map<string, BookProgress>>(new Map());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [allBooks, allProgress] = await Promise.all([getAllBooks(), getAllProgress()]);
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

  const filteredBooks = books.filter(book =>
    book.title.toLowerCase().includes(search.toLowerCase()) ||
    book.author.toLowerCase().includes(search.toLowerCase())
  );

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
          <Library className="w-5 h-5 text-limiar-accent" />
          <h1 className="text-2xl font-display font-bold text-limiar-text">Minha biblioteca</h1>
          <span className="text-xs text-limiar-text-dim bg-limiar-surface px-2 py-0.5 rounded-full border border-limiar-border">
            {books.length}
          </span>
        </div>
        <button
          onClick={() => navigate('/import')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-limiar-accent hover:bg-limiar-accent-hover text-limiar-bg text-sm font-medium rounded-lg transition-all"
        >
          <Plus className="w-4 h-4" />
          Adicionar livro
        </button>
      </div>

      {books.length > 0 && (
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-limiar-text-dim" />
          <input
            type="text"
            placeholder="Buscar por título ou autor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-limiar-surface border border-limiar-border rounded-lg text-sm text-limiar-text placeholder:text-limiar-text-dim focus:outline-none focus:border-limiar-accent/50 transition-all"
          />
        </div>
      )}

      {filteredBooks.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredBooks.map(book => (
            <BookCard key={book.id} book={book} progress={progressMap.get(book.id)} variant="grid" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-16">
          <Library className="w-12 h-12 text-limiar-text-dim mx-auto mb-4" />
          <p className="text-limiar-text-muted">Sua biblioteca está vazia</p>
          <button
            onClick={() => navigate('/import')}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-limiar-accent/10 text-limiar-accent text-sm font-medium rounded-lg hover:bg-limiar-accent/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            Adicionar livro
          </button>
        </div>
      ) : (
        <div className="text-center py-16">
          <Search className="w-12 h-12 text-limiar-text-dim mx-auto mb-4" />
          <p className="text-limiar-text-muted">Nenhum livro encontrado</p>
        </div>
      )}
    </div>
  );
}
