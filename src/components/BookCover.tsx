import { BookOpen } from 'lucide-react';

interface BookCoverProps {
  coverDataUrl: string | null;
  title: string;
  className?: string;
}

export default function BookCover({ coverDataUrl, title, className = '' }: BookCoverProps) {
  if (coverDataUrl) {
    return (
      <img
        src={coverDataUrl}
        alt={`Capa de ${title}`}
        className={`object-cover ${className}`}
        loading="lazy"
      />
    );
  }

  const hash = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const gradients = [
    'from-amber-900/80 to-stone-900',
    'from-emerald-900/80 to-stone-900',
    'from-indigo-900/80 to-stone-900',
    'from-rose-900/80 to-stone-900',
    'from-cyan-900/80 to-stone-900',
    'from-violet-900/80 to-stone-900',
  ];
  const gradient = gradients[hash % gradients.length];

  return (
    <div className={`bg-gradient-to-br ${gradient} flex items-center justify-center ${className}`}>
      <BookOpen className="w-8 h-8 text-white/20" />
    </div>
  );
}
