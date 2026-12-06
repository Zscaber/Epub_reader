import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, Edit3, BookOpen, Trash2, Merge } from 'lucide-react';
import { parseEpub } from '../epub/parser';
import { saveBook, saveChapters } from '../db/database';
import { Book, Chapter } from '../types';
import BookCover from '../components/BookCover';

interface EditableChapter {
  index: number;
  title: string;
  htmlContent: string;
  href: string;
  selected: boolean;
}

interface ImportState {
  status: 'idle' | 'processing' | 'preview' | 'success' | 'error';
  error?: string;
  book?: Omit<Book, 'id' | 'addedAt' | 'lastReadAt'>;
  chapters?: EditableChapter[];
  editTitle?: string;
  editAuthor?: string;
}

export default function ImportPage() {
  const navigate = useNavigate();
  const [isDragging, setIsDragging] = useState(false);
  const [state, setState] = useState<ImportState>({ status: 'idle' });
  const [fileName, setFileName] = useState('');
  const [editingTitle, setEditingTitle] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.epub')) {
      setState({ status: 'error', error: 'Apenas arquivos .epub são suportados.' });
      return;
    }

    setFileName(file.name);
    setState({ status: 'processing' });

    try {
      const result = await parseEpub(file);
      setState({
        status: 'preview',
        book: result.book,
        chapters: result.chapters.map(ch => ({ ...ch, selected: true })),
        editTitle: result.book.title,
        editAuthor: result.book.author,
      });
    } catch (err) {
      console.error('EPUB parse error:', err);
      setState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Erro ao processar o arquivo EPUB.',
      });
    }
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const toggleChapterSelection = (index: number) => {
    if (!state.chapters) return;
    setState(s => ({
      ...s,
      chapters: s.chapters?.map(ch => ch.index === index ? { ...ch, selected: !ch.selected } : ch),
    }));
  };

  const removeChapter = (index: number) => {
    if (!state.chapters) return;
    setState(s => ({ ...s, chapters: s.chapters?.filter(ch => ch.index !== index) }));
  };

  const mergeSelectedChapters = () => {
    if (!state.chapters) return;
    const selected = state.chapters.filter(ch => ch.selected);
    if (selected.length < 2) return;

    const mergedHtml = selected.map(ch => ch.htmlContent).join('\n<hr/>\n');
    const mergedTitle = selected[0].title;

    const remaining = state.chapters.filter(ch => !ch.selected);
    const merged: EditableChapter = {
      index: remaining.length,
      title: mergedTitle,
      htmlContent: mergedHtml,
      href: selected[0].href,
      selected: true,
    };

    const newChapters = [...remaining, merged].map((ch, i) => ({ ...ch, index: i }));
    setState(s => ({ ...s, chapters: newChapters }));
  };

  const updateChapterTitle = (index: number, newTitle: string) => {
    if (!state.chapters) return;
    setState(s => ({
      ...s,
      chapters: s.chapters?.map(ch => ch.index === index ? { ...ch, title: newTitle } : ch),
    }));
  };

  const handleConfirmImport = async () => {
    if (!state.book || !state.chapters) return;

    const activeChapters = state.chapters.filter(ch => ch.selected);
    if (activeChapters.length === 0) return;

    const bookId = crypto.randomUUID();
    const now = new Date().toISOString();

    const book: Book = {
      id: bookId,
      title: state.editTitle || state.book.title,
      author: state.editAuthor || state.book.author,
      language: state.book.language,
      description: state.book.description,
      coverDataUrl: state.book.coverDataUrl,
      totalChapters: activeChapters.length,
      addedAt: now,
      lastReadAt: null,
      filePath: fileName,
    };

    const chapters: Chapter[] = activeChapters.map((ch, i) => ({
      id: `${bookId}::${i}`,
      bookId,
      index: i,
      title: ch.title,
      htmlContent: ch.htmlContent,
      href: ch.href,
    }));

    try {
      await saveBook(book);
      await saveChapters(chapters);
      setState({ status: 'success' });
      
      setTimeout(() => {
        navigate(`/book/${bookId}`);
      }, 1000);
    } catch (err) {
      console.error('Save error:', err);
      setState({ status: 'error', error: 'Erro ao salvar o livro.' });
    }
  };

  const handleReset = () => {
    setState({ status: 'idle' });
    setFileName('');
    setEditingTitle(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const selectedCount = state.chapters?.filter(ch => ch.selected).length || 0;

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Upload className="w-5 h-5 text-limiar-accent" />
          <h1 className="text-2xl font-display font-bold text-limiar-text">Adicionar livro</h1>
        </div>
        <p className="text-limiar-text-muted text-sm">
          Importe um arquivo EPUB para sua biblioteca pessoal.
        </p>
      </div>

      {(state.status === 'idle' || state.status === 'error') && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 ${
            isDragging
              ? 'border-limiar-accent bg-limiar-accent/5 scale-[1.01]'
              : 'border-limiar-border hover:border-limiar-accent/40 hover:bg-limiar-surface-hover'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".epub"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className={`transition-transform duration-300 ${isDragging ? 'scale-105' : ''}`}>
            <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-limiar-accent/10 flex items-center justify-center">
              <BookOpen className={`w-7 h-7 ${isDragging ? 'text-limiar-accent' : 'text-limiar-text-muted'}`} />
            </div>

            <h3 className="text-base font-medium text-limiar-text mb-1">
              {isDragging ? 'Solte o arquivo aqui' : 'Arraste um arquivo EPUB aqui'}
            </h3>
            <p className="text-sm text-limiar-text-muted mb-4">
              ou clique para selecionar do seu dispositivo
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-2 bg-limiar-accent/10 border border-limiar-accent/20 rounded-lg text-sm text-limiar-accent font-medium">
              <FileText className="w-4 h-4" />
              Selecionar arquivo
            </div>
          </div>
        </div>
      )}

      {state.status === 'processing' && (
        <div className="bg-limiar-surface border border-limiar-border rounded-xl p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 border-2 border-limiar-accent/30 border-t-limiar-accent rounded-full animate-spin" />
          <p className="text-limiar-text font-medium">Processando EPUB...</p>
          <p className="text-sm text-limiar-text-muted mt-1">Extraindo capítulos e metadados</p>
        </div>
      )}

      {state.status === 'error' && state.error && (
        <div className="bg-limiar-error/5 border border-limiar-error/20 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-limiar-error flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-limiar-text font-medium">Erro ao processar</p>
            <p className="text-sm text-limiar-text-muted mt-0.5">{state.error}</p>
          </div>
        </div>
      )}

      {state.status === 'preview' && state.book && (
        <div className="bg-limiar-surface border border-limiar-border rounded-xl overflow-hidden animate-slide-up">
          <div className="p-5 flex gap-5">
            <div className="w-24 h-36 flex-shrink-0 rounded-lg overflow-hidden shadow-lg">
              <BookCover
                coverDataUrl={state.book.coverDataUrl}
                title={state.editTitle || state.book.title}
                className="w-full h-full"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {editingTitle === -1 ? (
                    <input
                      type="text"
                      value={state.editTitle || ''}
                      onChange={(e) => setState(s => ({ ...s, editTitle: e.target.value }))}
                      onBlur={() => setEditingTitle(null)}
                      onKeyDown={(e) => e.key === 'Enter' && setEditingTitle(null)}
                      className="w-full text-lg font-display font-semibold text-limiar-text bg-limiar-bg border border-limiar-accent/50 rounded px-2 py-1 focus:outline-none focus:border-limiar-accent"
                      autoFocus
                    />
                  ) : (
                    <h3
                      className="font-display text-lg font-semibold text-limiar-text truncate cursor-pointer hover:text-limiar-accent transition-colors"
                      onClick={() => setEditingTitle(-1)}
                      title="Clique para editar"
                    >
                      {state.editTitle || state.book.title}
                    </h3>
                  )}
                  <p className="text-sm text-limiar-text-muted truncate">{state.editAuthor || state.book.author}</p>
                </div>
                <button
                  onClick={() => {
                    const newTitle = prompt('Novo título:', state.editTitle);
                    if (newTitle !== null) setState(s => ({ ...s, editTitle: newTitle }));
                  }}
                  className="p-1.5 rounded-lg text-limiar-text-dim hover:text-limiar-text hover:bg-limiar-surface-hover transition-colors"
                  title="Editar título"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-limiar-text-muted">
                  <span className="text-limiar-text-dim">Capítulos detectados:</span>
                  <span className="font-medium">{state.chapters?.length || 0}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-limiar-text-muted">
                  <span className="text-limiar-text-dim">Idioma:</span>
                  <span className="font-medium">{state.book.language || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {state.chapters && state.chapters.length > 0 && (
            <div className="border-t border-limiar-border">
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-xs text-limiar-text-dim uppercase tracking-wider font-medium">
                    Revisar capítulos
                  </p>
                  <span className="text-xs text-limiar-accent bg-limiar-accent/10 px-1.5 py-0.5 rounded">
                    {selectedCount} selecionado{selectedCount !== 1 ? 's' : ''}
                  </span>
                </div>
                {selectedCount >= 2 && (
                  <button
                    onClick={mergeSelectedChapters}
                    className="flex items-center gap-1 text-xs text-limiar-accent hover:text-limiar-accent-hover transition-colors"
                    title="Unir capítulos selecionados"
                  >
                    <Merge className="w-3.5 h-3.5" />
                    Unir
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto px-4 pb-2 space-y-1">
                {state.chapters.map((ch) => (
                  <div
                    key={ch.index}
                    className={`flex items-center gap-2 py-1.5 px-2 rounded-lg group transition-all ${
                      ch.selected ? 'bg-limiar-surface-hover' : 'opacity-50'
                    }`}
                  >
                    <button
                      onClick={() => toggleChapterSelection(ch.index)}
                      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all ${
                        ch.selected
                          ? 'bg-limiar-accent border-limiar-accent'
                          : 'border-limiar-border hover:border-limiar-accent/50'
                      }`}
                    >
                      {ch.selected && (
                        <svg className="w-2.5 h-2.5 text-limiar-bg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    <span className="text-xs text-limiar-text-dim w-5 text-right flex-shrink-0">
                      {ch.index + 1}.
                    </span>

                    {editingTitle === ch.index ? (
                      <input
                        type="text"
                        value={ch.title}
                        onChange={(e) => updateChapterTitle(ch.index, e.target.value)}
                        onBlur={() => setEditingTitle(null)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditingTitle(null)}
                        className="flex-1 text-sm text-limiar-text bg-limiar-bg border border-limiar-accent/50 rounded px-2 py-0.5 focus:outline-none focus:border-limiar-accent"
                        autoFocus
                      />
                    ) : (
                      <span
                        className="flex-1 text-sm text-limiar-text truncate cursor-pointer hover:text-limiar-accent transition-colors"
                        onClick={() => setEditingTitle(ch.index)}
                        title="Clique para editar"
                      >
                        {ch.title}
                      </span>
                    )}

                    <button
                      onClick={() => removeChapter(ch.index)}
                      className="p-1 rounded text-limiar-text-dim hover:text-limiar-error opacity-0 group-hover:opacity-100 transition-all"
                      title="Remover capítulo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-limiar-border p-4 flex gap-3">
            <button
              onClick={handleReset}
              className="flex-1 py-2.5 border border-limiar-border text-limiar-text-muted hover:text-limiar-text hover:bg-limiar-surface-hover rounded-lg text-sm font-medium transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirmImport}
              disabled={selectedCount === 0}
              className="flex-1 py-2.5 bg-limiar-accent hover:bg-limiar-accent-hover disabled:opacity-40 disabled:cursor-not-allowed text-limiar-bg rounded-lg text-sm font-medium transition-all"
            >
              Adicionar à biblioteca ({selectedCount} cap.)
            </button>
          </div>
        </div>
      )}

      {state.status === 'success' && (
        <div className="bg-limiar-surface border border-limiar-success/30 rounded-xl p-6 text-center animate-slide-up">
          <CheckCircle className="w-10 h-10 text-limiar-success mx-auto mb-3" />
          <p className="text-limiar-text font-medium">Livro adicionado com sucesso!</p>
          <p className="text-sm text-limiar-text-muted mt-1">Redirecionando...</p>
        </div>
      )}
    </div>
  );
}
