# Painel da Manicure

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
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

- **Resumo financeiro** — acompanhamento dos valores recebidos hoje, nos últimos 7 e 30 dias, no mês e no ano, incluindo receitas, despesas e saldo.
- **Registro de atendimentos** — cadastro de clientes, serviços realizados, valores e datas de cada atendimento.
- **Histórico de clientes** — consulta aos serviços realizados, datas dos atendimentos, frequência de visitas e valor total pago por cada cliente.
- **Fidelização de clientes** — identificação de clientes recorrentes a partir de 5 atendimentos, com indicadores de frequência, maiores valores movimentados e ticket médio.
- **Controle de despesas** — registro e consulta de gastos por data e período, permitindo acompanhar as despesas e o saldo restante.
- **Edição e repetição de atendimentos** — alteração e exclusão de registros com confirmação, além da possibilidade de repetir atendimentos anteriores sem refazer todo o cadastro.
- **Conta ou modo visitante** — com conta, os dados são sincronizados na nuvem e separados por usuário; sem cadastro, ficam armazenados localmente no dispositivo.
- **Instalação como aplicativo (PWA)** — instalação com ícone próprio na tela inicial do celular e abertura em tela cheia.
- **Lembrete diário** — notificação no horário escolhido na aba Eu, pra não esquecer de registrar clientes e ganhos; dá pra ativar, mudar o horário, testar e desligar.

## Tecnologias utilizadas

- **JavaScript** — aplicação em módulos, sem framework.
- **PWA** — instalação na tela inicial, ícone próprio e uso como aplicativo.
- **Supabase** — autenticação e banco de dados.
- **Vercel** — hospedagem e variáveis de ambiente.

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
- **Web Push** — lembrete enviado pelo servidor com chaves VAPID, chega com o aplicativo fechado; a chave privada fica só nas variáveis da Vercel e o disparador é protegido por segredo.
- **Testes de domínio** — regras de dinheiro, períodos, estatísticas, fidelização e validação cobertas por testes automatizados.

## Estrutura do projeto

```text
painel-da-manicure/
├── index.html                 # entrada da aplicação
├── manifest.webmanifest       # nome, tema e ícones do PWA
├── sw.js                      # service worker e cache offline
├── package.json               # scripts de execução e testes
├── vercel.json                # hospedagem e cabeçalhos de segurança
├── .gitignore                 # impede subir arquivos locais e segredos
├── api/
│   ├── config.js              # lê as variáveis da Vercel e entrega as chaves públicas ao navegador
│   └── send-reminders.js      # disparador do lembrete diário (Web Push)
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
│       ├── push.js            # permissão e assinatura das notificações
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

1. Clone o repositório e entre na pasta do projeto:

   ```bash
   git clone https://github.com/guilhermenoe2020-netizen/painel-da-manicure.git
   cd painel-da-manicure
   ```

2. Para testar rápido no seu computador, sem conta e sem banco, suba um servidor local dentro dessa pasta:

   ```bash
   npx serve .
   ```

   ou, se preferir Python:

   ```bash
   python3 -m http.server 8000
   ```

   Abra no navegador o endereço que aparecer no terminal e use o **usar sem conta**. Nesse modo, os dados ficam salvos só no navegador do aparelho.

3. Para usar com conta e dados na nuvem, crie um projeto gratuito no [Supabase](https://supabase.com/) e aplique o arquivo `supabase/schema.sql` no SQL Editor dele. Isso cria as tabelas e a segurança por usuário.

4. Publique o repositório na [Vercel](https://vercel.com/) e, nas configurações do projeto na Vercel, cadastre as variáveis de ambiente com os valores do seu Supabase:

   ```env
   SUPABASE_URL=https://seu-projeto.supabase.co
   SUPABASE_ANON_KEY=sua-chave-publica
   VAPID_PUBLIC_KEY=sua-chave-vapid-publica
   VAPID_PRIVATE_KEY=sua-chave-vapid-privada
   CRON_SECRET=um-segredo-longo-aleatorio
   ```

   As chaves VAPID e o `CRON_SECRET` servem pro lembrete diário. Depois de aplicar o `schema.sql`, grave no Supabase só o hash do segredo, como mostra o comentário no próprio arquivo.

   Não existe arquivo de variáveis no código: os valores ficam só na Vercel. O arquivo `api/config.js` lê essas variáveis no servidor e entrega ao navegador apenas a URL e a chave pública, que é protegida pelas regras do banco. Nenhuma chave secreta vai para o código, para o repositório ou para o navegador.

5. No Supabase, em Authentication, coloque o endereço publicado na Vercel como Site URL e adicione esse mesmo endereço, seguido de `/**`, nas Redirect URLs. Assim, a confirmação de email e a recuperação de senha voltam para o seu site.
