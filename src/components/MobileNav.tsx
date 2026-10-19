import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Library, Upload, BookOpen, History, Menu, X, CheckCircle } from 'lucide-react';

export default function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isReader = location.pathname.startsWith('/read/');

  if (isReader) return null;

  const navItems = [
    { to: '/', label: 'Início', icon: Home, end: true },
    { to: '/library', label: 'Biblioteca', icon: Library },
    { to: '/read-books', label: 'Lidos', icon: CheckCircle },
    { to: '/import', label: 'Adicionar', icon: Upload },
    { to: '/history', label: 'Histórico', icon: History },
  ];

  return (
    <>
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-limiar-surface/95 backdrop-blur-sm border-b border-limiar-border flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-limiar-accent/10 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-limiar-accent" />
          </div>
          <h1 className="text-base font-display font-bold text-limiar-text">Limiar</h1>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-lg text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover transition-colors"
          aria-label="Menu"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <nav className="absolute top-14 right-3 w-52 bg-limiar-surface border border-limiar-border rounded-xl shadow-2xl p-2 space-y-0.5 animate-fade-in">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-limiar-accent/10 text-limiar-accent'
                      : 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
