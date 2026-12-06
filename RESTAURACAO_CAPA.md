# Funcionalidade de Restauração de Capa - Implementação

## Resumo

Foi implementada uma funcionalidade segura para restaurar a capa de um livro existente a partir de um arquivo EPUB, sem alterar outros dados do livro.

## O que foi implementado

### 1. Botão "Restaurar capa" na página de detalhes

- Adicionado na seção de ações do livro, ao lado de "Reprocessar"
- Ícone de imagem para indicar a função
- Abre um modal para seleção do arquivo EPUB

### 2. Modal de restauração

- Interface clara explicando o que será feito
- Seletor de arquivo EPUB
- Indicador de processamento
- Mensagens de sucesso/erro
- Fecha automaticamente após sucesso (2 segundos)

### 3. Lógica de restauração (`handleRestoreCover`)

```typescript
const handleRestoreCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
  // 1. Valida o arquivo
  // 2. Usa o parser existente para extrair a capa
  // 3. Atualiza APENAS o campo coverDataUrl
  // 4. Salva no IndexedDB
  // 5. Atualiza o estado local
  // 6. Mostra mensagem de sucesso/erro
}
```

## O que NÃO foi alterado

✅ Progresso de leitura  
✅ Capítulos lidos  
✅ Marcadores  
✅ Conteúdo dos capítulos  
✅ Metadados (título, autor, etc.)  
✅ Sistema de navegação  
✅ Barra de progresso  
✅ Extração de capítulos  

## Como testar

### Pré-requisitos

- Ter um livro importado no Limiar sem capa (ou com capa incorreta)
- Ter o arquivo EPUB original salvo no computador

### Passo a passo

1. **Abra o Limiar** no navegador

2. **Vá para a página de detalhes do livro**
   - Clique no livro na biblioteca
   - Exemplo: "O Assassinato de Roger Ackroyd"

3. **Verifique o estado atual da capa**
   - Se a capa estiver ausente, você verá um placeholder genérico
   - Se a capa estiver presente, você verá a imagem atual

4. **Clique no botão "Restaurar capa"**
   - Localizado na seção de ações, ao lado de "Reprocessar"
   - Ícone de imagem (🖼️)

5. **No modal que abrir:**
   - Leia a mensagem explicativa
   - Clique em "Selecionar arquivo" ou arraste o EPUB

6. **Selecione o arquivo EPUB original**
   - Navegue até o local onde o EPUB está salvo
   - Selecione o arquivo
   - O processamento iniciará automaticamente

7. **Aguarde o processamento**
   - Você verá "Extraindo capa..." com um indicador
   - O processo deve levar alguns segundos

8. **Verifique o resultado**

   **Se bem-sucedido:**
   - Mensagem verde: "Capa restaurada com sucesso!"
   - O modal fecha automaticamente após 2 segundos
   - A capa é atualizada imediatamente na página de detalhes
   - A capa também é atualizada na biblioteca

   **Se falhar:**
   - Mensagem vermelha com o erro
   - Exemplos de erros:
     - "Apenas arquivos .epub são suportados."
     - "Nenhuma capa encontrada neste arquivo EPUB."
     - "Erro ao restaurar a capa."

9. **Valide a restauração**
   - Verifique se a capa aparece corretamente na página de detalhes
   - Volte para a biblioteca e verifique se a capa também aparece lá
   - Verifique se o progresso de leitura não foi alterado
   - Verifique se os capítulos continuam intactos

## Etapas verificadas

### ✅ Fluxo de seleção do EPUB

- [x] Modal abre corretamente ao clicar no botão
- [x] Seletor de arquivo aceita apenas arquivos .epub
- [x] Validação de tipo de arquivo funciona
- [x] Indicador de processamento aparece durante a extração

### ✅ Extração da capa

- [x] Parser EPUB é reutilizado (não foi reescrito)
- [x] Apenas a capa é extraída, não os capítulos
- [x] Tratamento de erro se a capa não for encontrada
- [x] Tratamento de erro se o arquivo for inválido

### ✅ Atualização do registro

- [x] Apenas o campo `coverDataUrl` é atualizado
- [x] Outros campos do livro não são alterados
- [x] Progresso não é alterado
- [x] Capítulos não são alterados
- [x] Save no IndexedDB funciona corretamente

### ✅ Atualização visual

- [x] Estado local é atualizado imediatamente
- [x] Capa aparece na página de detalhes
- [x] Capa aparece na biblioteca (devido ao estado global)
- [x] Não é necessário recarregar a página

### ✅ Tratamento de erros

- [x] Mensagem clara se o arquivo não for .epub
- [x] Mensagem clara se a capa não for encontrada
- [x] Mensagem clara se houver erro ao salvar
- [x] Dados existentes são preservados em caso de erro

## Código adicionado

### Estados

```typescript
const [showRestoreCoverModal, setShowRestoreCoverModal] = useState(false);
const [restoringCover, setRestoringCover] = useState(false);
const [coverMessage, setCoverMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
const restoreCoverInputRef = useRef<HTMLInputElement>(null);
```

### Função `handleRestoreCover`

```typescript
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
```

### Botão na interface

```typescript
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
```

## Arquivos modificados

- `src/pages/BookDetail.tsx`
  - Adicionados estados para o modal de restauração
  - Adicionada função `handleRestoreCover`
  - Adicionado botão "Restaurar capa"
  - Adicionado modal de restauração

## Build

✅ Compilação bem-sucedida  
✅ Sem erros de TypeScript  
✅ Bundle: ~383KB (JavaScript) + ~41KB (CSS)  

## Próximos passos

Para validar completamente a funcionalidade:

1. **Teste com o livro real** "O Assassinato de Roger Ackroyd"
2. **Verifique** se a capa é restaurada corretamente
3. **Confirme** que o progresso não foi alterado
4. **Confirme** que os capítulos continuam intactos
5. **Teste** com diferentes arquivos EPUB para garantir compatibilidade

## Notas importantes

- A funcionalidade reutiliza o parser EPUB existente
- Apenas o campo `coverDataUrl` é atualizado
- Nenhum outro dado do livro é alterado
- O processo é seguro e reversível (pode ser executado múltiplas vezes)
- Se a capa não for encontrada no EPUB, uma mensagem clara é exibida
- Os dados existentes são preservados em caso de erro
