# Correção de Cores nos Temas do Leitor

## Problema Identificado

Os temas claro e sépia não estavam aplicando as cores corretas ao conteúdo do capítulo:
- **Modo claro:** Fundo claro, mas texto também claro (ilegível)
- **Modo sépia:** Fundo bege, mas texto não se adaptava (contraste insuficiente)
- **Modo escuro:** Funcionava corretamente

## Causa Raiz

1. **`themeClass` não era aplicado ao conteúdo:** O div do conteúdo (linha 272-279 do Reader.tsx) tinha apenas a classe `reader-content`, sem receber `themeClass`
2. **CSS com cor fixa:** `.reader-content` no CSS tinha `color: var(--color-limiar-text)` que é sempre `#ebe3d5` (claro), independente do tema
3. **Estilos inline do EPUB:** O HTML dos capítulos pode ter estilos inline como `style="color: black"` que sobrescrevem as cores do tema

## Correção Implementada

### 1. Aplicação do tema ao conteúdo (Reader.tsx)

**Antes:**
```tsx
<div
  className={`reader-content ${fontFamilyClass}`}
  style={{
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight,
  }}
  dangerouslySetInnerHTML={{ __html: chapter.htmlContent }}
/>
```

**Depois:**
```tsx
<div
  className={`reader-content ${themeClass} ${fontFamilyClass}`}
  style={{
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight,
  }}
  dangerouslySetInnerHTML={{ __html: processChapterHtml(chapter.htmlContent, settings.theme) }}
/>
```

### 2. CSS com cores por tema (index.css)

Adicionadas regras CSS específicas para cada tema com `!important` para garantir precedência:

```css
/* Tema Claro */
.reader-theme-light .reader-content {
  color: #2a2520 !important;
}

.reader-theme-light .reader-content p,
.reader-theme-light .reader-content h1,
.reader-theme-light .reader-content h2,
/* ... outros elementos ... */ {
  color: #2a2520 !important;
}

.reader-theme-light .reader-content a {
  color: #1a5490 !important;
}

/* Tema Sépia */
.reader-theme-sepia .reader-content {
  color: #433422 !important;
}

.reader-theme-sepia .reader-content p,
.reader-theme-sepia .reader-content h1,
/* ... outros elementos ... */ {
  color: #433422 !important;
}

.reader-theme-sepia .reader-content a {
  color: #8b4513 !important;
}
```

### 3. Processamento do HTML do capítulo (Reader.tsx)

Adicionada função `processChapterHtml` que remove estilos inline conflitantes:

```typescript
function processChapterHtml(html: string, theme: 'dark' | 'light' | 'sepia'): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  
  const allElements = doc.querySelectorAll('*');
  allElements.forEach(el => {
    const style = el.getAttribute('style');
    if (style) {
      if (theme === 'dark') {
        // Remover cores escuras que ficariam invisíveis no fundo escuro
        const cleanedStyle = style
          .replace(/color:\s*(black|#000|#000000|#1a1a1a|#2a2520|#333|rgb\(0,\s*0,\s*0\))/gi, '')
          .replace(/background-color:\s*(white|#fff|#ffffff|rgb\(255,\s*255,\s*255\))/gi, '');
        
        if (cleanedStyle.trim()) {
          el.setAttribute('style', cleanedStyle);
        } else {
          el.removeAttribute('style');
        }
      } else {
        // Remover cores claras que ficariam invisíveis no fundo claro
        const cleanedStyle = style
          .replace(/color:\s*(white|#fff|#ffffff|#ebe3d5|rgb\(255,\s*255,\s*255\))/gi, '')
          .replace(/background-color:\s*(black|#000|#000000|#0f0d0b|rgb\(0,\s*0,\s*0\))/gi, '');
        
        if (cleanedStyle.trim()) {
          el.setAttribute('style', cleanedStyle);
        } else {
          el.removeAttribute('style');
        }
      }
    }
  });
  
  return doc.querySelector('div')?.innerHTML || html;
}
```

## Cores dos Temas

### Modo Escuro (já funcionava)
- **Fundo:** `#0f0d0b` (preto suave)
- **Texto:** `#ebe3d5` (creme claro)
- **Links:** `#c9a961` (dourado)

### Modo Claro (corrigido)
- **Fundo:** `#f5f0e8` (branco suave)
- **Texto:** `#2a2520` (marrom escuro)
- **Links:** `#1a5490` (azul escuro)

### Modo Sépia (corrigido)
- **Fundo:** `#f4ecd8` (bege)
- **Texto:** `#433422` (marrom médio)
- **Links:** `#8b4513` (marrom avermelhado)

## Arquivos Modificados

1. **`src/pages/Reader.tsx`**
   - Adicionada função `processChapterHtml` para remover estilos inline conflitantes
   - Aplicado `themeClass` ao div do conteúdo
   - HTML do capítulo é processado antes de ser renderizado

2. **`src/index.css`**
   - Adicionadas regras CSS específicas para cada tema
   - Uso de `!important` para garantir precedência sobre estilos inline
   - Cores aplicadas a todos os elementos de texto (p, h1-h6, li, blockquote, span, div)
   - Cores específicas para links em cada tema

## O que NÃO foi alterado

✅ Extração e divisão de capítulos  
✅ Navegação entre capítulos  
✅ Sistema de progresso  
✅ Armazenamento no IndexedDB  
✅ Capas dos livros  
✅ Configuração e seleção de temas  
✅ Imagens e ilustrações (não são afetadas pelas regras de cor)  

## Como Validar

### Passo 1: Abrir um livro no leitor

1. Abra o Limiar no navegador
2. Vá para a página de qualquer livro
3. Clique em "Começar a ler" ou "Continuar lendo"

### Passo 2: Testar o Modo Escuro

1. Clique no ícone de configurações (⚙️)
2. Selecione o tema "Escuro"
3. **Verifique:**
   - ✅ Fundo escuro (`#0f0d0b`)
   - ✅ Texto claro e legível (`#ebe3d5`)
   - ✅ Links em dourado (`#c9a961`)
   - ✅ Contraste adequado

### Passo 3: Testar o Modo Claro

1. Clique no ícone de configurações (⚙️)
2. Selecione o tema "Claro"
3. **Verifique:**
   - ✅ Fundo claro (`#f5f0e8`)
   - ✅ Texto escuro e legível (`#2a2520`)
   - ✅ Links em azul (`#1a5490`)
   - ✅ Contraste adequado
   - ✅ Texto não está claro demais (problema original)

### Passo 4: Testar o Modo Sépia

1. Clique no ícone de configurações (⚙️)
2. Selecione o tema "Sépia"
3. **Verifique:**
   - ✅ Fundo bege (`#f4ecd8`)
   - ✅ Texto marrom e legível (`#433422`)
   - ✅ Links em marrom avermelhado (`#8b4513`)
   - ✅ Contraste adequado
   - ✅ Texto não está claro demais (problema original)

### Passo 5: Testar Troca Rápida de Temas

1. Alterne entre os três temas rapidamente
2. **Verifique:**
   - ✅ As cores mudam imediatamente
   - ✅ Não há "flash" ou delay
   - ✅ O conteúdo não é alterado
   - ✅ O progresso não é afetado

### Passo 6: Verificar Imagens

1. Abra um capítulo com imagens
2. Teste os três temas
3. **Verifique:**
   - ✅ Imagens não são invertidas ou filtradas
   - ✅ Imagens mantêm suas cores originais
   - ✅ Imagens são visíveis em todos os temas

### Passo 7: Verificar Elementos Especiais

1. Abra um capítulo com:
   - Títulos (h1, h2, h3)
   - Listas (ul, ol)
   - Citações (blockquote)
   - Links (a)
2. Teste os três temas
3. **Verifique:**
   - ✅ Todos os elementos têm as cores corretas
   - ✅ Links são clicáveis e têm cor diferente do texto
   - ✅ Contraste é adequado em todos os elementos

## Checklist de Validação

### Modo Escuro
- [ ] Fundo escuro (`#0f0d0b`)
- [ ] Texto claro (`#ebe3d5`)
- [ ] Links em dourado (`#c9a961`)
- [ ] Contraste adequado
- [ ] Imagens visíveis

### Modo Claro
- [ ] Fundo claro (`#f5f0e8`)
- [ ] Texto escuro (`#2a2520`)
- [ ] Links em azul (`#1a5490`)
- [ ] Contraste adequado
- [ ] Texto legível (não está claro demais)
- [ ] Imagens visíveis

### Modo Sépia
- [ ] Fundo bege (`#f4ecd8`)
- [ ] Texto marrom (`#433422`)
- [ ] Links em marrom avermelhado (`#8b4513`)
- [ ] Contraste adequado
- [ ] Texto legível (não está claro demais)
- [ ] Imagens visíveis

### Troca de Temas
- [ ] Cores mudam imediatamente
- [ ] Sem "flash" ou delay
- [ ] Conteúdo não é alterado
- [ ] Progresso não é afetado

### Elementos Especiais
- [ ] Títulos (h1-h6) com cores corretas
- [ ] Listas (ul, ol) com cores corretas
- [ ] Citações (blockquote) com cores corretas
- [ ] Links (a) com cores corretas e clicáveis
- [ ] Imagens não são afetadas

## Resultados Esperados

### Antes da Correção

**Modo Claro:**
- ❌ Fundo: `#f5f0e8` (claro)
- ❌ Texto: `#ebe3d5` (claro) → **ILEGÍVEL**
- ❌ Contraste: insuficiente

**Modo Sépia:**
- ❌ Fundo: `#f4ecd8` (bege)
- ❌ Texto: `#ebe3d5` (claro) → **ILEGÍVEL**
- ❌ Contraste: insuficiente

### Depois da Correção

**Modo Claro:**
- ✅ Fundo: `#f5f0e8` (claro)
- ✅ Texto: `#2a2520` (escuro) → **LEGÍVEL**
- ✅ Contraste: adequado

**Modo Sépia:**
- ✅ Fundo: `#f4ecd8` (bege)
- ✅ Texto: `#433422` (marrom) → **LEGÍVEL**
- ✅ Contraste: adequado

## Notas Técnicas

### Por que usar `!important`?

O HTML dos capítulos pode ter estilos inline como:
```html
<p style="color: black; font-size: 14px;">Texto</p>
```

Sem `!important`, o estilo inline teria precedência sobre as classes CSS. Com `!important`, garantimos que as cores do tema sejam aplicadas.

### Por que processar o HTML?

Alguns EPUBs têm estilos inline muito específicos:
```html
<p style="color: #000000; background-color: #ffffff;">Texto</p>
```

Mesmo com `!important`, alguns navegadores podem não aplicar as cores corretamente. A função `processChapterHtml` remove esses estilos conflitantes antes de renderizar.

### Por que não afetar imagens?

As regras CSS são aplicadas apenas a elementos de texto (p, h1-h6, li, etc.). Imagens (`img`) não são afetadas, mantendo suas cores originais.

## Build

✅ Compilação bem-sucedida  
✅ Sem erros de TypeScript  
✅ Bundle: ~387KB (JavaScript) + ~42KB (CSS)  

## Conclusão

A correção garante que:
- ✅ Os três temas aplicam as cores corretas ao conteúdo
- ✅ O contraste é adequado em todos os temas
- ✅ Estilos inline do EPUB não sobrescrevem as cores do tema
- ✅ Imagens não são afetadas
- ✅ A troca de temas é instantânea
- ✅ O progresso e o conteúdo não são alterados

---

**Status:** ✅ Correção implementada e compilada  
**Próximo passo:** Validar visualmente com um livro real nos três temas
