# Guia de Validação Visual - Temas do Leitor

## Objetivo

Validar que os três temas (escuro, claro e sépia) aplicam as cores corretas ao conteúdo do capítulo, garantindo contraste adequado e legibilidade.

## Pré-requisitos

- Um livro importado no Limiar com pelo menos um capítulo
- Navegador moderno (Chrome, Firefox, Edge, Safari)
- Console do navegador aberto (F12) para verificar logs

## Procedimento de Teste

### 1. Preparação

1. Abra o Limiar no navegador
2. Vá para a página de qualquer livro
3. Clique em "Começar a ler" ou "Continuar lendo"
4. Abra o console do navegador (F12 → aba "Console")

### 2. Teste do Modo Escuro

**Ação:**
1. Clique no ícone de configurações (⚙️) no canto superior direito
2. Selecione o tema "Escuro"

**Verificações:**
- [ ] **Fundo:** Cor escura (`#0f0d0b` - preto suave)
- [ ] **Texto principal:** Cor clara (`#ebe3d5` - creme)
- [ ] **Títulos (h1, h2, h3):** Cor clara e legível
- [ ] **Links:** Cor dourada (`#c9a961`)
- [ ] **Contraste:** Texto claramente legível sobre o fundo
- [ ] **Imagens:** Visíveis e não invertidas

**Resultado esperado:**
```
✅ Fundo escuro
✅ Texto claro
✅ Contraste adequado
✅ Imagens normais
```

### 3. Teste do Modo Claro

**Ação:**
1. Clique no ícone de configurações (⚙️)
2. Selecione o tema "Claro"

**Verificações:**
- [ ] **Fundo:** Cor clara (`#f5f0e8` - branco suave)
- [ ] **Texto principal:** Cor escura (`#2a2520` - marrom escuro)
- [ ] **Títulos (h1, h2, h3):** Cor escura e legível
- [ ] **Links:** Cor azul (`#1a5490`)
- [ ] **Contraste:** Texto claramente legível sobre o fundo
- [ ] **Imagens:** Visíveis e não invertidas

**Resultado esperado:**
```
✅ Fundo claro
✅ Texto escuro
✅ Contraste adequado
✅ Imagens normais
```

**Problema original (deve estar corrigido):**
- ❌ Antes: Texto claro sobre fundo claro (ilegível)
- ✅ Agora: Texto escuro sobre fundo claro (legível)

### 4. Teste do Modo Sépia

**Ação:**
1. Clique no ícone de configurações (⚙️)
2. Selecione o tema "Sépia"

**Verificações:**
- [ ] **Fundo:** Cor bege (`#f4ecd8` - sépia)
- [ ] **Texto principal:** Cor marrom (`#433422` - marrom médio)
- [ ] **Títulos (h1, h2, h3):** Cor marrom e legível
- [ ] **Links:** Cor marrom avermelhada (`#8b4513`)
- [ ] **Contraste:** Texto claramente legível sobre o fundo
- [ ] **Imagens:** Visíveis e não invertidas

**Resultado esperado:**
```
✅ Fundo bege
✅ Texto marrom
✅ Contraste adequado
✅ Imagens normais
```

**Problema original (deve estar corrigido):**
- ❌ Antes: Texto claro sobre fundo bege (contraste insuficiente)
- ✅ Agora: Texto marrom sobre fundo bege (legível)

### 5. Teste de Troca Rápida

**Ação:**
1. Alterne rapidamente entre os três temas (Escuro → Claro → Sépia → Escuro)
2. Observe a transição

**Verificações:**
- [ ] **Velocidade:** Cores mudam instantaneamente
- [ ] **Sem flash:** Não há "flash" branco ou preto durante a transição
- [ ] **Consistência:** Todas as cores mudam juntas (fundo, texto, links)
- [ ] **Conteúdo:** O texto do capítulo não é alterado
- [ ] **Progresso:** O progresso de leitura não é afetado

**Resultado esperado:**
```
✅ Troca instantânea
✅ Sem flash visual
✅ Cores consistentes
✅ Conteúdo preservado
✅ Progresso preservado
```

### 6. Teste com Elementos Especiais

**Ação:**
1. Abra um capítulo que contenha:
   - Títulos (h1, h2, h3, h4, h5, h6)
   - Parágrafos com formatação (negrito, itálico)
   - Listas (numeradas e não numeradas)
   - Citações (blockquote)
   - Links (hiperlinks)
   - Imagens

2. Teste cada elemento nos três temas

**Verificações:**

**Títulos:**
- [ ] Modo escuro: Títulos em cor clara
- [ ] Modo claro: Títulos em cor escura
- [ ] Modo sépia: Títulos em cor marrom

**Parágrafos:**
- [ ] Modo escuro: Texto em cor clara
- [ ] Modo claro: Texto em cor escura
- [ ] Modo sépia: Texto em cor marrom

**Negrito/Itálico:**
- [ ] Modo escuro: Formatação visível com cor clara
- [ ] Modo claro: Formatação visível com cor escura
- [ ] Modo sépia: Formatação visível com cor marrom

**Listas:**
- [ ] Modo escuro: Itens da lista em cor clara
- [ ] Modo claro: Itens da lista em cor escura
- [ ] Modo sépia: Itens da lista em cor marrom

**Citações:**
- [ ] Modo escuro: Citação em cor clara
- [ ] Modo claro: Citação em cor escura
- [ ] Modo sépia: Citação em cor marrom

**Links:**
- [ ] Modo escuro: Links em dourado (`#c9a961`)
- [ ] Modo claro: Links em azul (`#1a5490`)
- [ ] Modo sépia: Links em marrom avermelhado (`#8b4513`)
- [ ] Links são clicáveis em todos os temas

**Imagens:**
- [ ] Modo escuro: Imagens visíveis e normais
- [ ] Modo claro: Imagens visíveis e normais
- [ ] Modo sépia: Imagens visíveis e normais
- [ ] Imagens não são invertidas ou filtradas

### 7. Teste com Estilos Inline do EPUB

**Ação:**
1. Abra um capítulo que tenha estilos inline no HTML original
2. Exemplo de estilo inline problemático:
   ```html
   <p style="color: black; background-color: white;">Texto</p>
   ```

**Verificações:**
- [ ] **Modo escuro:** Texto preto inline é removido, texto fica claro
- [ ] **Modo claro:** Texto branco inline é removido, texto fica escuro
- [ ] **Modo sépia:** Texto branco inline é removido, texto fica marrom
- [ ] **Background-color inline:** É removido em todos os temas

**Resultado esperado:**
```
✅ Estilos inline conflitantes são removidos
✅ Cores do tema são aplicadas corretamente
✅ Texto é legível em todos os temas
```

## Checklist Final

### Modo Escuro
- [ ] Fundo: `#0f0d0b` (preto suave)
- [ ] Texto: `#ebe3d5` (creme)
- [ ] Links: `#c9a961` (dourado)
- [ ] Contraste adequado
- [ ] Imagens normais

### Modo Claro
- [ ] Fundo: `#f5f0e8` (branco suave)
- [ ] Texto: `#2a2520` (marrom escuro)
- [ ] Links: `#1a5490` (azul)
- [ ] Contraste adequado
- [ ] Texto legível (não está claro)
- [ ] Imagens normais

### Modo Sépia
- [ ] Fundo: `#f4ecd8` (bege)
- [ ] Texto: `#433422` (marrom)
- [ ] Links: `#8b4513` (marrom avermelhado)
- [ ] Contraste adequado
- [ ] Texto legível (não está claro)
- [ ] Imagens normais

### Troca de Temas
- [ ] Troca instantânea
- [ ] Sem flash visual
- [ ] Cores consistentes
- [ ] Conteúdo preservado
- [ ] Progresso preservado

### Elementos Especiais
- [ ] Títulos com cores corretas
- [ ] Parágrafos com cores corretas
- [ ] Listas com cores corretas
- [ ] Citações com cores corretas
- [ ] Links com cores corretas e clicáveis
- [ ] Imagens não afetadas

### Estilos Inline
- [ ] Estilos conflitantes removidos
- [ ] Cores do tema aplicadas
- [ ] Texto legível em todos os temas

## Relatório de Validação

Após completar os testes, preencha este relatório:

```
Data: [DATA]
Hora: [HORA]
Navegador: [NOME E VERSÃO]
Livro testado: [TÍTULO DO LIVRO]

Modo Escuro:
- Fundo correto: [SIM/NÃO]
- Texto correto: [SIM/NÃO]
- Links corretos: [SIM/NÃO]
- Contraste adequado: [SIM/NÃO]
- Imagens normais: [SIM/NÃO]

Modo Claro:
- Fundo correto: [SIM/NÃO]
- Texto correto: [SIM/NÃO]
- Links corretos: [SIM/NÃO]
- Contraste adequado: [SIM/NÃO]
- Texto legível: [SIM/NÃO]
- Imagens normais: [SIM/NÃO]

Modo Sépia:
- Fundo correto: [SIM/NÃO]
- Texto correto: [SIM/NÃO]
- Links corretos: [SIM/NÃO]
- Contraste adequado: [SIM/NÃO]
- Texto legível: [SIM/NÃO]
- Imagens normais: [SIM/NÃO]

Troca de Temas:
- Troca instantânea: [SIM/NÃO]
- Sem flash: [SIM/NÃO]
- Cores consistentes: [SIM/NÃO]
- Conteúdo preservado: [SIM/NÃO]
- Progresso preservado: [SIM/NÃO]

Elementos Especiais:
- Títulos: [OK/PROBLEMA]
- Parágrafos: [OK/PROBLEMA]
- Listas: [OK/PROBLEMA]
- Citações: [OK/PROBLEMA]
- Links: [OK/PROBLEMA]
- Imagens: [OK/PROBLEMA]

Estilos Inline:
- Estilos removidos: [SIM/NÃO]
- Cores aplicadas: [SIM/NÃO]
- Texto legível: [SIM/NÃO]

Problemas encontrados:
[DESCREVA QUAISQUER PROBLEMAS ENCONTRADOS]

Observações:
[OBSERVAÇÕES ADICIONAIS]
```

## Solução de Problemas

### Problema: Texto ainda está claro no modo claro

**Causa possível:** Estilos inline do EPUB não foram removidos

**Solução:**
1. Abra o console do navegador (F12)
2. Procure por erros JavaScript
3. Verifique se a função `processChapterHtml` está sendo chamada
4. Inspecione o elemento no DevTools para ver se há estilos inline

### Problema: Cores não mudam ao trocar de tema

**Causa possível:** CSS não está sendo aplicado corretamente

**Solução:**
1. Abra o DevTools (F12)
2. Inspecione o elemento do conteúdo
3. Verifique se a classe `reader-theme-light` ou `reader-theme-sepia` está presente
4. Verifique se as regras CSS estão sendo aplicadas

### Problema: Imagens estão invertidas ou filtradas

**Causa possível:** Filtros CSS estão sendo aplicados às imagens

**Solução:**
1. Verifique se há regras CSS afetando `img`
2. Certifique-se de que as regras de cor não se aplicam a imagens
3. Verifique se não há filtros CSS sendo aplicados

## Conclusão

Se todos os testes passarem, a correção está funcionando corretamente e os três temas aplicam as cores adequadas ao conteúdo do capítulo, garantindo contraste e legibilidade em todos os modos.

---

**Status:** ⚠️ Validação pendente  
**Ação necessária:** Executar os testes acima e preencher o relatório
