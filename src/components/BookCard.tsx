import { Book, BookProgress } from '../types';
import BookCover from './BookCover';
import { useNavigate } from 'react-router-dom';

interface BookCardProps {
  book: Book;
  progress?: BookProgress | null;
  variant?: 'grid' | 'continue';
}

export default function BookCard({ book, progress, variant = 'grid' }: BookCardProps) {
  const navigate = useNavigate();
  const progressPercent = progress
    ? Math.round((progress.completedChapters.length / book.totalChapters) * 100)
    : 0;
  const isComplete = progressPercent === 100;

  if (variant === 'continue') {
    return (
      <div
        onClick={() => navigate(`/book/${book.id}`)}
        className="group flex gap-4 p-3 rounded-xl border border-limiar-border bg-limiar-surface hover:border-limiar-accent/30 hover:bg-limiar-surface-hover transition-all duration-300 cursor-pointer"
      >
        <div className="w-16 h-24 flex-shrink-0 rounded-md overflow-hidden shadow-lg">
          <BookCover
            coverDataUrl={book.coverDataUrl}
            title={book.title}
            className="w-full h-full"
          />
        </div>
        <div className="flex-1 min-w-0 py-0.5">
          <h3 className="font-display text-base font-semibold text-limiar-text truncate group-hover:text-limiar-accent transition-colors">
            {book.title}
          </h3>
          <p className="text-xs text-limiar-text-muted truncate mt-0.5">{book.author}</p>
          
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex-1 h-1 rounded-full bg-limiar-border overflow-hidden">
              <div
                className="h-full rounded-full bg-limiar-accent transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-[10px] text-limiar-text-dim font-medium">
              {progressPercent}%
            </span>
          </div>
          
          {progress && (
            <p className="text-[10px] text-limiar-text-dim mt-1">
              {isComplete ? 'Concluído' : `Cap. ${progress.currentChapterIndex + 1} de ${book.totalChapters}`}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => navigate(`/book/${book.id}`)}
      className="group flex flex-col rounded-xl overflow-hidden border border-limiar-border bg-limiar-surface hover:border-limiar-accent/30 hover:shadow-lg hover:shadow-limiar-accent/5 transition-all duration-300 cursor-pointer"
    >
      <div className="aspect-[2/3] w-full overflow-hidden relative">
        <BookCover
          coverDataUrl={book.coverDataUrl}
          title={book.title}
          className="w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
        {isComplete && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-limiar-success/90 flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-limiar-surface to-transparent" />
      </div>
      
      <div className="p-3 -mt-4 relative">
        <h3 className="font-display text-sm font-semibold text-limiar-text truncate group-hover:text-limiar-accent transition-colors">
          {book.title}
        </h3>
        <p className="text-xs text-limiar-text-muted truncate mt-0.5">{book.author}</p>

        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-limiar-border overflow-hidden">
            <div
              className="h-full rounded-full bg-limiar-accent transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[10px] text-limiar-text-dim font-medium">
            {progressPercent}%
          </span>
        </div>
      </div>
    </div>
  );
}
