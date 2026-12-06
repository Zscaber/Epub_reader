import { NavLink, useLocation } from 'react-router-dom';
import { Home, Library, Upload, BookOpen, History, CheckCircle } from 'lucide-react';

export default function Sidebar() {
  const location = useLocation();
  const isReader = location.pathname.startsWith('/read/');

  if (isReader) return null;

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-limiar-surface border-r border-limiar-border flex flex-col z-50 max-lg:hidden">
      <div className="p-6 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-limiar-accent/10 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-limiar-accent" />
        </div>
        <div>
          <h1 className="text-lg font-display font-bold text-limiar-text tracking-wide">Limiar</h1>
          <p className="text-[10px] text-limiar-text-dim uppercase tracking-widest">Biblioteca pessoal</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-limiar-accent/10 text-limiar-accent border-l-2 border-limiar-accent'
                : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
            }`
          }
        >
          <Home className="w-4 h-4" />
          Início
        </NavLink>

        <NavLink
          to="/library"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-limiar-accent/10 text-limiar-accent border-l-2 border-limiar-accent'
                : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
            }`
          }
        >
          <Library className="w-4 h-4" />
          Minha biblioteca
        </NavLink>

        <NavLink
          to="/read-books"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-limiar-accent/10 text-limiar-accent border-l-2 border-limiar-accent'
                : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
            }`
          }
        >
          <CheckCircle className="w-4 h-4" />
          Lidos
        </NavLink>

        <NavLink
          to="/import"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-limiar-accent/10 text-limiar-accent border-l-2 border-limiar-accent'
                : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
            }`
          }
        >
          <Upload className="w-4 h-4" />
          Adicionar livro
        </NavLink>

        <NavLink
          to="/history"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-limiar-accent/10 text-limiar-accent border-l-2 border-limiar-accent'
                : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
            }`
          }
        >
          <History className="w-4 h-4" />
          Histórico
        </NavLink>
      </nav>

      <div className="p-4 border-t border-limiar-border">
        <p className="text-[10px] text-limiar-text-dim text-center uppercase tracking-wider">
          Limiar v0.1
        </p>
      </div>
    </aside>
  );
}
