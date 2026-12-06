import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Book, BookProgress, Chapter } from '../types';
import { getBook, getProgress, getChapters, saveProgress, saveBook, deleteBook, reprocessChapters } from '../db/database';
import { parseEpub } from '../epub/parser';
import BookCover from '../components/BookCover';
import {
  ArrowLeft, BookOpen, Play, RotateCcw, Check, Clock,
  ChevronRight, Trash2, AlertTriangle, RefreshCw, CheckCircle
} from 'lucide-react';

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [progress, setProgress] = useState<BookProgress | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showReprocessModal, setShowReprocessModal] = useState(false);
  const [showRestoreCoverModal, setShowRestoreCoverModal] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [restoringCover, setRestoringCover] = useState(false);
  const [reprocessMessage, setReprocessMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [coverMessage, setCoverMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const reprocessInputRef = useRef<HTMLInputElement>(null);
  const restoreCoverInputRef = useRef<HTMLInputElement>(null);
  const chapterListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;

    async function load() {
      setLoading(true);
      try {
        const [b, p, chs] = await Promise.all([getBook(id!), getProgress(id!), getChapters(id!)]);
        setBook(b || null);
        setProgress(p || null);
        setChapters(chs);
      } catch (err) {
        console.error('Failed to load book:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  useEffect(() => {
    if (chapterListRef.current && progress) {
      const currentEl = chapterListRef.current.querySelector(`[data-chapter="${progress.currentChapterIndex}"]`);
      if (currentEl) {
        setTimeout(() => {
          currentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
      }
    }
  }, [progress]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="text-center py-16">
        <p className="text-limiar-text-muted">Livro não encontrado</p>
        <button onClick={() => navigate('/library')} className="mt-4 text-limiar-accent hover:text-limiar-accent-hover text-sm">
          Voltar à biblioteca
        </button>
      </div>
    );
  }

  const completedCount = progress?.completedChapters.length || 0;
  const progressPercent = Math.round((completedCount / book.totalChapters) * 100);
  const remaining = book.totalChapters - completedCount;
  const isComplete = progressPercent === 100;

  const handleContinueReading = () => {
    const chapterToOpen = progress ? progress.currentChapterIndex : 0;
    navigate(`/read/${id}/${chapterToOpen}`);
  };

  const handleResetProgress = async () => {
    if (!id) return;
    const now = new Date().toISOString();
    const resetProgress: BookProgress = {
      bookId: id,
      currentChapterIndex: 0,
      currentScrollPosition: 0,
      completedChapters: [],
      lastReadAt: now,
      startedAt: now,
      readingHistory: [],
    };
    await saveProgress(resetProgress);
    setProgress(resetProgress);
    setShowResetConfirm(false);
  };

  const handleDeleteBook = async () => {
    if (!id) return;
    await deleteBook(id);
    navigate('/library');
  };

  const handleReprocessFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    if (!file.name.toLowerCase().endsWith('.epub')) {
      setReprocessMessage({ type: 'error', text: 'Apenas arquivos .epub são suportados.' });
      return;
    }

    setReprocessing(true);
    setReprocessMessage(null);

    try {
      const result = await parseEpub(file);
      
      const newChapters: Chapter[] = result.chapters.map((ch, i) => ({
        id: `${id}::${i}`,
        bookId: id,
        index: i,
        title: ch.title,
        htmlContent: ch.htmlContent,
        href: ch.href,
      }));

      const updatedBook = {
        ...book,
        title: result.book.title || book.title,
        author: result.book.author || book.author,
        totalChapters: newChapters.length,
        coverDataUrl: result.book.coverDataUrl || book.coverDataUrl,
      };

      await reprocessChapters(id, newChapters);
      await saveBook(updatedBook);
      
      const [newBook, newProgress, newChaptersList] = await Promise.all([
        getBook(id),
        getProgress(id),
        getChapters(id),
      ]);
      setBook(newBook || null);
      setProgress(newProgress || null);
      setChapters(newChaptersList);
      
      setReprocessMessage({ 
        type: 'success', 
        text: `Estrutura atualizada: ${newChapters.length} capítulos identificados.` 
      });
      setShowReprocessModal(false);
    } catch (err) {
      console.error('Reprocess error:', err);
      setReprocessMessage({ 
        type: 'error', 
        text: err instanceof Error ? err.message : 'Erro ao reprocessar o arquivo.' 
      });
    } finally {
      setReprocessing(false);
      if (reprocessInputRef.current) {
        reprocessInputRef.current.value = '';
      }
    }
  };

  const handleRestoreCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    if (!file.name.toLowerCase().endsWith('.epub')) {
      setCoverMessage({ type: 'error', text: 'Apenas arquivos .epub são suportados.' });
      return;
    }

    setRestoringCover(true);
    setCoverMessage(null);

    try {
      const result = await parseEpub(file);
      
      if (!result.book.coverDataUrl) {
        setCoverMessage({ 
          type: 'error', 
          text: 'Nenhuma capa encontrada neste arquivo EPUB.' 
        });
        return;
      }

      // Atualizar apenas o campo coverDataUrl
      const updatedBook = {
        ...book,
        coverDataUrl: result.book.coverDataUrl,
      };

      await saveBook(updatedBook);
      
      // Atualizar o estado local
      setBook(updatedBook);
      
      setCoverMessage({ 
        type: 'success', 
        text: 'Capa restaurada com sucesso!' 
      });
      
      // Fechar o modal após 2 segundos
      setTimeout(() => {
        setShowRestoreCoverModal(false);
        setCoverMessage(null);
      }, 2000);
    } catch (err) {
      console.error('Restore cover error:', err);
      setCoverMessage({ 
        type: 'error', 
        text: err instanceof Error ? err.message : 'Erro ao restaurar a capa.' 
      });
    } finally {
      setRestoringCover(false);
      if (restoreCoverInputRef.current) {
        restoreCoverInputRef.current.value = '';
      }
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Nunca';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Hoje';
    if (days === 1) return 'Ontem';
    if (days < 7) return `${days} dias atrás`;
    if (days < 30) return `${Math.floor(days / 7)} semana${Math.floor(days / 7) > 1 ? 's' : ''} atrás`;
    return date.toLocaleDateString('pt-BR');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-limiar-text-muted hover:text-limiar-text transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar
      </button>

      <div className="flex flex-col sm:flex-row gap-6">
        <div className="w-36 h-52 sm:w-40 sm:h-56 flex-shrink-0 rounded-xl overflow-hidden shadow-xl mx-auto sm:mx-0">
          <BookCover coverDataUrl={book.coverDataUrl} title={book.title} className="w-full h-full" />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-limiar-text leading-tight">
              {book.title}
            </h1>
            {isComplete && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-limiar-success/10 text-limiar-success text-xs font-medium">
                <CheckCircle className="w-3 h-3" />
                Finalizado
              </span>
            )}
          </div>
          <p className="text-limiar-text-muted mt-1">{book.author}</p>

          <div className="mt-4 max-w-sm mx-auto sm:mx-0">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-limiar-text-dim">Progresso</span>
              <span className="text-xs font-medium text-limiar-accent">{progressPercent}%</span>
            </div>
            <div className="h-2 rounded-full bg-limiar-border overflow-hidden">
              <div
                className="h-full rounded-full bg-limiar-accent transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 max-w-sm mx-auto sm:mx-0">
            <div className="text-center sm:text-left">
              <p className="text-lg font-display font-bold text-limiar-text">{completedCount}</p>
              <p className="text-[10px] text-limiar-text-dim uppercase tracking-wider">Lidos</p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-lg font-display font-bold text-limiar-text">{remaining}</p>
              <p className="text-[10px] text-limiar-text-dim uppercase tracking-wider">Restantes</p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-lg font-display font-bold text-limiar-text">{book.totalChapters}</p>
              <p className="text-[10px] text-limiar-text-dim uppercase tracking-wider">Total</p>
            </div>
          </div>

          {progress?.lastReadAt && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-limiar-text-dim justify-center sm:justify-start">
              <Clock className="w-3 h-3" />
              Última leitura: {formatDate(progress.lastReadAt)}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2 justify-center sm:justify-start">
            <button
              onClick={handleContinueReading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-limiar-accent hover:bg-limiar-accent-hover text-limiar-bg font-medium rounded-lg transition-all text-sm"
            >
              {isComplete ? (
                <><BookOpen className="w-4 h-4" />Reler</>
              ) : completedCount > 0 ? (
                <><Play className="w-4 h-4" />Continuar lendo</>
              ) : (
                <><BookOpen className="w-4 h-4" />Começar a ler</>
              )}
            </button>

            {completedCount > 0 && (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover rounded-lg text-sm transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Recomeçar
              </button>
            )}

            <button
              onClick={() => setShowReprocessModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover rounded-lg text-sm transition-all"
              title="Reprocessar estrutura de capítulos"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reprocessar
            </button>

            <button
              onClick={() => setShowRestoreCoverModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover rounded-lg text-sm transition-all"
              title="Restaurar capa do EPUB"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Restaurar capa
            </button>

            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-limiar-border text-limiar-text-muted hover:text-limiar-error hover:border-limiar-error/30 rounded-lg text-sm transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {reprocessMessage && (
            <div className={`mt-3 p-3 rounded-lg text-sm ${
              reprocessMessage.type === 'success'
                ? 'bg-limiar-success/10 text-limiar-success border border-limiar-success/20'
                : 'bg-limiar-error/10 text-limiar-error border border-limiar-error/20'
            }`}>
              {reprocessMessage.text}
            </div>
          )}
        </div>
      </div>

      <section className="bg-limiar-surface border border-limiar-border rounded-xl overflow-hidden">
        <div className="p-4 border-b border-limiar-border flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-limiar-text">Capítulos</h2>
          <span className="text-xs text-limiar-text-dim">
            {completedCount} de {book.totalChapters} concluídos
          </span>
        </div>

        <div ref={chapterListRef} className="max-h-[60vh] overflow-y-auto divide-y divide-limiar-border">
          {chapters.map((chapter) => {
            const isCompleted = progress?.completedChapters.includes(chapter.index);
            const isCurrent = progress?.currentChapterIndex === chapter.index;

            return (
              <button
                key={chapter.id}
                data-chapter={chapter.index}
                onClick={() => navigate(`/read/${id}/${chapter.index}`)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all hover:bg-limiar-surface-hover ${
                  isCurrent
                    ? 'bg-limiar-accent/5 border-l-2 border-l-limiar-accent'
                    : isCompleted
                    ? 'opacity-60'
                    : ''
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isCompleted
                    ? 'bg-limiar-success/10'
                    : isCurrent
                    ? 'bg-limiar-accent/10'
                    : 'bg-limiar-border/50'
                }`}>
                  {isCompleted ? (
                    <Check className="w-3 h-3 text-limiar-success" />
                  ) : isCurrent ? (
                    <div className="w-2 h-2 rounded-full bg-limiar-accent" />
                  ) : (
                    <span className="text-[10px] text-limiar-text-dim font-medium">
                      {chapter.index + 1}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${
                    isCompleted
                      ? 'text-limiar-text-muted'
                      : isCurrent
                      ? 'text-limiar-accent font-medium'
                      : 'text-limiar-text'
                  }`}>
                    {chapter.title}
                  </p>
                  {isCurrent && (
                    <p className="text-[10px] text-limiar-accent/70 mt-0.5">Lendo agora</p>
                  )}
                </div>

                <ChevronRight className="w-4 h-4 text-limiar-text-dim flex-shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowResetConfirm(false)} />
          <div className="relative bg-limiar-surface border border-limiar-border rounded-xl p-6 max-w-sm w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-limiar-accent/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-limiar-accent" />
              </div>
              <h3 className="font-display text-lg font-semibold text-limiar-text">Recomeçar livro?</h3>
            </div>
            <p className="text-sm text-limiar-text-muted mb-5">
              Todo o progresso será perdido. Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 border border-limiar-border text-limiar-text-muted hover:text-limiar-text rounded-lg text-sm transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleResetProgress}
                className="flex-1 py-2 bg-limiar-error/10 text-limiar-error hover:bg-limiar-error/20 rounded-lg text-sm font-medium transition-all"
              >
                Recomeçar
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)} />
          <div className="relative bg-limiar-surface border border-limiar-border rounded-xl p-6 max-w-sm w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-limiar-error/10 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-limiar-error" />
              </div>
              <h3 className="font-display text-lg font-semibold text-limiar-text">Remover livro?</h3>
            </div>
            <p className="text-sm text-limiar-text-muted mb-5">
              O livro e todo o progresso serão removidos permanentemente.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2 border border-limiar-border text-limiar-text-muted hover:text-limiar-text rounded-lg text-sm transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteBook}
                className="flex-1 py-2 bg-limiar-error text-white hover:bg-limiar-error/90 rounded-lg text-sm font-medium transition-all"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}

      {showReprocessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !reprocessing && setShowReprocessModal(false)} />
          <div className="relative bg-limiar-surface border border-limiar-border rounded-xl p-6 max-w-md w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-limiar-accent/10 flex items-center justify-center">
                <RefreshCw className={`w-5 h-5 text-limiar-accent ${reprocessing ? 'animate-spin' : ''}`} />
              </div>
              <h3 className="font-display text-lg font-semibold text-limiar-text">Reprocessar capítulos</h3>
            </div>
            <p className="text-sm text-limiar-text-muted mb-4">
              Selecione o arquivo EPUB novamente para reidentificar os capítulos. 
              O progresso será preservado, mas pode precisar de ajustes se a quantidade de capítulos mudar.
            </p>
            
            <div className="mb-4">
              <label className="block text-xs text-limiar-text-dim mb-2 uppercase tracking-wider">
                Arquivo EPUB
              </label>
              <input
                ref={reprocessInputRef}
                type="file"
                accept=".epub"
                onChange={handleReprocessFile}
                disabled={reprocessing}
                className="w-full text-sm text-limiar-text-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-limiar-accent/10 file:text-limiar-accent hover:file:bg-limiar-accent/20 file:cursor-pointer cursor-pointer disabled:opacity-50"
              />
            </div>

            {reprocessing && (
              <div className="flex items-center gap-2 text-sm text-limiar-text-muted mb-4">
                <div className="w-4 h-4 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
                Processando arquivo...
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowReprocessModal(false)}
                disabled={reprocessing}
                className="flex-1 py-2 border border-limiar-border text-limiar-text-muted hover:text-limiar-text rounded-lg text-sm transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {showRestoreCoverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !restoringCover && setShowRestoreCoverModal(false)} />
          <div className="relative bg-limiar-surface border border-limiar-border rounded-xl p-6 max-w-md w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-limiar-accent/10 flex items-center justify-center">
                <svg className={`w-5 h-5 text-limiar-accent ${restoringCover ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold text-limiar-text">Restaurar capa</h3>
            </div>
            <p className="text-sm text-limiar-text-muted mb-4">
              Selecione o arquivo EPUB original para restaurar a capa do livro. 
              Apenas a imagem da capa será atualizada, sem alterar o progresso ou os capítulos.
            </p>
            
            <div className="mb-4">
              <label className="block text-xs text-limiar-text-dim mb-2 uppercase tracking-wider">
                Arquivo EPUB
              </label>
              <input
                ref={restoreCoverInputRef}
                type="file"
                accept=".epub"
                onChange={handleRestoreCover}
                disabled={restoringCover}
                className="w-full text-sm text-limiar-text-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-limiar-accent/10 file:text-limiar-accent hover:file:bg-limiar-accent/20 file:cursor-pointer cursor-pointer disabled:opacity-50"
              />
            </div>

            {restoringCover && (
              <div className="flex items-center gap-2 text-sm text-limiar-text-muted mb-4">
                <div className="w-4 h-4 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
                Extraindo capa...
              </div>
            )}

            {coverMessage && (
              <div className={`mb-4 p-3 rounded-lg text-sm ${
                coverMessage.type === 'success'
                  ? 'bg-limiar-success/10 text-limiar-success border border-limiar-success/20'
                  : 'bg-limiar-error/10 text-limiar-error border border-limiar-error/20'
              }`}>
                {coverMessage.text}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRestoreCoverModal(false);
                  setCoverMessage(null);
                }}
                disabled={restoringCover}
                className="flex-1 py-2 border border-limiar-border text-limiar-text-muted hover:text-limiar-text rounded-lg text-sm transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
