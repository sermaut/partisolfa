# Cores vivas e coerentes nos cartões do PARTISOLFA

## O que será alterado
- Levar às páginas internas a paleta preenchida e viva já visível na página inicial e nos indicadores do painel: azul/ciano, verde, laranja, roxo e vermelho.
- Aplicar cores por significado aos cartões de solicitações, notificações, resultados e atalhos dos painéis, evitando cartões de conteúdo vazios ou quase brancos.
- Preservar a geometria, tipografia, botões, navegação e funcionamento existentes; manter formulários, campos, tabelas e janelas de confirmação com superfícies neutras para não prejudicar a leitura.
- Manter texto e ícones em contraste elevado, usando os tokens de cor já existentes.

## Verificação
- Rever as páginas mostradas nas imagens e as áreas de utilizador, administrador e colaborador em telemóvel e computador.
- Confirmar contraste, ausência de cortes ou sobreposições e estado de compilação.
- Não publicar.

## Detalhes técnicos
- Criar variantes semânticas reutilizáveis no CSS global, derivadas dos tokens existentes, e aplicá-las às famílias de cartões por estado e função.
- Não alterar lógica de negócio, permissões, dados, integrações ou estrutura das páginas.