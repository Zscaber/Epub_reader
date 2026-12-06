import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Chapter, BookProgress } from '../types';
import { getChapter, getBook, getProgress, saveProgress, saveBook } from '../db/database';
import { useReaderSettings } from '../hooks/useReaderSettings';
import {
  ArrowLeft, ChevronLeft, ChevronRight, List, Settings,
  X, Home, Type, Minus, Plus, AlignJustify
} from 'lucide-react';

// Função para processar HTML do capítulo e remover estilos de cor conflitantes
function processChapterHtml(html: string, theme: 'dark' | 'light' | 'sepia'): string {
  if (theme === 'dark') {
    // No modo escuro, remover estilos de cor escura que ficariam invisíveis
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    
    // Remover atributos style com cores escuras
    const allElements = doc.querySelectorAll('*');
    allElements.forEach(el => {
      const style = el.getAttribute('style');
      if (style) {
        // Remover color: preto, marrom escuro, etc.
        const cleanedStyle = style
          .replace(/color:\s*(black|#000|#000000|#1a1a1a|#2a2520|#333|rgb\(0,\s*0,\s*0\))/gi, '')
          .replace(/background-color:\s*(white|#fff|#ffffff|rgb\(255,\s*255,\s*255\))/gi, '');
        
        if (cleanedStyle.trim()) {
          el.setAttribute('style', cleanedStyle);
        } else {
          el.removeAttribute('style');
        }
      }
    });
    
    return doc.querySelector('div')?.innerHTML || html;
  }
  
  // Nos modos claro e sépia, remover estilos de cor clara que ficariam invisíveis
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  
  const allElements = doc.querySelectorAll('*');
  allElements.forEach(el => {
    const style = el.getAttribute('style');
    if (style) {
      // Remover color: branco, cinza claro, etc.
      const cleanedStyle = style
        .replace(/color:\s*(white|#fff|#ffffff|#ebe3d5|rgb\(255,\s*255,\s*255\))/gi, '')
        .replace(/background-color:\s*(black|#000|#000000|#0f0d0b|rgb\(0,\s*0,\s*0\))/gi, '');
      
      if (cleanedStyle.trim()) {
        el.setAttribute('style', cleanedStyle);
      } else {
        el.removeAttribute('style');
      }
    }
  });
  
  return doc.querySelector('div')?.innerHTML || html;
}

export default function Reader() {
  const { bookId, chapterIndex } = useParams<{ bookId: string; chapterIndex: string }>();
  const navigate = useNavigate();
  const { settings, updateSettings } = useReaderSettings();

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [totalChapters, setTotalChapters] = useState(0);
  const [progress, setProgress] = useState<BookProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [showToc, setShowToc] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [chapterTitles, setChapterTitles] = useState<{ index: number; title: string }[]>([]);

  const contentRef = useRef<HTMLDivElement>(null);
  const currentIndex = parseInt(chapterIndex || '0', 10);
  const hasMarkedComplete = useRef(false);

  useEffect(() => {
    if (!bookId) return;

    async function load() {
      setLoading(true);
      hasMarkedComplete.current = false;
      
      try {
        const [ch, book, prog] = await Promise.all([
          getChapter(bookId!, currentIndex),
          getBook(bookId!),
          getProgress(bookId!),
        ]);

        setChapter(ch || null);
        setBookTitle(book?.title || '');
        setTotalChapters(book?.totalChapters || 0);
        setProgress(prog || null);

        if (book) {
          const titles: { index: number; title: string }[] = [];
          for (let i = 0; i < book.totalChapters; i++) {
            const c = await getChapter(bookId!, i);
            if (c) titles.push({ index: c.index, title: c.title });
          }
          setChapterTitles(titles);
        }

        if (bookId) {
          const now = new Date().toISOString();
          const updatedProg: BookProgress = prog || {
            bookId: bookId!,
            currentChapterIndex: currentIndex,
            currentScrollPosition: 0,
            completedChapters: [],
            lastReadAt: now,
            startedAt: now,
            readingHistory: [],
          };
          updatedProg.currentChapterIndex = currentIndex;
          updatedProg.lastReadAt = now;
          updatedProg.readingHistory = [
            ...(updatedProg.readingHistory || []).slice(-99),
            { chapterIndex: currentIndex, timestamp: now },
          ];
          await saveProgress(updatedProg);
          setProgress(updatedProg);

          if (book) {
            book.lastReadAt = now;
            // Preservar coverDataUrl se já existir no IndexedDB
            const existingBook = await getBook(bookId!);
            if (existingBook?.coverDataUrl && !book.coverDataUrl) {
              book.coverDataUrl = existingBook.coverDataUrl;
            }
            await saveBook(book);
          }
        }
      } catch (err) {
        console.error('Failed to load chapter:', err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [bookId, currentIndex]);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
  }, [currentIndex]);

  const markCurrentComplete = useCallback(async () => {
    if (!bookId || hasMarkedComplete.current) return;
    hasMarkedComplete.current = true;

    const prog = await getProgress(bookId);
    if (!prog) return;

    if (!prog.completedChapters.includes(currentIndex)) {
      prog.completedChapters = [...prog.completedChapters, currentIndex];
      await saveProgress(prog);
      setProgress({ ...prog });
    }
  }, [bookId, currentIndex]);

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (showToc || showSettings) return;
      
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        navigate(`/read/${bookId}/${currentIndex - 1}`);
      } else if (e.key === 'ArrowRight' && currentIndex < totalChapters - 1) {
        await markCurrentComplete();
        navigate(`/read/${bookId}/${currentIndex + 1}`);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, totalChapters, bookId, navigate, showToc, showSettings, markCurrentComplete]);

  const goToChapter = async (index: number) => {
    if (index > currentIndex) {
      await markCurrentComplete();
    }
    setShowToc(false);
    navigate(`/read/${bookId}/${index}`);
  };

  const goNext = async () => {
    if (currentIndex < totalChapters - 1) {
      await markCurrentComplete();
      navigate(`/read/${bookId}/${currentIndex + 1}`);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      navigate(`/read/${bookId}/${currentIndex - 1}`);
    }
  };

  const themeClass = settings.theme === 'light' ? 'reader-theme-light' : 
                     settings.theme === 'sepia' ? 'reader-theme-sepia' : '';

  const fontFamilyClass = settings.fontFamily === 'serif' ? 'font-serif' :
                          settings.fontFamily === 'sans' ? 'font-sans' : 'font-mono';

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-limiar-bg">
        <div className="w-8 h-8 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!chapter) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-limiar-bg gap-4">
        <p className="text-limiar-text-muted">Capítulo não encontrado</p>
        <button
          onClick={() => navigate(`/book/${bookId}`)}
          className="text-limiar-accent hover:text-limiar-accent-hover text-sm"
        >
          Voltar ao livro
        </button>
      </div>
    );
  }

  const isFirst = currentIndex === 0;
  const isLast = currentIndex >= totalChapters - 1;
  const isChapterComplete = progress?.completedChapters.includes(currentIndex);

  return (
    <div className={`h-screen flex flex-col ${themeClass} ${settings.theme === 'dark' ? 'bg-limiar-bg' : ''}`}>
      <header className={`flex-shrink-0 flex items-center justify-between px-4 h-12 border-b ${
        settings.theme === 'dark' ? 'bg-limiar-surface/95 border-limiar-border' :
        settings.theme === 'sepia' ? 'bg-[#efe5cc]/95 border-[#d4c9a8]' :
        'bg-white/95 border-[#e5ddd0]'
      } backdrop-blur-sm z-30`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => navigate(`/book/${bookId}`)}
            className={`p-1.5 rounded-lg transition-colors ${
              settings.theme === 'dark' ? 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover' :
              'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
            }`}
            title="Voltar ao livro"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 hidden sm:block">
            <p className={`text-xs truncate max-w-[200px] ${
              settings.theme === 'dark' ? 'text-limiar-text-muted' : 'text-gray-500'
            }`}>
              {bookTitle}
            </p>
          </div>
        </div>

        <div className="text-center">
          <p className={`text-xs font-medium ${
            settings.theme === 'dark' ? 'text-limiar-text' : 'text-gray-700'
          }`}>
            {chapter.title}
          </p>
          <p className={`text-[10px] ${
            settings.theme === 'dark' ? 'text-limiar-text-dim' : 'text-gray-400'
          }`}>
            {currentIndex + 1} / {totalChapters}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowToc(true)}
            className={`p-1.5 rounded-lg transition-colors ${
              settings.theme === 'dark' ? 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover' :
              'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
            }`}
            title="Índice de capítulos"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className={`p-1.5 rounded-lg transition-colors ${
              settings.theme === 'dark' ? 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover' :
              'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
            }`}
            title="Configurações de leitura"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div
        ref={contentRef}
        className="flex-1 overflow-y-auto"
        style={{ 
          backgroundColor: settings.theme === 'dark' ? '#0f0d0b' :
                          settings.theme === 'sepia' ? '#f4ecd8' : '#f5f0e8'
        }}
      >
        <div
          className="mx-auto px-6 py-8 md:px-8 md:py-12"
          style={{ maxWidth: `${settings.maxWidth}px` }}
        >
          <h1
            className={`font-display text-2xl md:text-3xl font-bold mb-8 ${fontFamilyClass} ${
              settings.theme === 'dark' ? 'text-limiar-text' :
              settings.theme === 'sepia' ? 'text-[#433422]' : 'text-[#2a2520]'
            }`}
          >
            {chapter.title}
          </h1>

          <div
            className={`reader-content ${themeClass} ${fontFamilyClass}`}
            style={{
              fontSize: `${settings.fontSize}px`,
              lineHeight: settings.lineHeight,
            }}
            dangerouslySetInnerHTML={{ __html: processChapterHtml(chapter.htmlContent, settings.theme) }}
          />

          <div className="mt-16 pt-8 border-t border-current/10">
            {isLast ? (
              <div className="text-center space-y-4">
                <p className={`text-sm ${
                  settings.theme === 'dark' ? 'text-limiar-text-muted' : 'text-gray-500'
                }`}>
                  ✦ Fim do livro ✦
                </p>
                {!isChapterComplete && (
                  <button
                    onClick={() => {
                      markCurrentComplete();
                    }}
                    className="text-sm text-limiar-accent hover:text-limiar-accent-hover"
                  >
                    Marcar como concluído
                  </button>
                )}
                <button
                  onClick={() => navigate(`/book/${bookId}`)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    settings.theme === 'dark'
                      ? 'bg-limiar-surface border border-limiar-border text-limiar-text hover:bg-limiar-surface-hover'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  Voltar à biblioteca
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <button
                  onClick={goPrev}
                  disabled={isFirst}
                  className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isFirst
                      ? 'opacity-30 cursor-not-allowed'
                      : settings.theme === 'dark'
                      ? 'bg-limiar-surface border border-limiar-border text-limiar-text hover:bg-limiar-surface-hover'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Capítulo anterior</span>
                  <span className="sm:hidden">Anterior</span>
                </button>

                <button
                  onClick={goNext}
                  className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium transition-all ${
                    settings.theme === 'dark'
                      ? 'bg-limiar-accent hover:bg-limiar-accent-hover text-limiar-bg'
                      : 'bg-[#c9a961] hover:bg-[#d4b872] text-white'
                  }`}
                >
                  <span className="hidden sm:inline">Próximo capítulo</span>
                  <span className="sm:hidden">Próximo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={`flex-shrink-0 h-0.5 ${
        settings.theme === 'dark' ? 'bg-limiar-border' : 'bg-gray-200'
      }`}>
        <div
          className="h-full bg-limiar-accent transition-all duration-500"
          style={{ width: `${((currentIndex + 1) / totalChapters) * 100}%` }}
        />
      </div>

      {showToc && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowToc(false)} />
          <div className={`relative ml-auto w-80 max-w-full h-full overflow-y-auto ${
            settings.theme === 'dark' ? 'bg-limiar-surface' : 'bg-white'
          } animate-slide-up`}>
            <div className={`sticky top-0 flex items-center justify-between p-4 border-b ${
              settings.theme === 'dark' ? 'bg-limiar-surface border-limiar-border' : 'bg-white border-gray-200'
            }`}>
              <h3 className={`font-display text-lg font-semibold ${
                settings.theme === 'dark' ? 'text-limiar-text' : 'text-gray-800'
              }`}>
                Capítulos
              </h3>
              <button
                onClick={() => setShowToc(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  settings.theme === 'dark' ? 'text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover' :
                  'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-2">
              {chapterTitles.map((ch) => {
                const isCurrent = ch.index === currentIndex;
                const isCompleted = progress?.completedChapters.includes(ch.index);

                return (
                  <button
                    key={ch.index}
                    onClick={() => goToChapter(ch.index)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                      isCurrent
                        ? settings.theme === 'dark'
                          ? 'bg-limiar-accent/10 text-limiar-accent'
                          : 'bg-[#c9a961]/10 text-[#8b7340]'
                        : isCompleted
                        ? settings.theme === 'dark'
                          ? 'text-limiar-text-muted opacity-60 hover:opacity-80'
                          : 'text-gray-400 hover:text-gray-600'
                        : settings.theme === 'dark'
                        ? 'text-limiar-text hover:bg-limiar-surface-hover'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className={`text-xs w-6 text-right flex-shrink-0 ${
                      isCurrent ? 'font-bold' : ''
                    }`}>
                      {isCompleted ? '✓' : ch.index + 1}
                    </span>
                    <span className="text-sm truncate">{ch.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSettings(false)} />
          <div className={`relative w-full max-w-md mx-4 rounded-t-2xl sm:rounded-2xl overflow-hidden ${
            settings.theme === 'dark' ? 'bg-limiar-surface' : 'bg-white'
          } animate-slide-up`}>
            <div className={`flex items-center justify-between p-4 border-b ${
              settings.theme === 'dark' ? 'border-limiar-border' : 'border-gray-200'
            }`}>
              <h3 className={`font-display text-lg font-semibold ${
                settings.theme === 'dark' ? 'text-limiar-text' : 'text-gray-800'
              }`}>
                Configurações de leitura
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  settings.theme === 'dark' ? 'text-limiar-text-muted hover:text-limiar-text' :
                  'text-gray-500 hover:text-gray-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-sm flex items-center gap-2 ${
                    settings.theme === 'dark' ? 'text-limiar-text-muted' : 'text-gray-600'
                  }`}>
                    <Type className="w-4 h-4" />
                    Tamanho da fonte
                  </label>
                  <span className={`text-xs ${
                    settings.theme === 'dark' ? 'text-limiar-text-dim' : 'text-gray-400'
                  }`}>{settings.fontSize}px</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => updateSettings({ fontSize: Math.max(12, settings.fontSize - 2) })}
                    className={`p-2 rounded-lg border transition-colors ${
                      settings.theme === 'dark'
                        ? 'border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
                        : 'border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="flex-1 h-1 rounded-full bg-limiar-border relative">
                    <div
                      className="h-full rounded-full bg-limiar-accent"
                      style={{ width: `${((settings.fontSize - 12) / 20) * 100}%` }}
                    />
                  </div>
                  <button
                    onClick={() => updateSettings({ fontSize: Math.min(32, settings.fontSize + 2) })}
                    className={`p-2 rounded-lg border transition-colors ${
                      settings.theme === 'dark'
                        ? 'border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover'
                        : 'border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className={`text-sm block mb-2 ${
                  settings.theme === 'dark' ? 'text-limiar-text-muted' : 'text-gray-600'
                }`}>
                  Tema
                </label>
                <div className="flex gap-2">
                  {[
                    { value: 'dark' as const, label: 'Escuro', bg: '#0f0d0b', text: '#ebe3d5' },
                    { value: 'light' as const, label: 'Claro', bg: '#f5f0e8', text: '#2a2520' },
                    { value: 'sepia' as const, label: 'Sépia', bg: '#f4ecd8', text: '#433422' },
                  ].map(t => (
                    <button
                      key={t.value}
                      onClick={() => updateSettings({ theme: t.value })}
                      className={`flex-1 py-2.5 rounded-lg text-xs font-medium transition-all border ${
                        settings.theme === t.value
                          ? 'border-limiar-accent ring-1 ring-limiar-accent/30'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: t.bg, color: t.text }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
