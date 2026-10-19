# Guia de Teste Rápido - Funcionalidade "Lidos"

## Teste em 5 minutos

### Pré-requisitos
- Pelo menos um livro importado no Limiar
- Navegador moderno (Chrome, Firefox, Edge)

---

## Teste 1: Verificar navegação (30 segundos)

1. Abra o Limiar
2. Olhe para a barra lateral esquerda (ou menu mobile)
3. **Verifique:** Existe o item "Lidos" com ícone ✓?

**Resultado esperado:**
- ✅ Item "Lidos" aparece na navegação
- ✅ Ícone é um CheckCircle (✓)
- ✅ Posicionado entre "Minha biblioteca" e "Adicionar livro"

---

## Teste 2: Página "Lidos" vazia (30 segundos)

**Se você NÃO tem livros finalizados:**

1. Clique em "Lidos" na navegação
2. **Verifique:** Aparece o estado vazio?

**Resultado esperado:**
```
✓ Lidos (0)

[Ícone grande de check]

Nenhum livro finalizado ainda

Complete a leitura de um livro para vê-lo aqui.
Cada capítulo concluído é um passo na sua jornada literária.

[Ir para a biblioteca]
```

---

## Teste 3: Finalizar um livro (2 minutos)

**Se você tem um livro em andamento:**

1. Abra o livro na biblioteca
2. Leia/conclua todos os capítulos restantes
   - Use o botão "Próximo capítulo" até o final
   - Ou use setas do teclado (→) para avançar rapidamente
3. Quando chegar ao último capítulo, marque como concluído
4. Volte para a página inicial

**Verifique na página inicial:**
- ✅ Aparece a seção "Finalizados recentemente"?
- ✅ O livro finalizado aparece nessa seção?
- ✅ O livro NÃO aparece mais em "Em andamento"?

**Verifique na página "Lidos":**
- ✅ Clique em "Lidos" na navegação
- ✅ O livro aparece na lista?
- ✅ Mostra a capa, título, autor e 100%?

**Verifique nos detalhes do livro:**
- ✅ Clique no livro finalizado
- ✅ Aparece o badge "✓ Finalizado" ao lado do título?

---

## Teste 4: Recarregar a página (30 segundos)

1. Estando na página "Lidos" com um livro finalizado
2. Pressione F5 para recarregar
3. **Verifique:** O livro continua aparecendo?

**Resultado esperado:**
- ✅ Livro continua na página "Lidos"
- ✅ Badge "Finalizado" continua nos detalhes
- ✅ Progresso 100% é mantido

---

## Teste 5: Reabrir livro finalizado (1 minuto)

1. Abra um livro finalizado (pela página "Lidos" ou biblioteca)
2. Nos detalhes do livro, clique em "Recomeçar"
3. Confirme a ação
4. Volte para a página inicial

**Verifique:**
- ✅ O progresso foi reiniciado (0%)?
- ✅ O livro voltou para "Em andamento"?
- ✅ O livro desapareceu de "Finalizados recentemente"?
- ✅ O livro desapareceu da página "Lidos"?
- ✅ O badge "Finalizado" desapareceu dos detalhes?

---

## Checklist rápido

Marque os itens que funcionaram:

### Navegação
- [ ] Item "Lidos" aparece na sidebar
- [ ] Item "Lidos" aparece no menu mobile
- [ ] Clique em "Lidos" abre a página correta

### Página "Lidos"
- [ ] Estado vazio aparece quando não há livros
- [ ] Livros finalizados aparecem em grade
- [ ] Capa, título e autor são exibidos
- [ ] Progresso mostra 100%
- [ ] Botão "Ver biblioteca" funciona

### Página inicial
- [ ] Seção "Finalizados recentemente" aparece
- [ ] Mostra até 5 livros finalizados
- [ ] Botão "Ver todos →" leva para página "Lidos"
- [ ] Seção "Em andamento" não mostra livros finalizados

### Detalhes do livro
- [ ] Badge "Finalizado" aparece quando livro está completo
- [ ] Badge desaparece quando livro é reiniciado
- [ ] Ícone ✓ verde é exibido

### Persistência
- [ ] Status é mantido após recarregar página
- [ ] Status é mantido após fechar e reabrir navegador
- [ ] Progresso não é perdido

### Reabertura
- [ ] Livro finalizado pode ser reaberto
- [ ] Ao reiniciar, volta para "Em andamento"
- [ ] Ao reiniciar, desaparece de "Lidos"

---

## Problemas comuns

### Problema: Livro finalizado não aparece em "Lidos"

**Causa possível:** Nem todos os capítulos foram marcados como concluídos

**Solução:**
1. Abra o livro
2. Verifique a lista de capítulos
3. Confirme que TODOS os capítulos têm ✓ (check)
4. Se algum não tem ✓, leia e conclua esse capítulo

---

### Problema: Livro aparece em "Lidos" mas não deveria

**Causa possível:** Todos os capítulos foram marcados como concluídos acidentalmente

**Solução:**
1. Abra o livro
2. Clique em "Recomeçar" para reiniciar o progresso
3. O livro voltará para "Em andamento"

---

### Problema: Badge "Finalizado" não aparece

**Causa possível:** O cálculo de conclusão não está funcionando

**Solução:**
1. Abra o console do navegador (F12)
2. Vá para a aba "Console"
3. Procure por erros JavaScript
4. Recarregue a página

---

## Resultado final

Se todos os testes passarem:

✅ **Funcionalidade está funcionando corretamente**  
✅ **Pode ser usada no dia a dia**  
✅ **Está pronta para produção**  

Se algum teste falhar:

❌ **Reporte o problema** com:
- Descrição do que aconteceu
- Passos para reproduzir
- Screenshot (se possível)
- Mensagens de erro do console (F12)

---

## Tempo estimado

- **Teste rápido (Testes 1-2):** 1 minuto
- **Teste completo (Testes 1-5):** 5 minutos
- **Teste com múltiplos livros:** 10 minutos

---

**Última atualização:** 2024  
**Versão testada:** v0.1 (com funcionalidade "Lidos")
