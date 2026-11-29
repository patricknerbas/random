# Morada

A vitrine do corretor no link da bio. O corretor cadastra o perfil (nome, CRECI, WhatsApp) e os imóveis no painel; o cliente abre `.../nome-do-corretor`, filtra por venda, aluguel e quartos, vê as fotos e chama no WhatsApp com a mensagem pronta.

**Stack:** Next.js 16 (App Router) · Prisma 6 · Postgres, Auth e Storage do Supabase · Vercel (projeto `morada`, Root Directory `morada`).

| Rota | O que é |
|---|---|
| `/` | Apresentação |
| `/entrar` | Login por link mágico (e-mail) |
| `/painel` | Perfil e cadastro de imóveis (precisa de login) |
| `/[nome]` | Vitrine pública do corretor |

## Onde mexer

- **Marca** (nome, cores, textos da página inicial): `lib/brand.ts`.
- **Campos do imóvel, filtros, rótulos e dicas de foto:** `lib/niches.ts`. Os campos ficam em `Car.specs` (JSON), então incluir um campo novo não precisa de migração.
- **Banco:** `prisma/schema.prisma`. Os nomes de tabela `Dealer` (corretor) e `Car` (imóvel) vêm da primeira versão do projeto.

## Configuração

1. **Supabase:** rode `supabase/setup.sql` (bucket público de fotos + permissões só na pasta do próprio usuário). Em *Authentication → URL Configuration*, Site URL = endereço do site e Redirect URL = `<endereço>/**`.
2. **Variáveis** (veja `.env.example`): `DATABASE_URL` (pooler, porta 6543), `DIRECT_URL` (porta 5432), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. **Banco:** `npm install && npm run db:migrate`.

## Desenvolvimento

```bash
cp .env.example .env
npm install
npm run dev            # http://localhost:3000
```

`npm run typecheck` verifica os tipos; `npm run build` faz o build de produção.

## Como funciona

- **Login:** Supabase Auth com link mágico. `proxy.ts` mantém a sessão.
- **Dados:** cada corretor pertence a um usuário do Supabase (`userId`). As ações do servidor (`app/painel/actions.ts`) conferem o dono antes de salvar ou excluir. As tabelas têm RLS ligado sem políticas: só o app (usuário `prisma`) lê e grava.
- **Fotos:** reduzidas no celular (~1600 px) e enviadas direto ao Storage em `car-photos/{userId}/...`. O banco guarda o caminho e a ordem (posição 0 = capa).
- **Vitrine:** gerada no servidor, atualizada a cada minuto e na hora em que o corretor salva. Se quem abre é o dono, aparece o menu do painel embaixo.
