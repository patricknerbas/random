# Giro

Vitrine de carros para o link da bio. O lojista cadastra a loja e os carros no painel; o cliente abre `giro.../nome-da-loja`, vê as fotos e chama no WhatsApp.

**Stack:** Next.js 16 (App Router) · Prisma 6 · Postgres, Auth e Storage do Supabase · Vercel.

| Rota | O que é |
|---|---|
| `/` | Apresentação do Giro |
| `/entrar` | Login do lojista por link mágico (e-mail) |
| `/painel` | Dados da loja e cadastro de carros (precisa de login) |
| `/[loja]` | Vitrine pública, ex.: `/autoprime` |

## Configuração (uma vez)

1. **Supabase:** crie um projeto.
   - *SQL Editor*: rode `supabase/setup.sql` (bucket público `car-photos` + permissões de envio só na pasta do próprio lojista).
   - *Authentication → URL Configuration*: em **Site URL** coloque o endereço do Vercel (ex.: `https://giro-xxx.vercel.app`) e em **Redirect URLs** adicione `https://giro-xxx.vercel.app/auth/callback` (e `http://localhost:3000/auth/callback` para desenvolvimento).
2. **Variáveis de ambiente** (veja `.env.example`): `DATABASE_URL` (pooler, porta 6543), `DIRECT_URL` (porta 5432), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. **Banco:** `npm install && npm run db:migrate` (aplica `prisma/migrations`).
4. **Vercel:** *Add New → Project*, importe este repositório e em **Root Directory** escolha `giro`. Coloque as 4 variáveis em *Settings → Environment Variables* e faça o deploy.

## Desenvolvimento

```bash
cp .env.example .env   # preencha com os dados do Supabase
npm install
npm run db:migrate
npm run dev            # http://localhost:3000
```

`npm run typecheck` verifica os tipos; `npm run build` faz o build de produção.

## Como funciona

- **Login:** Supabase Auth com link mágico. `proxy.ts` mantém a sessão; o painel lê o usuário no servidor.
- **Dados:** cada `Dealer` pertence a um usuário do Supabase (`userId`). As ações do servidor (`app/painel/actions.ts`) conferem o dono antes de salvar ou excluir.
- **Fotos:** reduzidas no celular (~1600 px), enviadas direto ao Storage em `car-photos/{userId}/...`. O banco guarda só o caminho e a ordem (posição 0 = capa). Fotos removidas ou de carros excluídos são apagadas do Storage.
- **Vitrine:** página do servidor lida via Prisma, atualizada a cada minuto e na hora em que o lojista salva.
