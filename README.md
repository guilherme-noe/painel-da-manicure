# Painel da Manicure

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/CSS)
[![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white)](https://vercel.com/)

**Controle simples de ganhos para manicures.**

Aplicação web desenvolvida em JavaScript para auxiliar minha mãe, manicure, no gerenciamento de seus atendimentos e finanças. O sistema surgiu da necessidade de ter um registro organizado dos serviços realizados, controlar ganhos e despesas e acompanhar o histórico e a frequência das clientes, substituindo as antigas anotações em papel.

## Demonstração

**Aplicação no ar:** https://painel-da-manicure.vercel.app/

| Entrada | Criar conta |
| :---: | :---: |
| <img src="img/entrada.png" alt="Painel da Manicure - tela de entrada com Google, criar conta e usar sem conta" width="280"> | <img src="img/criar-conta.png" alt="Painel da Manicure - criar conta com nome, email e senha" width="280"> |
| **Resumo** | **Clientes** |
| <img src="img/resumo.png" alt="Painel da Manicure - resumo com recebido hoje, últimos 7 e 30 dias, Recebi, Gastei e Sobrou" width="280"> | <img src="img/clientes.png" alt="Painel da Manicure - clientes com histórico, visitas e total pago" width="280"> |
| **Despesas** | **Eu** |
| <img src="img/despesas.png" alt="Painel da Manicure - despesas registradas por período" width="280"> | <img src="img/eu.png" alt="Painel da Manicure - aba Eu com conta, instalar app e exportar dados" width="280"> |

## Funcionalidades

- Resumo financeiro — visualização dos valores recebidos, despesas e saldo restante, com acompanhamento por dia, semana e mês.
- Registro de atendimentos — cadastro de clientes, serviços realizados, valores e datas de cada atendimento.
- Histórico de clientes — consulta aos atendimentos anteriores, frequência de visitas e total gasto por cliente.
- Fidelização de clientes — identificação das clientes mais frequentes e acompanhamento de sua recorrência.
- Controle de despesas — registro e acompanhamento dos gastos, permitindo visualizar quanto foi utilizado e quanto realmente sobrou.
- Gerenciamento de atendimentos — edição, exclusão e repetição de registros anteriores.
- Conta e sincronização — autenticação de usuários e armazenamento dos dados na nuvem, com opção de utilizar o sistema sem cadastro.
- Instalação como aplicativo (PWA) — possibilidade de instalar na tela inicial do celular e acessar o sistema em tela cheia.

## Tecnologias utilizadas

- **HTML5** — estrutura das telas.
- **CSS3** — layout responsivo
- **JavaScript** — módulos ES sem framework
- **Supabase Auth** — cadastro, login, confirmação de email e recuperação de senha.
- **Supabase Postgres** — banco de dados com Row Level Security.
- **Vercel** — hospedagem

## Conceitos praticados

- **Princípios SOLID** — regras de domínio, autenticação, acesso a dados, telas e controlador separados por responsabilidade.
- **Inversão de dependência** — a interface conversa com uma interface de repositório; o adaptador muda conforme o modo de uso, aparelho ou Supabase, sem reescrever as telas.
- **Segurança por usuária com RLS** — políticas no Postgres garantem que cada conta só lê, cria, edita e exclui os próprios registros, com `auth.uid() = user_id`.
- **Senha com hash** — senhas são gerenciadas pelo Supabase Auth e guardadas com hash no servidor; o aplicativo nunca salva nem enxerga a senha da usuária.
- **Sem painel de administrador** — ninguém, nem o dono do sistema, vê quanto outra manicure ganhou ou quem ela atendeu.
- **Modo visitante honesto** — sem conta, os dados ficam somente no aparelho; ao criar conta, eles podem ser levados para a nuvem.
- **Proteção contra XSS** — todo texto digitado pela usuária é escapado antes de aparecer na tela.
- **Validação de entrada** — limites de tamanho, datas válidas e valores monetários tratados em centavos inteiros, sem erro de arredondamento.
- **Consultas parametrizadas** — o cliente do Supabase monta as consultas sem concatenar texto digitado, evitando SQL injection.
- **Variáveis de ambiente** — nenhuma chave secreta ou dado pessoal no código nem no repositório; no navegador vai apenas a chave pública, protegida pelas regras do banco.
- **PWA** — instalação na tela inicial, ícone próprio, abertura como aplicativo e cache para uso básico offline.
- **Acessibilidade** — alvos grandes para o polegar, foco visível em rosa para navegação por teclado, sem destaque azul ao tocar e respeito a `prefers-reduced-motion`.
- **Testes de domínio** — regras de dinheiro, períodos, estatísticas, fidelização e validação cobertas por testes automatizados.

## Estrutura do projeto

```text
painel-da-manicure/
├── index.html                 # entrada da aplicação
├── manifest.webmanifest       # nome, tema e ícones do PWA
├── sw.js                      # service worker e cache offline
├── package.json               # scripts de execução e testes
├── vercel.json                # hospedagem e cabeçalhos de segurança
├── .env.example               # modelo das variáveis de ambiente, sem valores
├── api/
│   └── config.js              # entrega as chaves públicas lidas do ambiente
├── assets/
│   ├── heart-hand.jpg         # mãozinha do carregamento e do ícone
│   └── icons/                 # ícones instaláveis do PWA
├── src/
│   ├── css/
│   │   └── styles.css         # layout, cores e animações
│   └── js/
│       ├── domain.js          # regras puras: dinheiro, períodos e estatísticas
│       ├── repositories.js    # interface de dados e adaptadores
│       ├── auth.js            # autenticação com Supabase
│       ├── views.js           # telas do sistema
│       ├── pwa.js             # instalação e service worker
│       └── app.js             # controlador da aplicação
├── supabase/
│   └── schema.sql             # tabelas, índices, RLS e exclusão da conta
├── img/                       # imagens deste README
├── tests/
│   └── domain.test.js         # testes das regras de domínio
└── README.md
```

## Implantação

**Front-end:** Vercel

**Back-end:** Supabase, com autenticação e banco de dados Postgres protegido por Row Level Security.

## Como executar

Clone o repositório, aplique `supabase/schema.sql` no seu projeto Supabase, configure `SUPABASE_URL` e `SUPABASE_ANON_KEY` a partir do `.env.example` e rode `npm start`. Sem as variáveis, o modo sem conta funciona salvando no aparelho.

