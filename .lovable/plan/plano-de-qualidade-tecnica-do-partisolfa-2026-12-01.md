# Plano de Qualidade Técnica — PARTISOLFA
**Criado em:** 1 de dezembro de 2026

## Objetivo
Melhorar gradualmente a segurança do código, a previsibilidade das compilações e a manutenção do PARTISOLFA, sem misturar correções técnicas com alterações visuais ou introduzir mudanças funcionais não aprovadas.

## Tarefas prioritárias

### 1. Remover o uso de `any` em Nova Solicitação
- **Ficheiro:** `src/pages/NovaSolicitacao.tsx`
- **Localização identificada:** linha 414, no callback `RadioGroup.onValueChange`.
- **Código identificado:** `setResultFormat(v as any)`.
- **Problema:** o `any` desativa a verificação de tipos nesse ponto e permite que valores fora do conjunto esperado sejam aceites pelo TypeScript.
- **Correção prevista:** usar o tipo explícito `'pdf' | 'audio' | 'image'` com validação de valor à entrada do callback (type guard), mantendo exatamente os três formatos atualmente suportados.
- **Critérios de aceitação:** não alterar o desenho, os rótulos, os formatos disponíveis, a submissão nem o comportamento do formulário; confirmar que o TypeScript e o build passam.

### 2. Tratar a dívida técnica identificada pelo ESLint
- A validação executada no contexto do PR visual #23 reportou 20 erros e 25 avisos em vários ficheiros.
- O erro de `any` em Nova Solicitação já existia antes das alterações visuais do PR #23.
- Fazer inventário e classificação dos restantes erros por ficheiro e gravidade.
- Corrigir os erros em etapas pequenas e isoladas, sem refatorações abrangentes nem alterações de lógica fora do escopo aprovado.
- Distinguir sempre erros preexistentes de erros introduzidos por alterações novas.

### 3. Manter verificações automáticas
- Executar `npm run lint` e `npm run build` nos PRs.
- Registar separadamente falhas de lint, falhas de build e avisos.
- Não considerar uma alteração validada apenas porque o build passou; a validação visual e responsiva deve ser feita separadamente.

## Ordem de execução
1. Corrigir e validar o tipo do formato de resultado na página Nova Solicitação.
2. Classificar os restantes erros de lint.
3. Resolver os erros restantes por grupos pequenos, preservando funcionalidades.
4. Reexecutar lint e build e confirmar a redução dos erros.

## Limites de segurança
- Este documento é um plano, não uma autorização para executar todas as tarefas.
- Cada alteração de código deve respeitar o âmbito que for expressamente aprovado.
- Não alterar autenticação, permissões, dados, base de dados, armazenamento, integrações ou regras de negócio durante correções exclusivamente de tipagem/qualidade.
- Não realizar alterações através do Lovable; a inspeção do projeto pode ser feita em modo de consulta.
