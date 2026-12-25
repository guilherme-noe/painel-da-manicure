# Painel da Manicure 💅

Painel simples pra manicure saber **quanto recebeu, quanto gastou e quanto sobrou de verdade** — e lembrar quem atendeu, quando e por quanto.

**🔗 No ar:** https://painel-alexsandra-noe.vercel.app/

## O que faz

- **Resumo** — recebido hoje, nos últimos 7 e 30 dias, por mês e por ano; Recebi, Gastei e Sobrou bem visíveis; clientes fidelizadas (⭐ a partir de 5 atendimentos), quem mais pagou e ticket médio
- **Clientes** — cadastro rápido de atendimento (quem, serviço, valor, dia), histórico por cliente, "fazer de novo", editar e excluir
- **Despesas** — registro de gastos pra conta do lucro fechar
- **Eu** — nome que aparece no painel, trocar senha, exportar dados, instalar o app, sair e excluir a conta
- **PWA instalável** — ícone na tela inicial, abre como aplicativo, funciona offline no básico
- **Sem conta** — dá pra usar sem cadastro, com aviso claro de que os dados ficam só no aparelho

## Segurança

- Conta com **Google ou email e senha** via Supabase Auth — senha guardada com **hash no servidor**, nunca no código nem no navegador
- **Row Level Security (RLS)** no Postgres: cada conta só lê, cria, edita e exclui os próprios registros (`auth.uid() = user_id`)
- Chaves só em **variáveis de ambiente**; no navegador vai apenas a chave pública (anon/publishable), que é pública por design — quem protege é o RLS
- Nenhum dado pessoal, segredo ou chave secreta no repositório
- Consultas parametrizadas pelo cliente do Supabase (sem SQL montado por concatenação), validação de entrada e escape de todo texto exibido
- Sem painel de administrador: ninguém vê os dados de outra manicure

## Stack

- HTML, CSS e JavaScript (módulos ES), sem framework e sem build
- [Supabase](https://supabase.com) — Auth + Postgres com RLS
- [Vercel](https://vercel.com) — hospedagem e variáveis de ambiente
- PWA — `manifest.webmanifest` + service worker

## Estrutura (SOLID)

```text
src/js/
  domain.js        regras puras: dinheiro, períodos, estatísticas, validação
  repositories.js  interface de dados + adaptadores (aparelho / Supabase)
  auth.js          autenticação Supabase
  views.js         telas
  pwa.js           registro do service worker e instalação
  app.js           controlador
api/config.js      entrega as chaves públicas lidas das variáveis de ambiente
supabase/schema.sql  tabelas, índices, RLS e exclusão da própria conta
tests/             testes das regras de domínio
```

A interface não conhece o Supabase diretamente: ela fala com uma interface de repositório, e o adaptador muda conforme o modo (sem conta = aparelho; com conta = Supabase).

## Rodar local

```bash
npm start   # serve em http://localhost:4173
npm test    # testes de domínio
```

Sem as variáveis de ambiente, o modo sem conta funciona; o login precisa do Supabase configurado.

## Variáveis de ambiente (Vercel)

Veja [`.env.example`](.env.example):

- `SUPABASE_URL` — URL do projeto Supabase
- `SUPABASE_ANON_KEY` — chave pública (anon/publishable)

## Banco de dados

Aplique [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor do Supabase: cria `profiles`, `attendances` e `expenses`, liga o RLS com políticas por usuária e a função de excluir a própria conta.

## Deploy

Importe o repositório na Vercel, cadastre as variáveis de ambiente acima e publique. Nenhum comando de build é necessário.
