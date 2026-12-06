# Correção da Extração de Capa - EPUB 2.0 sem Metadados

## Problema Identificado

O EPUB de "O Assassinato de Roger Ackroyd" (Agatha Christie) usa EPUB 2.0 e **não declara a capa usando metadados convencionais**:
- ❌ Não usa `<meta name="cover">`
- ❌ Não usa `properties="cover-image"`
- ✅ A capa existe como imagem no início do primeiro documento XHTML (`index-1_1.jpg`)

O parser anterior só procurava por metadados explícitos, falhando em extrair a capa deste EPUB.

## Correção Implementada

### Estratégia de Fallback Adicionada

Adicionei um **terceiro método** de extração de capa na função `extractCover`:

```typescript
// Método 1: Meta tag cover (EPUB 2) - já existia
// Método 2: Propriedade cover-image (EPUB 3) - já existia
// Método 3: Fallback - procurar primeira imagem nos documentos XHTML - NOVO
```

### Como Funciona o Fallback

1. **Percorre os primeiros 3 documentos do spine** (ordem de leitura)
2. **Procura a primeira imagem** (`<img>`) em cada documento
3. **Resolve o caminho relativo** corretamente (ex: `index-1_1.jpg` → caminho completo no ZIP)
4. **Valida se é uma imagem** verificando o tipo MIME
5. **Retorna o data URL** da primeira imagem válida encontrada

### Código Adicionado

**Nova função `extractCoverFromContent`:**

```typescript
async function extractCoverFromContent(
  zip: JSZip,
  manifest: ManifestItem[],
  spine: string[],
  opfDir: string
): Promise<string | null> {
  const parser = new DOMParser();

  // Percorrer os primeiros documentos do spine
  for (let i = 0; i < Math.min(spine.length, 3); i++) {
    const spineItem = spine[i];
    const manifestItem = manifest.find(m => m.id === spineItem);
    
    if (!manifestItem || manifestItem.mediaType !== 'application/xhtml+xml') {
      continue;
    }

    const chapterPath = resolvePath(opfDir, manifestItem.href);
    const chapterContent = await zip.file(chapterPath)?.async('text');
    
    if (!chapterContent) {
      continue;
    }

    try {
      const doc = parser.parseFromString(chapterContent, 'application/xhtml+xml');
      const body = doc.querySelector('body');
      
      if (!body) {
        continue;
      }

      // Procurar a primeira imagem no documento
      const firstImage = body.querySelector('img');
      
      if (firstImage) {
        const imgSrc = firstImage.getAttribute('src');
        
        if (imgSrc) {
          // Resolver o caminho relativo da imagem
          const imageDir = getDir(chapterPath);
          const imagePath = resolvePath(imageDir, imgSrc);
          
          // Tentar carregar a imagem
          const imageFile = zip.file(imagePath);
          
          if (imageFile) {
            const blob = await imageFile.async('blob');
            
            // Validar se é uma imagem válida
            if (blob.type.startsWith('image/')) {
              const dataUrl = await blobToDataUrl(blob);
              return dataUrl;
            }
          }
        }
      }
    } catch (error) {
      continue;
    }
  }

  return null;
}
```

### Modificação na Função `extractCover`

```typescript
async function extractCover(
  zip: JSZip,
  manifest: ManifestItem[],
  opfContent: string,
  opfDir: string,
  spine?: string[]  // ← Novo parâmetro
): Promise<string | null> {
  // ... métodos 1 e 2 existentes ...

  // Método 3: Fallback - procurar primeira imagem nos documentos XHTML
  if (spine && spine.length > 0) {
    const coverFromContent = await extractCoverFromContent(zip, manifest, spine, opfDir);
    if (coverFromContent) {
      return coverFromContent;
    }
  }

  return null;
}
```

### Atualização na Chamada

```typescript
// Linha 43 do parser.ts
const coverDataUrl = await extractCover(zip, manifest, opfContent, opfDir, spine);
```

## Arquivos Modificados

- **`src/epub/parser.ts`**
  - Adicionado parâmetro `spine` na função `extractCover`
  - Adicionada função `extractCoverFromContent` (fallback)
  - Atualizada chamada na linha 43 para passar `spine`

## O que NÃO foi alterado

✅ Divisão de capítulos  
✅ Navegação entre capítulos  
✅ Sistema de progresso  
✅ Registro existente do livro  
✅ Métodos 1 e 2 de extração de capa (metadados)  
✅ Funcionalidade "Restaurar capa do EPUB"  

## Como Validar

### Pré-requisitos

- Ter o arquivo EPUB original de "O Assassinato de Roger Ackroyd"
- Ter o livro já importado no Limiar (sem capa ou com capa incorreta)

### Passo a Passo

1. **Abra o Limiar** no navegador

2. **Vá para a página de detalhes do livro**
   - Clique em "O Assassinato de Roger Ackroyd" na biblioteca

3. **Clique no botão "Restaurar capa"**
   - Localizado na seção de ações

4. **No modal que abrir:**
   - Clique em "Selecionar arquivo"
   - Navegue até o EPUB original
   - Selecione o arquivo

5. **Aguarde o processamento**
   - Deve levar alguns segundos
   - O parser vai:
     1. Tentar método 1 (meta tag) → falha
     2. Tentar método 2 (cover-image) → falha
     3. Tentar método 3 (fallback) → **sucesso**

6. **Verifique o resultado**

   **Se bem-sucedido:**
   - ✅ Mensagem verde: "Capa restaurada com sucesso!"
   - ✅ A capa aparece na página de detalhes
   - ✅ A capa aparece na biblioteca
   - ✅ O progresso não foi alterado
   - ✅ Os capítulos continuam intactos

7. **Valide no console do navegador** (opcional)
   - Abra o DevTools (F12)
   - Vá para a aba "Console"
   - Procure por logs do parser (se houver)
   - Verifique se não há erros

### Validação Técnica

Para confirmar que a imagem correta foi extraída:

1. **Abra o DevTools** (F12)
2. **Vá para a aba "Application"**
3. **Expanda "IndexedDB"** no menu lateral
4. **Clique em "limiar-db"**
5. **Clique em "books"**
6. **Encontre o livro** "O Assassinato de Roger Ackroyd"
7. **Verifique o campo `coverDataUrl`**
   - Deve começar com `data:image/jpeg;base64,` ou `data:image/png;base64,`
   - Deve ter um tamanho significativo (geralmente > 50KB em base64)

### Validação da Imagem

Para confirmar que é a capa correta:

1. **Copie o valor de `coverDataUrl`** do IndexedDB
2. **Cole em uma nova aba** do navegador
3. **A imagem deve aparecer**
4. **Verifique se é a capa do livro** (deve ser `index-1_1.jpg`)

## Casos de Teste

### Caso 1: EPUB 2.0 sem metadados de capa (este caso)

- ✅ Deve usar o método 3 (fallback)
- ✅ Deve encontrar `index-1_1.jpg`
- ✅ Deve retornar data URL válido

### Caso 2: EPUB 3 com `properties="cover-image"`

- ✅ Deve usar o método 2 (existente)
- ✅ Não deve usar o fallback
- ✅ Comportamento inalterado

### Caso 3: EPUB 2 com `<meta name="cover">`

- ✅ Deve usar o método 1 (existente)
- ✅ Não deve usar o fallback
- ✅ Comportamento inalterado

### Caso 4: EPUB sem capa

- ✅ Deve tentar todos os métodos
- ✅ Deve retornar `null`
- ✅ Deve mostrar mensagem: "Nenhuma capa encontrada neste arquivo EPUB."

## Limitações

### O que o fallback faz

- ✅ Procura a **primeira imagem** nos primeiros 3 documentos
- ✅ Resolve caminhos relativos corretamente
- ✅ Valida se é uma imagem válida
- ✅ Funciona com EPUB 2.0 sem metadados

### O que o fallback NÃO faz

- ❌ Não verifica dimensões da imagem (não valida se é realmente uma capa)
- ❌ Não verifica se a imagem é grande o suficiente
- ❌ Não verifica orientação (vertical/horizontal)
- ❌ Não analisa o conteúdo textual ao redor da imagem

### Por que essas limitações são aceitáveis

1. **Simplicidade**: A estratégia é mínima e não reescreve o parser
2. **Compatibilidade**: Não quebra EPUBs que já funcionam
3. **Eficácia**: Para a maioria dos EPUBs, a primeira imagem é a capa
4. **Segurança**: Valida se é uma imagem antes de retornar

### Quando o fallback pode falhar

- Se a capa não estiver nos primeiros 3 documentos
- Se a capa não for a primeira imagem do documento
- Se a imagem estiver em um formato não suportado
- Se o caminho relativo estiver incorreto

Nesses casos, o usuário pode:
1. Editar o EPUB para adicionar metadados de capa
2. Usar um software de edição de EPUB (ex: Calibre)
3. Aceitar que o livro ficará sem capa

## Build

✅ Compilação bem-sucedida  
✅ Sem erros de TypeScript  
✅ Bundle: ~384KB (JavaScript) + ~41KB (CSS)  

## Próximos Passos

1. **Testar com o EPUB real** de "O Assassinato de Roger Ackroyd"
2. **Confirmar** que a capa é extraída corretamente
3. **Validar** que o data URL é válido
4. **Verificar** que a imagem aparece na interface
5. **Confirmar** que o progresso não foi alterado

## Notas Importantes

- A correção é **mínima** e **segura**
- Não altera o comportamento de EPUBs que já funcionam
- Adiciona apenas um fallback para casos específicos
- Reutiliza funções existentes (`resolvePath`, `getDir`, `blobToDataUrl`)
- Não reescreve o parser inteiro
- Mantém a compatibilidade com todos os formatos de EPUB

---

**Status:** ✅ Correção implementada e compilada  
**Validação:** ⚠️ Pendente (necessário testar com o EPUB real)  
**Próximo passo:** Testar com "O Assassinato de Roger Ackroyd" usando a funcionalidade "Restaurar capa"
