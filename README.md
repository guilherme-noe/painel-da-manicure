# Painel da Manicure

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/CSS)
[![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white)](https://vercel.com/)

**Controle simples de ganhos para manicures.**

Aplicação web instalável desenvolvida para a manicure saber **quanto recebeu, quanto gastou e quanto sobrou de verdade**, lembrando quem ela atendeu, quando, qual serviço fez e quanto cobrou. O sistema nasceu de uma necessidade real: no fim do dia, depois de receber e gastar parte do dinheiro com comida e material, era difícil saber quanto realmente tinha sobrado.

## Demonstração

**Aplicação no ar:** https://painel-alexsandra-noe.vercel.app/

<img src="assets/heart-hand.jpg" alt="Painel da Manicure - mão fazendo coração com os dedos" width="320">

A mesma mãozinha é usada no carregamento do sistema e como ícone do aplicativo instalável.

## Funcionalidades

- **Resumo** — recebido hoje, nos últimos 7 dias e nos últimos 30 dias, com faturamento por mês e por ano em seção recolhível.
- **Recebi, Gastei e Sobrou** — os três valores sempre visíveis, com o lucro real depois das despesas em destaque.
- **Clientes** — cadastro rápido de atendimento com cliente, serviço, valor e dia, usando um botão grande e fácil de tocar.
- **Histórico por cliente** — quantas vezes a cliente voltou, quanto já pagou no total, último atendimento e cada visita registrada.
- **Fazer de novo, editar e excluir** — repetir um atendimento anterior com um toque e corrigir ou apagar registros com confirmação.
- **Cliente fidelizada** — estrela dourada a partir de 5 atendimentos, além de quem mais pagou e ticket médio no resumo.
- **Despesas** — registro de gastos como comida, esmaltes e material, para a conta do lucro fechar.
- **Nome adaptável** — o topo do painel mostra o nome de quem entrou na conta, como Alexsandra Noé ou Bianca Silva.
- **Conta** — cadastro com email e senha, confirmação por email, recuperação e troca de senha, edição do nome, exportação dos dados, sair e excluir a própria conta.
- **Usar sem conta** — modo visitante com aviso claro de que os dados ficam somente no aparelho e podem se perder se o celular for trocado ou o cache for limpo.
- **PWA instalável** — ícone na tela inicial, abertura em tela cheia como aplicativo e funcionamento básico offline.
- **Textos diretos** — interface simples, sem frases pequenas desnecessárias, pensada para uso rápido no celular e também adaptada para computador.

## Tecnologias utilizadas

- **HTML5** — estrutura das telas.
- **CSS3** — layout responsivo, temas branco e rosa, animações leves e respeito a `prefers-reduced-motion`.
- **JavaScript** — módulos ES sem framework e sem etapa de build.
- **Supabase Auth** — cadastro, login, confirmação de email e recuperação de senha.
- **Supabase Postgres** — banco de dados com Row Level Security.
- **Vercel** — hospedagem, função serverless de configuração e variáveis de ambiente.
- **PWA** — `manifest.webmanifest`, ícones instaláveis e service worker com cache do aplicativo.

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
├── tests/
│   └── domain.test.js         # testes das regras de domínio
└── README.md
```

## Implantação

**Front-end:** Vercel

**Back-end:** Supabase, com autenticação e banco de dados Postgres protegido por Row Level Security.

## Como executar o projeto

Pré-requisitos: [Node.js](https://nodejs.org/) e, para login e nuvem, um projeto no [Supabase](https://supabase.com/).

1. Clone o repositório:

   ```bash
   git clone https://github.com/guilhermenoe2020-netizen/painel-da-manicure.git
   ```

2. Acesse a pasta do projeto:

   ```bash
   cd painel-da-manicure
   ```

3. Crie o banco aplicando o arquivo [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor do Supabase. Ele cria as tabelas `profiles`, `attendances` e `expenses`, liga o Row Level Security com políticas por usuária e cria a função de excluir a própria conta.

4. Configure as variáveis de ambiente a partir do modelo [`.env.example`](.env.example):

   ```env
   SUPABASE_URL=https://seu-projeto.supabase.co
   SUPABASE_ANON_KEY=sua-chave-publica-anon-ou-publishable
   ```

   > Use somente a chave pública anon/publishable. A chave secreta service-role nunca deve ir para o código, para o navegador ou para o repositório.

5. Rode localmente:

   ```bash
   npm start
   ```

   A aplicação abre em `http://localhost:4173`. Sem as variáveis configuradas, o modo sem conta funciona salvando no aparelho; login e nuvem ligam quando o Supabase está configurado e publicado com as variáveis de ambiente.

6. Rode os testes:

   ```bash
   npm test
   ```

7. Para publicar, importe o repositório na Vercel, cadastre `SUPABASE_URL` e `SUPABASE_ANON_KEY` nas variáveis de ambiente e faça o deploy. Nenhum comando de build é necessário.

## Segurança

- Cada manicure enxerga somente os próprios dados, garantido no banco por Row Level Security, e não apenas escondendo telas.
- Senhas ficam sob responsabilidade do Supabase Auth, com hash no servidor.
- Não existe conta nem painel de administrador para ler dados de outras usuárias.
- Nenhum dado pessoal, segredo, chave secreta ou conversa está neste repositório.
- A exclusão de conta apaga atendimentos, despesas, perfil e o acesso da própria usuária.
