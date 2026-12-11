# MYFRAME — Guia de Engenharia para Agentes

## 1. Visão Geral e Escopo
- **Produto:** Marketplace regional brasileiro de fotografia de eventos (marca própria, sem white-label, sem reconhecimento facial no MVP).
- **Fonte da verdade:** `prisma/schema.prisma`, `docs/architecture/` e `docs/EXTERNAL_SETUP_GUIDE.md`. Não invente tabelas, enums (`snake_case`) ou regras jurídicas hardcoded (use `platform_settings`).

## 2. Stack e Convenções
- **Framework:** Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9.3`.
- **Estilo:** Tailwind CSS `4.3.5` com **tema claro padrão** definido em `src/app/globals.css` (`#f8fafc` fundo, `#ffffff` card, `#4f46e5` primária, `#0f172a` texto). Use tokens semânticos (`bg-background`, `bg-card`, `text-foreground`, `text-primary`, `border-border`) e os primitivos de `src/components/ui/`.
- **Banco e ORM:** PostgreSQL (Neon) + Prisma `7.10.1` (`@prisma/adapter-pg`, client em `src/generated/prisma`, config em `prisma.config.ts`). Nunca remover o schema `pgboss` do banco.
- **Auth:** Better Auth `1.7.30` (`src/modules/auth/auth.ts`) com sessão persistente de 30 dias e `trustedOrigins` dinâmico para Vercel.
- **Storage / Mídia / Fila:** Cloudflare R2 (`@aws-sdk/client-s3`), `sharp` (`serverExternalPackages: ["sharp"]` em `next.config.ts`), `pg-boss` (`src/worker/index.ts`).

## 3. Segurança, Papéis e Isolamento
- **Papéis:** `buyer`, `photographer`, `admin`.
- **Isolamento:** fotógrafos acessam apenas os próprios eventos, álbuns e vendas.
- **Modo Visão Global (`/admin/visao-global`, `/api/admin/global-overview`, `getSessionPhotographerOrAdmin`):** **exclusivo para `role === "admin"`** (`403` na API / `redirect` no servidor para qualquer outro papel).
- **Topo conectado:** usar `PublicHeader` / `PhotographerHeader` com `UserAccountMenu` (`useSession`) para manter a conta conectada visível em todo o site.
- **Originais privados:** `originals-private` nunca deve ser público. Prévias e thumbs levam marca d'água nos pixels e remoção de EXIF/GPS.
- **Storage opcional em dev/demo:** `S3_ENDPOINT` vazio mantém `/api/health` saudável e usa assets em `public/demo/` + `/api/downloads/local`.

## 4. Pagamentos e LGPD
- **MVP Pix:** `PAYMENT_PROVIDER=mock` para testes grátis; `mercado_pago` para Sandbox/Produção. Tratar MED/devoluções revogando `download_grants`.
- **Takedown LGPD (`/api/takedown`):** ocultar foto da vitrine sem apagar registros financeiros (`ON DELETE RESTRICT`).

## 5. Verificação e Deploy
- Antes de concluir qualquer alteração de código, rode e valide:
  - `npm run typecheck`
  - `npm run build`
- **Vercel:** `postinstall` executa `prisma generate`; `next.config.ts` omite `output: "standalone"` quando `process.env.VERCEL` está ativo.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
