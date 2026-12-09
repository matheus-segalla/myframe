# Decisões Tecnológicas e Arquiteturais (ADRs Consolidados)

> **Projeto:** Marketplace Regional Brasileiro de Fotografias de Eventos (Marca Própria)  
> **Fase:** Fase 1 — Pesquisa e Arquitetura (Baseline Oficial Consolidada)  
> **Data de referência das fontes:** 08/12/2026  
> **Legenda de rigor:** `[FATO]` = verificado em documentação/tabelas oficiais em 08/12/2026; `[ESTIMATIVA]` = projeção técnica ou financeira; `[HIPÓTESE]` = premissa de produto/negócio a validar em campo.

---

## Resumo Executivo da Stack Oficial (MVP v1)

| Camada | Escolha Oficial | Objetivo Principal |
| :--- | :--- | :--- |
| **Arquitetura** | Monólito Modular Full-Stack + Worker Assíncrono | Produtividade máxima, zero CORS, evolução sem reescrita |
| **Frontend / BFF** | Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript, Tailwind CSS v4, shadcn/ui | SEO/Open Graph (WhatsApp/Google) + UX mobile-first + 1 codebase |
| **Estado / Galeria** | TanStack Query v5 + Zustand v5 + `@tanstack/react-virtual` v3 | Grade com milhares de fotos sem travar mobile 4G/iOS/Android |
| **Camada HTTP** | Server Components (SEO/shell público) + Route Handlers REST/JSON (`/api/...`) | Limite claro de camadas sem misturar Server Actions com TanStack Query |
| **Banco de Dados** | PostgreSQL gerenciado (**Neon Free `sa-east-1` R$ 0** em dev → **Neon Launch** em Produção) | ACID financeiro, `JSONB`, baixa latência SP, custo fixo mínimo |
| **ORM** | **Prisma ORM `7.10.1`** (`prisma.config.ts` + `@prisma/adapter-pg`) | Schema declarativo legível para fundador + LLMs, Prisma Migrate e Studio |
| **Autenticação** | **Better Auth `1.7.30`** no PostgreSQL (Email + Senha + Reset no MVP v1) | $0/MAU, FKs diretas no DB, sem vendor lock-in; Guest Checkout p/ comprador |
| **Upload & Storage** | **Cloudflare R2** (Free 10 GB na Etapa 1.2 → Pago em Prod; 2 buckets) + **CDN** + **Uppy** | Zero egress, upload direto browser→R2, Single-PUT ≤15 MB / Multipart >15 MB |
| **Fila & Imagens** | **`pg-boss` `12.41.0`** (no PostgreSQL) + Worker Node.js/TS com **`Sharp` `0.35.6`** | Zero Redis no MVP, atomicidade banco+fila, marca d'água server-side |
| **Hospedagem** | **Local (Neon Free R$ 0 + GitHub)** → **Staging/Produção (Fly.io `gru`)** | Separação rigorosa de ambientes; worker inicial simples sem scale-to-zero na Etapa 1 |
| **Pagamentos** | **Mercado Pago Marketplace (Split 1:1)** via OAuth + `PaymentProvider` | **100% Pix no MVP v1** (`10% + gateway` padrão, `0%` piloto), suporte a MED/falhas |
| **E-mail Transacional** | **Modo Console (Local)** → **Resend `6.42.0`** (SPF/DKIM/DMARC em Staging/Prod) | Entrega do link mágico de download e recuperação de pedidos |
| **IA & Busca Vetorial** | **Nenhuma no MVP** (Fase 2+: Gemini API Paid Tier + `pgvector`) | Proteger orçamento, foco em validação de vendas e compliance LGPD |

---

## Matriz de Versões Estáveis Compatíveis (Verificada no Registry npm em 08/12/2026)

> **Ambiente local verificado:** Node.js `v24.18.0`, npm `11.16.0`.  
> **Nota de risco:** `prisma@latest` no npm aponta para **`8.0.0-rc.42` (pré-lançamento RC)**. Fixar obrigatoriamente **`7.10.1`** (`dist-tag: prev`), que casa com `@prisma/adapter-pg@7.10.1` e `better-auth@1.7.30` (`prisma ^5 || ^6 || ^7`).

| Pacote / Runtime | Versão Fixa Recomendada | Compatibilidade / Observação Crítica Verificada |
|---|---|---|
| **Node.js** | **24.x LTS** (mínimo `>=22.12.0`) | Obrigatório `>=22.12.0` por `pg-boss@12.41.0`. `next@16.5.1` pede `>=20.9.0`; `prisma@7.10.1` pede `^20.19 \|\| ^22.12 \|\| >=24.0`. |
| **Next.js** | `16.5.1` | Peers: `react ^19.0.0`, `react-dom ^19.0.0`. |
| **React / React DOM** | `19.3.1` | Compatível com Next.js `16.5.1`, Better Auth, TanStack, Zustand e Lightbox. |
| **TypeScript** | `^5.9.x` *(ou validar `7.0.2` no Passo B)* | `typescript@latest` já é `7.0.2` (`@prisma/client@7.10.1` exige `>=5.4.0`). Validar compatibilidade de `7.0.2` com Next/ESLint no Passo B ou manter `5.x` estável. |
| **Tailwind CSS** | `4.3.5` | CSS-first (`@theme`), compatível com `shadcn@4.24.1`. |
| **shadcn (CLI)** | `4.24.1` | Suporte nativo a React 19 + Tailwind CSS v4. |
| **Prisma ORM** | **`7.10.1`** (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | **Pin obrigatório** (`prev`). Usa `prisma.config.ts` + `provider = "prisma-client"` + `PrismaPg`. |
| **pg** | `8.23.1` | Satisfaz peer `pg ^8.0.0` do Better Auth e `@prisma/adapter-pg`. |
| **Better Auth** | **`1.7.30`** (`better-auth` + `@better-auth/prisma-adapter`) | Peers: `next ^16.0.0`, `react ^19.0.0`, `prisma ^7.0.0`, `@prisma/client ^7.0.0`, `pg ^8.0.0`. |
| **pg-boss** | **`12.41.0`** | Requer `node >=22.12.0`. Cria schema `pgboss` (manter `schema.prisma` restrito a `public`). |
| **Sharp** | `0.35.6` | Processamento de imagens no Worker Node.js. |
| **TanStack Query / Virtual** | `5.108.7` / `3.14.32` | Peers compatíveis com React `19.x`. |
| **Zustand** | `5.1.0` | Peers: `react >=18.0.0`. |
| **Uppy** | `@uppy/core@6.3.2` + `@uppy/aws-s3@6.3.1` | Peer `@uppy/core ^6.3.1` satisfeito. |
| **Lightbox** | `yet-another-react-lightbox@3.33.1` | Peers compatíveis com React `19.x`. |
| **AWS SDK (S3/R2/MinIO)** | `@aws-sdk/client-s3@3.1186.0` + `@aws-sdk/s3-request-presigner@3.1186.0` | Compatível com MinIO (Local) e Cloudflare R2 (Staging/Produção). |
| **Zod / Resend / tsx** | `4.6.7` / `6.42.0` / `4.23.15` | Validação HTTP/config, e-mail transacional e execução do Worker TS. |

---

## Decisões Tecnológicas (Matriz de 7 Pontos)

### ADR-01 — Arquitetura Geral, Topologia e Separação de Ambientes

1. **Tecnologia Recomendada:** **Monólito Modular Full-Stack** em Next.js `16.5.1` (`output: "standalone"`) com módulos de domínio isolados (`src/modules/<dominio>`) **+ 1 Worker Node.js/TS dedicado (`src/worker/`)**, operando com separação rigorosa de **3 ambientes**:
   - **Local (R$ 0):** Neon Free (`sa-east-1`) + Modo Console de e-mail + R2 Free na Etapa 1.2 + gateway mock/sandbox + processo worker local simples *(sem Docker obrigatório; `docker-compose.yml` mantido apenas como alternativa opcional offline)*.
   - **Staging (custo controlado):** Neon Free (`sa-east-1`) + Cloudflare R2 Free (10 GB) + Resend Free + Sandbox real do Mercado Pago + deploy sob demanda.
   - **Produção (custos reais):** Fly.io `gru` (`web` + `worker` no mesmo `fly.toml`), ativada **somente** após validação comercial, contábil, jurídica e homologação do gateway.
2. **Alternativas Avaliadas:** (a) Microsserviços; (b) Next.js na Vercel/Cloudflare Pages + API dedicada em NestJS/Fastify/Hono no Fly.io/Railway; (c) VPS única gerenciada manualmente (Hetzner + Coolify).
3. **Vantagens:**
   - Um único repositório TypeScript, um único deploy e zero configuração de CORS entre frontend e backend.
   - Desenvolvimento local 100% gratuito sem depender de serviços pagos na nuvem.
   - Worker roda em processo próprio (sem limites de timeout/memória de serverless). *(Nota: otimizações de scale-to-zero/hibernação do worker no Fly.io exigem prova técnica dedicada antes de Produção — fora da Etapa 1).*
   - Domínio isolado em `src/modules/*` (sem dependência de `NextRequest`) permite extrair uma API dedicada (Hono/Fastify) no futuro sem reescrever regras de negócio.
4. **Desvantagens:**
   - Exige disciplina arquitetural para não vazar lógica de negócio para dentro de componentes React ou `route.ts`.
   - Região `gru` do Fly.io possui prêmio de preço (~62% acima de regiões EUA) `[FATO: fly.io/docs/about/pricing, 08/12/2026]` e exige familiaridade básica com `Dockerfile`/`flyctl` na transição para Staging/Produção.
5. **Complexidade:** **Baixa–Média** (1 app `web` + 1 processo `worker` no mesmo projeto).
6. **Custo Estimado:** **R$ 0/mês** no desenvolvimento local; **US$ 0–5/mês** em Staging sob demanda; `[ESTIMATIVA]` **US$ 13–17/mês** de compute em Produção inicial (`web` + `worker` contínuo mínimo em `gru`, detalhado em `INFRASTRUCTURE_COSTS.md`).
7. **Justificativa:** Evita o custo fixo obrigatório da Vercel Pro (US$ 20/mês, já que Vercel Hobby proíbe uso comercial `[FATO: vercel.com/pricing, 08/12/2026]`), evita as restrições de Edge runtime do Cloudflare Pages com Prisma/Better Auth/Node.js e protege o fundador solo de gastar dinheiro antes de validar o produto localmente.

---

### ADR-02 — Frontend Web, Estilização, Estado e Galeria Mobile-First

1. **Tecnologia Recomendada:** **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui + TanStack Query v5 + Zustand v5 + `@tanstack/react-virtual` v3**.
2. **Alternativas Avaliadas:** React + Vite (SPA puro), Astro, React Router v7/v8 (Remix), Material UI / Ant Design, Redux Toolkit.
3. **Vantagens:**
   - SSR/ISR nativo no Next.js garante **SEO das páginas de eventos** e **Open Graph/preview rico no WhatsApp e Instagram** (principal canal orgânico de vendas no Brasil `[HIPÓTESE]`).
   - `shadcn/ui` (compatível com Tailwind v4 e React 19 `[FATO: shadcn.com, 08/12/2026]`) copia componentes acessíveis direto para o repositório (zero lock-in e excelente qualidade na geração assistida por IA).
   - Separação limpa de estado: TanStack Query para dados remotos (`useInfiniteQuery` cursor-based, polling de Pix e status de lote) e Zustand (~1 KB) para carrinho persistido em `localStorage` e seleção de fotos sem re-renderizar a grade inteira.
   - `@tanstack/react-virtual` mantém ~20–40 elementos `<img>` no DOM mesmo em galerias com 3.000+ fotos, prevenindo crashes de memória (OOM) em Safari iOS e Android de entrada.
4. **Desvantagens:**
   - Exige disciplina para separar Server Components (SEO/shell público) de Client Components (galeria virtualizada, uploader, lightbox, checkout).
   - Tabelas administrativas avançadas precisam ser montadas com componentes leves (ex: TanStack Table) em vez de prontas como no Ant Design.
5. **Complexidade:** **Baixa–Média**.
6. **Custo Estimado:** **US$ 0** em licenças (100% open-source); hospedagem inclusa no container `web` (ADR-01).
7. **Justificativa:** SPAs puros prejudicam compartilhamento no WhatsApp e SEO local; frameworks UI pesados inflam o bundle em redes 4G brasileiras. A stack escolhida combina visual comercial de alto nível, performance extrema em galerias grandes e altíssima produtividade com assistência de IA.

---

### ADR-03 — Camada de Backend e Disciplina de Comunicação entre Módulos

1. **Tecnologia Recomendada:** **Node.js (LTS) + TypeScript** com **Next.js Route Handlers REST/JSON (`/api/...`)** + **Validação com Zod** + **Módulos de Domínio Puros (`src/modules/<dominio>`)**.
2. **Alternativas Avaliadas:** NestJS (com Fastify/Express), Hono standalone, Fastify standalone, Next.js Server Actions para todas as mutações.
3. **Vantagens:**
   - Evita misturar Server Actions com TanStack Query (elimina conflitos de cache e facilita depuração de requisições HTTP no DevTools).
   - Route Handlers são ideais para webhooks do Mercado Pago, geração em lote de presigned URLs (`check-hashes`, `presign-batch`, `complete-batch`) e emissão de `DownloadGrants`.
   - Módulos (`auth`, `events`, `uploads`, `catalog`, `orders`, `payments`, `downloads`, `takedown`) comunicam-se via interfaces TypeScript públicas (`index.ts`) no mesmo processo e via fila `pg-boss` para tarefas assíncronas.
4. **Desvantagens:**
   - Não impõe injeção de dependência automática como NestJS (exige convenção simples e documentada de pastas).
   - Throughput HTTP bruto inferior a Hono/Fastify puro sob cargas massivas `[FATO: benchmarks Next.js vs Hono/Fastify, 2026]` — irrelevante na escala regional (dezenas a centenas de requisições/s, já que mídia pesada vai direto ao R2/CDN).
5. **Complexidade:** **Baixa**.
6. **Custo Estimado:** **US$ 0** em licenças; acoplado ao container `web` (ADR-01).
7. **Justificativa:** NestJS introduz boilerplate excessivo (módulos, decorators, DI, DTOs duplicados) para um fundador solo aprendendo dev. Se no futuro surgir app mobile nativo ou API pública, `src/modules/*` pode ser exposto via Hono/Fastify em poucos dias sem reescrever regras de negócio.

---

### ADR-04 — Banco de Dados Relacional e Hospedagem Gerenciada

1. **Tecnologia Recomendada:** **PostgreSQL 16/17** hospedado no **Neon Launch (`sa-east-1`, São Paulo)**.
2. **Alternativas Avaliadas:** Supabase Pro (`sa-east-1`), Railway Postgres (EUA), RDS PostgreSQL (AWS), MySQL/PlanetScale.
3. **Vantagens:**
   - Consistência **ACID** obrigatória para pedidos, pagamentos, split, idempotência de webhooks e emissão de downloads.
   - Suporte nativo a `JSONB` (regras futuras de pacotes), índices parciais/compostos, fila `pg-boss` e extensão `pgvector` quando a IA entrar na Fase 2+.
   - **Neon Launch** cobra por uso sem taxa fixa mensal (~US$ 0,106/CU-h + US$ 0,35/GB-mês, com Free Tier de 1 GB e 100 CU-h/mês para dev/staging `[FATO: neon.com, 08/12/2026]`), mantendo o custo do banco em **~US$ 5–12/mês** no MVP e dentro da meta financeira do projeto (`< R$ 150/mês` de custo fixo).
   - Branching de banco no Neon facilita testes seguros de migrações para um fundador iniciante.
4. **Desvantagens:**
   - Scale-to-zero no Neon pode gerar cold start de ~500 ms–1s na primeira query após inatividade (mitigável desativando suspend no horário de pico ou mantendo keep-alive leve).
   - Não inclui Auth/Dashboard de Storage prontos como o Supabase (resolvido por Better Auth + R2).
5. **Complexidade:** **Baixa** (100% gerenciado, backups/point-in-time restore inclusos).
6. **Custo Estimado:** `[FATO + ESTIMATIVA]` **US$ 5–12/mês** no MVP (5–20 fotógrafos) no Neon Launch `sa-east-1`; **US$ 25–45/mês** em 50–100 fotógrafos. *(Alternativa registrada em `OPEN_QUESTIONS.md`: Supabase Pro a US$ 25/mês fixos em `sa-east-1` com 8 GB DB e backups diários `[FATO: supabase.com/pricing, 08/12/2026]`, caso o fundador prefira unificar DB + Auth.)*
7. **Justificativa:** PostgreSQL é o banco mais versátil para o projeto (transacional + fila `pg-boss` + futuro `pgvector`). Neon Launch oferece região em São Paulo com custo inicial 50–70% menor que Supabase Pro, respeitando a restrição de orçamento limitado no lançamento.

---

### ADR-05 — ORM e Gestão de Migrações

1. **Tecnologia Recomendada:** **Prisma ORM `7.10.1`** (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) configurado via **`prisma.config.ts`** e `provider = "prisma-client"`. *(Fixado em `7.10.1` porque `latest` no npm aponta para `8.0.0-rc.42`.)*
2. **Alternativas Avaliadas:** Drizzle ORM, Kysely, TypeORM, SQL puro (`pg`).
3. **Vantagens:**
   - `[FATO: prisma.io / npm 08/12/2026]` A v7 substituiu o antigo motor binário Rust pesado por núcleo TypeScript/WASM + driver adapter nativo (`PrismaPg`), reduzindo tamanho de bundle e cold starts.
   - Schema declarativo (`schema.prisma`) extremamente legível para fundadores aprendendo dev e altamente preciso na geração de código por LLMs.
   - `Prisma Migrate` oferece fluxo seguro e versionado de migrações SQL + **Prisma Studio** (interface visual local para auditar pedidos, fotos e webhooks sem escrever SQL).
4. **Desvantagens:**
   - Exige etapa de geração de tipos (`prisma generate`) no build e configuração explícita da URL em `prisma.config.ts`.
   - Queries analíticas muito complexas podem exigir `$queryRaw`.
   - **Atenção obrigatória com `pg-boss`:** o `pg-boss` cria seu próprio schema (`pgboss`) no PostgreSQL; manter o `schema.prisma` restrito ao schema `public` para evitar que `prisma migrate` tente remover tabelas da fila (ou declarar `tables.external` no `prisma.config.ts` caso `multiSchema` seja ativado no futuro).
5. **Complexidade:** **Baixa**.
6. **Custo Estimado:** **US$ 0** (open-source; não usar Prisma Accelerate/Pulse no MVP).
7. **Justificativa:** Drizzle ORM (~7,4 KB, SQL-first `[FATO: comparativos 2026]`) é excelente para equipes seniores em SQL ou Edge runtimes; porém, como rodamos em container Node.js (`Fly.io`) com um fundador em curva de aprendizado, a ergonomia, segurança de migrações e visualização do Prisma v7 reduzem drasticamente bugs e tempo de desenvolvimento.

---

### ADR-06 — Autenticação, Autorização e Isolamento Multi-Tenant

1. **Tecnologia Recomendada:** **Better Auth** (open-source, MIT, rodando acoplado ao PostgreSQL via adapter do Prisma). No MVP v1: **Email + Senha + Reset de senha** apenas para Fotógrafos e Admin; **Guest Checkout** (sem conta obrigatória) para compradores, com link mágico de pedido por e-mail.
2. **Alternativas Avaliadas:** Supabase Auth, Clerk, Auth.js (NextAuth), implementação própria de JWT.
3. **Vantagens:**
   - `[FATO: better-auth.com, 08/12/2026]` Licença MIT, **US$ 0 por MAU** (sem risco de conta explodir em eventos virais com milhares de acessos).
   - Dados de usuário residem 100% no seu PostgreSQL (FKs diretas com `PhotographerProfiles`, governança LGPD simplificada).
   - Extensível no futuro (OAuth Google, 2FA, plugin `organization`) sem trocar de provedor.
4. **Desvantagens:**
   - Não oferece telas de login hospedadas prontas como o Clerk (exige 3 formulários simples em shadcn/ui: login, cadastro de fotógrafo e esqueci minha senha).
5. **Complexidade:** **Baixa–Média**.
6. **Custo Estimado:** **US$ 0/mês** `[FATO: better-auth.com, 08/12/2026]`. *(Comparativo: Clerk Pro US$ 25/mês + US$ 0,02/MRU excedente; Supabase Pro US$ 25/mês `[FATO: idppricing.com / supabase.com, 08/12/2026]`.)*
7. **Justificativa:** Elimina custo fixo/variável por usuário e evita o risco crítico de segurança de implementar JWT/sessões manualmente. Ativar apenas Email + Senha no MVP v1 mantém o escopo enxuto (apenas 5–20 fotógrafos + 1 admin fazem login no lançamento).

---

### ADR-07 — Upload em Massa, Object Storage e CDN

1. **Tecnologia Recomendada:** **Cloudflare R2** (Free Tier 10 GB na Etapa 1.2 → Produção; 2 buckets: `originals-private` 100% privado e `previews-public` atrás da **Cloudflare CDN**) + **Uppy (`@uppy/aws-s3`)** no navegador com **Single-PUT para arquivos ≤ 15 MB** e **S3 Multipart apenas > 15 MB**, **SHA-256 sob demanda em Web Worker** (fila de 4 arquivos paralelos) e política configurável **`original_metadata_policy`** (`preserve_original` | `strip_gps` | `strip_all_exif`, padrão inicial `preserve_original`).
2. **Alternativas Avaliadas:** AWS S3 (`sa-east-1`) + CloudFront, Backblaze B2 + Cloudflare, Supabase Storage, DigitalOcean Spaces, protocolo TUS (`tusd`), upload via servidor Node/Multer.
3. **Vantagens:**
   - **Zero egress (US$ 0,00/GB)** `[FATO: developers.cloudflare.com/r2/pricing, 08/12/2026]` protege o negócio contra picos virais de visualização de galerias e downloads originais.
   - Upload direto browser → R2 remove 100% do tráfego de mídia do container `web`.
   - Single-PUT para JPEGs comuns (≤ 15 MB) corta pela metade as operações Class A no R2 (3 ops/foto vs 6 ops no Multipart) e evita partes órfãs.
   - API 100% compatível com S3 (portabilidade futura).
4. **Desvantagens:**
   - Cloudflare anunciou reajuste do R2 de US$ 0,015 para **US$ 0,0185/GB-mês em 2027** (+23,3%) `[FATO: developers.cloudflare.com/r2/pricing, 08/12/2026]` — ainda assim, menos da metade do S3 São Paulo (US$ 0,0405/GB + US$ 0,11/GB de CloudFront).
   - Exige configurar CORS, Lifecycle Rule (24h para multiparts incompletos), GC de órfãos e chamada à **Cloudflare Cache Purge API** em casos de takedown LGPD.
5. **Complexidade:** **Média** (abstraída por Uppy no cliente + 3 endpoints em lote: `check-hashes`, `presign-batch`, `complete-batch`).
6. **Custo Estimado:** `[FATO + ESTIMATIVA]` Com retenção de **90 dias**: **~US$ 8,30/mês** (5 fotógrafos) a **~US$ 171/mês** (100 fotógrafos), com **US$ 0 de egress**.
7. **Justificativa:** Em marketplaces de fotografia, storage e tráfego de imagens dominam a fatura. R2 + CDN reduz o custo de mídia em ~70–80% frente à AWS no Brasil e resolve a dor #1 dos fotógrafos (velocidade e confiabilidade no upload pós-evento).

---

### ADR-08 — Processamento Assíncrono de Imagens e Filas

1. **Tecnologia Recomendada:** **Fila `pg-boss` (`12.41.0`) no PostgreSQL** + **Worker Node.js/TS com `Sharp` (`0.35.6`, libvips)**. Na Etapa 1, o worker possui **apenas estrutura inicial simples** (processo Node.js local junto ao Docker Compose). Otimizações de escala horizontal ou hibernação (`scale-to-zero`/acionamento remoto) ficam restritas a uma **prova técnica dedicada pré-Produção**.
2. **Alternativas Avaliadas:** BullMQ + Redis (Upstash/container), Cloudflare Queues + Cloudflare Images, AWS Lambda + Sharp.
3. **Vantagens:**
   - **Zero Redis no MVP:** `pg-boss` usa `SELECT ... FOR UPDATE SKIP LOCKED` no próprio PostgreSQL com garantias transacionais, retries com backoff e dead-letter queue.
   - `Sharp` gera **thumb ~400px WebP** e **preview ~1200px WebP** (ambos com marca d'água em tiling diagonal queimada nos pixels) em ~150–300 ms/foto `[ESTIMATIVA]`, após extrair `DateTimeOriginal` para `photos.captured_at` e remover 100% do EXIF/GPS das prévias.
   - Sem `.zip` server-side no MVP (evita estouro de RAM/OOM no container).
4. **Desvantagens:**
   - Acima de ~50 fotógrafos simultâneos, o polling da fila no Postgres pode competir por IOPS com o storefront (ponto planejado de migração da fila para Upstash Redis + BullMQ sem alterar o código do `Sharp`).
   - `Sharp` exige controle de concorrência por container (`concurrency = vCPUs`) para limitar uso de RAM (~150–250 MB/job).
   - Em produção sem prova técnica de acionamento remoto, um consumidor `pg-boss` precisa rodar em processo contínuo (não acorda de 0 máquinas via proxy HTTP).
5. **Complexidade:** **Baixa–Média**.
6. **Custo Estimado:** **R$ 0** em dev local; **US$ 0** pela fila (`pg-boss`); **~US$ 5–8/mês** para worker contínuo mínimo em Produção inicial `[ESTIMATIVA]`.
7. **Justificativa:** Mantém a infraestrutura com apenas um serviço stateful (PostgreSQL), evita custo fixo de Redis e garante proteção inviolável da marca d'água no servidor sem introduzir complexidade prematura de orquestração na Etapa 1.

---

### ADR-09 — Pagamentos e Split de Marketplace no Brasil

1. **Tecnologia Recomendada:** **Mercado Pago Marketplace (Split 1:1 via OAuth + `marketplace_fee`)** sob a invariante **`1 Order = 1 Photographer`**, encapsulado atrás de `PaymentProvider` em `src/modules/payments`. **Decisão aprovada para MVP v1:** **100% Pix (Checkout Transparente via API)** com modelo **`10% de comissão da plataforma + taxa do gateway paga pelo fotógrafo`** (`fee_model = platform_plus_gateway`, e `0%` para piloto 60d), além de suporte explícito a **MED, bloqueio cautelar e aprovação tardia (`late_approved`)**. *(Cartão na Fase 2; homologação obrigatória em Sandbox real antes de Produção.)*
2. **Alternativas Avaliadas:** Pagar.me (Split 1:N), Efí Bank (Split 1:N), Asaas (Split 1:N), Stripe Connect Brasil, repasse manual via Pix.
3. **Vantagens:**
   - `[FATO: mercadopago.com.br, 08/12/2026 — revalidar em Sandbox]` **Pix a 0,99%** (sem taxa fixa), **R$ 0/mês** fixo e aceita vendedores **CPF, MEI e CNPJ** via OAuth.
   - **Split automático desde o Dia 1** mitiga risco grave de bitributação e risco regulatório BACEN `[HIPÓTESE/JURÍDICO — validar com contador/advogado]`.
   - Fallback ativo no polling (`GET /api/orders/:id/status` consulta API do MP após ~15s em `pending`) garante liberação rápida mesmo se o webhook atrasar.
4. **Desvantagens:**
   - Split 1:1 limita cada pedido a 1 fotógrafo e requer criptografia **AES-256-GCM** para tokens OAuth + refresh proativo (expiração de 6h).
   - **Pix não é imune a disputas:** exige tratamento operacional e técnico para **MED (Mecanismo Especial de Devolução)**, bloqueio cautelar e aprovações tardias após expiração do pedido.
5. **Complexidade:** **Média** (OAuth seller + webhooks idempotentes com `x-signature` + reconsulta ativa + tratamento MED).
6. **Custo Estimado:** `[FATO — revalidar]` **R$ 0 fixo/mês**; **0,99%** no Pix (pago pelo fotógrafo no modelo `platform_plus_gateway`).
7. **Justificativa:** Única opção sem aprovação comercial demorada que combina Pix percentual baixo (<1%), split nativo e onboarding para fotógrafo CPF/MEI. A abstração `PaymentProvider` permite usar mock local no desenvolvimento R$ 0 e migrar para Split 1:N na Fase 2 se necessário.

---

### ADR-10 — E-mail Transacional

1. **Tecnologia Recomendada:** **Resend** (com domínio próprio configurado via SPF, DKIM e DMARC).
2. **Alternativas Avaliadas:** AWS SES, Postmark, Brevo, SMTP próprio.
3. **Vantagens:**
   - DX simples em TypeScript/React Email, alta entregabilidade e Free Tier generoso (até 3.000 e-mails/mês `[FATO: resend.com/pricing, 08/12/2026]`) — suficiente para centenas de pedidos/mês no MVP.
   - Viabiliza o **Guest Checkout**: entrega imediata do link mágico de download pós-Pix e fluxo *"Reenviar meus pedidos"* caso o comprador feche a aba no celular.
4. **Desvantagens:**
   - Salto de preço ao ultrapassar o Free Tier (Pro a US$ 20/mês para 50k e-mails `[FATO: resend.com/pricing, 08/12/2026]`).
5. **Complexidade:** **Baixa**.
6. **Custo Estimado:** **US$ 0/mês** no MVP (5–20 fotógrafos); **US$ 20/mês** em escala (50–100 fotógrafos) `[FATO]`.
7. **Justificativa:** Muito mais simples de configurar e manter fora de spam do que AWS SES (que exige saída de sandbox e configuração IAM/SNS) para um fundador iniciante.

---

### ADR-11 — Inteligência Artificial e Busca Vetorial (`pgvector`)

1. **Tecnologia Recomendada:** **Nenhuma IA e nenhuma indexação `pgvector` no MVP (Fase 1).** Para a **Fase 2+**: **Gemini API (Paid Tier)** (`Flash-Lite` / `Batch API` com 50% de desconto / `Gemini Embedding 2`) + Tool Calling sobre SQL parametrizado + OCR de número de peito; habilitar `pgvector` no mesmo PostgreSQL apenas quando houver busca semântica visual. **Biometria/Reconhecimento facial vetado no MVP.**
2. **Alternativas Avaliadas:** Ativar `pgvector` e busca visual no Dia 1; AWS Rekognition para reconhecimento facial; banco vetorial dedicado (Pinecone/Qdrant); modelos self-hosted em GPU.
3. **Vantagens:**
   - Custo zero de IA/RAM extra no MVP; elimina risco jurídico gravíssimo da LGPD Art. 11 (dados biométricos sensíveis) e Art. 14 (menores) antes de ter estrutura legal.
   - Caminho de evolução limpo: mesmo PostgreSQL aceita `CREATE EXTENSION vector` sem migração de banco.
4. **Desvantagens:**
   - Sem busca por selfie no Dia 1 (mitigado por **subálbuns por quadra/categoria + filtro por faixa de horário EXIF** em eventos regionais de pequeno/médio porte).
5. **Complexidade:** **Nula no MVP** (Média na Fase 2+).
6. **Custo Estimado:** **US$ 0/mês** no MVP. Detalhamento de preços oficiais da Gemini API em `AI_ROADMAP.md`.
7. **Justificativa:** Ver detalhamento completo dos 4 paradigmas de IA, custos datados e gatilhos de investimento em `docs/architecture/AI_ROADMAP.md`.

---

## Tecnologias e Padrões Descartados no MVP (e Por Quê)

| Tecnologia / Padrão | Motivo do Descarte no MVP |
| :--- | :--- |
| **Microsserviços** | Complexidade distribuída desproporcional para 1 fundador; aumenta latência, custo e tempo de debug sem benefício na escala regional. |
| **API Separada em NestJS** | Boilerplate pesado (DI/decorators), 2 pipelines de deploy, CORS e duplicação de tipos quando só existe 1 cliente web. |
| **Vercel Hobby / Pro** | Hobby proíbe uso comercial `[FATO]`; Pro custa US$ 20/mês fixos só pelo frontend, sem resolver o Worker Sharp. |
| **Cloudflare Pages p/ Full-Stack** | Edge runtime gera atrito com Node.js nativo, Prisma, Better Auth e `pg-boss`. |
| **AWS S3 + CloudFront** | Storage 2,7× mais caro em SP e egress de US$ 0,11/GB na América do Sul elevam o custo de mídia em 3× a 4× vs R2 `[FATO]`. |
| **Supabase Storage** | Egress pago (US$ 0,03–0,09/GB) torna galerias com milhares de fotos financeiramente inviáveis `[FATO]`. |
| **Redis + BullMQ no Dia 1** | Adiciona 1 serviço stateful e custo extra quando `pg-boss` no PostgreSQL atende com folga até ~20–50 fotógrafos. |
| **Asaas como Gateway Principal** | Tarifa fixa no Pix (R$ 1,59–2,15) consome ~8–11% de uma venda de 1 foto de R$ 20 `[FATO]`. |
| **Repasse Manual via Pix** | Alto risco de bitributação fiscal e enquadramento irregular como subadquirente pelo BACEN `[HIPÓTESE/JURÍDICO]`. |
| **Marca d'Água via CSS/Canvas** | Trivial de burlar via DevTools; compromete o único ativo monetizável do marketplace. |
| **Download `.zip` Server-Side** | Compactar 20+ fotos em memória derruba containers de 512 MB (OOM); downloads individuais via Presigned URL resolvem no MVP. |
| **JWT Próprio / Clerk** | JWT próprio cria alto risco de vulnerabilidades; Clerk gera risco de custo por MRU em eventos com picos de acesso. |
| **Reconhecimento Facial / Biometria** | Dado pessoal sensível (LGPD Art. 5º II e Art. 11) sem base de legítimo interesse, risco com menores e alto custo de API/GPU. |

---

## Fontes Oficiais Consultadas (08/12/2026)

- **Next.js / React / shadcn/ui / TanStack:** `nextjs.org`, `ui.shadcn.com`, `tanstack.com`
- **Prisma ORM & Drizzle ORM:** `prisma.io/docs`, `orm.drizzle.team`
- **PostgreSQL & pgvector:** `postgresql.org`, `github.com/pgvector/pgvector`
- **Neon / Supabase / Fly.io / Vercel / Resend:** `neon.com/pricing`, `supabase.com/pricing`, `fly.io/docs/about/pricing`, `vercel.com/pricing`, `resend.com/pricing`
- **Cloudflare R2 & AWS S3/CloudFront:** `developers.cloudflare.com/r2/pricing`, `aws.amazon.com/s3/pricing`, `aws.amazon.com/cloudfront/pricing`
- **Better Auth:** `better-auth.com`
- **Gateways Brasileiros:** `mercadopago.com.br`, `pagar.me`, `asaas.com`, `efipay.com.br`, `stripe.com`
- **Gemini API:** `ai.google.dev/gemini-api/docs/pricing`
