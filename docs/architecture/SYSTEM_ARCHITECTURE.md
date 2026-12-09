# Arquitetura do Sistema e Experiência do Usuário (`SYSTEM_ARCHITECTURE.md`)

> **Versão:** 1.0 (Fase 1 — Pesquisa e Arquitetura)  
> **Data de referência dos fatos:** 08/12/2026  
> **Legenda de rigor:** `[Fato]` = verificado em documentação oficial/fontes públicas em 08/12/2026; `[Estimativa]` = projeção técnica/operacional; `[Hipótese]` = premissa de produto/UX a validar com usuários reais.

---

## 1. Visão Geral da Arquitetura

O sistema é um **marketplace regional brasileiro de fotografias de eventos** (marca própria, mobile-first), projetado sob o princípio de **simplicidade operacional máxima com evolução sem reescrita** para um fundador solo aprendendo desenvolvimento com IA.

Adotamos um **Monólito Modular Full-Stack em Next.js `16.5.1` (App Router, `output: "standalone"`)** acoplado a um **Worker Node.js/TypeScript dedicado (Sharp + `pg-boss`)**, ambos executados a partir do **mesmo repositório**.

### Separação Rigorosa dos 3 Ambientes

| Ambiente | Banco de Dados | Object Storage / CDN | E-mail | Pagamentos | Custo |
|---|---|---|---|---|---|
| **Local (Dev)** | **Neon Free (`sa-east-1`, R$ 0)** | Opcional na Etapa 1.1 → **Cloudflare R2 Free (10 GB)** na Etapa 1.2 | **Console** (exibe links no terminal) | Provider **Mock** / Sandbox | **R$ 0** |
| **Staging** | Neon Free (`sa-east-1`) | Cloudflare R2 Free (10 GB) | Resend Free | **Mercado Pago Sandbox** | **US$ 0 – 5/mês** |
| **Produção** | Neon Launch (`sa-east-1`) | Cloudflare R2 + Cloudflare CDN | Resend | **Mercado Pago Produção** | **Custos reais** *(somente após gates)* |

### Por que esta topologia?
* **1 repositório, 1 deploy, zero CORS:** evita manter API separada (NestJS/Express), contratos duplicados e custo fixo extra de Vercel Pro (`[Fato]` US$ 20/mês — Vercel Hobby proíbe uso comercial) ou atritos de runtime Edge no Cloudflare Pages com Prisma/Better Auth.
* **Isolamento de carga pesada:** o processamento de imagens (Sharp) nunca bloqueia o processo HTTP (`web`); roda no processo `worker` via `pg-boss`. Na Etapa 1, o worker terá apenas sua estrutura inicial simples (sem `scale-to-zero` nem acionamento remoto; otimizações de escala ficam para prova técnica pré-Produção).
* **Egress zero em mídia:** uploads sobem direto do navegador para o storage S3-compatível (`originals-private` no Cloudflare R2), e prévias com marca d'água são servidas via CDN (`previews-public`), blindando o servidor contra tráfego de mídia. *(Nota: `docker-compose.yml` permanece no repo apenas como alternativa opcional offline.)*

---

## 2. Diagrama de Arquitetura Geral

```mermaid
flowchart TD
    subgraph Clientes["Clientes (Web Mobile-First e Desktop)"]
        Buyer["Comprador (Celular 4G/5G)"]
        Photog["Fotógrafo (Desktop / Navegador)"]
        Admin["Admin (Operação / Takedown)"]
    end

    subgraph Edge["Cloudflare Edge e Storage"]
        CDN["Cloudflare CDN (Cache + Bot Fight + Purge)"]
        R2Pub["Cloudflare R2: previews-public (WebP 400px e 1200px c/ marca d'água)"]
        R2Priv["Cloudflare R2: originals-private (Bucket 100% Privado)"]
    end

    subgraph Fly["Fly.io gru (São Paulo) — Mesmo Repositório / fly.toml"]
        Web["Process Group: web (Next.js 16 standalone: SSR/SEO + Route Handlers /api)"]
        Worker["Process Group: worker (Node.js/TS + pg-boss + Sharp)"]
    end

    subgraph Dados["Banco de Dados e Fila"]
        PG["PostgreSQL (Neon Launch sa-east-1: Prisma v7 + schema pgboss)"]
    end

    subgraph Externos["Serviços Externos"]
        MP["Mercado Pago Marketplace (OAuth + Pix Split 1:1 + Webhooks)"]
        Resend["Resend (E-mail Transacional: Link Mágico e Recibos)"]
    end

    Buyer -->|"1. Navegação SSR / SEO / API"| Web
    Buyer -->|"2. Prévias WebP (Zero Egress)"| CDN
    CDN --> R2Pub
    Buyer -->|"3. Download Original (Presigned GET 5-10 min)"| R2Priv

    Photog -->|"Upload Direto (Presigned PUT / Multipart)"| R2Priv
    Photog -->|"Gestão de Eventos e Lotes (/api)"| Web
    Admin -->|"Aprovação, Pedidos e Takedown"| Web

    Web -->|"Leitura/Escrita + Enfileira Jobs"| PG
    Worker -->|"Consome Fila pg-boss + Atualiza Metadados"| PG
    Worker -->|"Lê Original -> Grava Prévias WebP"| R2Priv
    Worker -->|"Publica Thumb 400px e Preview 1200px"| R2Pub

    Web -->|"Cria Pix Split / Fallback Polling"| MP
    MP -->|"Webhook Idempotente"| Web
    Web -->|"Envia Link de Download / Recuperação"| Resend
    Web -->|"Cache Purge no Takedown LGPD"| CDN
```

---

## 3. Organização Modular e Comunicação entre Camadas

### 3.1 Disciplina de Camadas no Next.js 16
Para evitar confusão entre paradigmas (especialmente ao trabalhar com IA gerando código), adotamos uma **regra clara de separação**:

| Camada | Responsabilidade | O que NÃO fazer |
| :--- | :--- | :--- |
| **Server Components (`app/**/page.tsx`)** | Shell inicial público, SSR para **SEO no Google** e metadados **Open Graph** (preview rico ao colar link do evento no WhatsApp/Instagram). | Não colocar lógica de negócio pesada nem queries SQL diretas sem passar por `src/modules/*`. |
| **Route Handlers (`app/api/**/*.ts`)** | Contratos REST/JSON finos (validação Zod, leitura de sessão Better Auth, chamada ao serviço de domínio, resposta HTTP). Única porta de entrada para **TanStack Query v5**, webhooks do Mercado Pago e downloads. | Não misturar Server Actions com TanStack Query nas mesmas telas interativas; manter mutações de galeria/upload/checkout em Route Handlers previsíveis. |
| **Módulos de Domínio (`src/modules/<dominio>/`)** | Regras de negócio puras em TypeScript, sem dependência de `NextRequest`/`NextResponse`. Exposição via `index.ts`. | Não importar código de React/UI nem depender de headers HTTP diretamente. |
| **Worker (`src/worker/`)** | Consumidores `pg-boss` (processamento Sharp, GC de órfãos/retenção 90d, renovação proativa de tokens OAuth do Mercado Pago). | Não expor servidor HTTP público; apenas healthcheck interno. |

### 3.2 Mapa de Módulos do Monólito (`src/modules/`)

| Módulo | Responsabilidade Principal | Comunicação |
| :--- | :--- | :--- |
| `auth` | Integração Better Auth (Email + Senha + Reset p/ Fotógrafo/Admin), helper de sessão e guarda de isolamento lógico (`photographer_id`). | Síncrona (in-process) |
| `catalog` | Eventos, subálbuns, listagem paginada cursor-based de fotos, filtro por faixa de horário (`captured_at`), proteção por senha/código (`noindex`) para eventos privados. | Síncrona (in-process) |
| `uploads` | Lotes (`UploadBatches`), deduplicação em lote (`check-hashes`), emissão de presigned URLs (`presign-batch`), confirmação (`complete-batch`) e enfileiramento no `pg-boss`. | Síncrona + Assíncrona (`pg-boss`) |
| `media` | Pipeline Sharp no Worker: leitura de `DateTimeOriginal` (`captured_at`), `.rotate()`, geração de `thumb` (400px) e `preview` (1200px) em WebP com marca d'água tiling e strip 100% de EXIF/GPS. Aplica `original_metadata_policy` configurável na ingestão caso não seja `preserve_original`. | Assíncrona (`pg-boss`) |
| `checkout` | Validação de carrinho (invariante **1 `Order` = 1 `Photographer`**), criação de pedido guest (`Orders`, `OrderItems`), cálculo de `fee_model` (`platform_plus_gateway`, `10%` padrão ou `0%` piloto). | Síncrona (in-process) |
| `payments` | Interface desacoplada `PaymentProvider` (implementação v1: Mercado Pago Checkout Transparente Pix Split 1:1; Mock em dev), criptografia AES-256-GCM de tokens OAuth, webhook idempotente (`WebhookEvents`), fallback ativo de polling e tratamento de **MED / `late_approved`**. | Síncrona + Assíncrona (webhook/cron) |
| `downloads` | Geração e validação de `DownloadGrants` (hash SHA-256 do token mágico, validade 30 dias, limite 5–10 emissões, sem lock por IP), emissão de Presigned GET (5–10 min), registro em `AuditLogs` e envio via Resend. | Síncrona (in-process) |
| `takedown` | Recebimento de `RemovalRequests` sem login, ocultação imediata no banco (`deleted_at`/`status = removed`), chamada à **Cloudflare Cache Purge API** e log em `AuditLogs`. | Síncrona + HTTP externo (Cloudflare) |

> **Evolução sem reescrita:** Caso no futuro surja um aplicativo mobile nativo ou necessidade de escalar a API separadamente do frontend, os módulos em `src/modules/*` podem ser montados atrás de um servidor Hono/Fastify dedicado sem alterar a lógica de domínio.

---

## 4. Arquitetura de Frontend Mobile-First

No Brasil, o comprador típico acessa a galeria **pelo celular em redes 4G/5G instáveis**, frequentemente via link recebido em grupos de WhatsApp ou Stories do Instagram logo após o evento `[Hipótese]`. O frontend é desenhado para **zero travamentos de memória, descoberta rápida sem biometria e checkout Pix sem atrito**.

### 4.1 Stack e Separação de Estado
* **UI:** React 19 + TypeScript + **Tailwind CSS v4** (`@theme` CSS-first) + **shadcn/ui** `[Fato: suporte nativo a React 19 e Tailwind v4 sem forwardRef — shadcn.com, 2026]`.
* **Estado de Servidor (`TanStack Query v5`):** cache da listagem infinita (`useInfiniteQuery`), polling de status de processamento de lote (`3000 ms` padrão, configurável via `platform_settings`) e polling de status de pagamento Pix (`2–3s`).
* **Estado de Cliente (`Zustand v5`):** carrinho do comprador persistido em `localStorage` (com chave escopada por `eventId`/`photographerId` para garantir a invariante **1 `Order` = 1 `Photographer`**), estado de seleção rápida e controle de abertura do lightbox.
  * *Otimização crítica:* cada card de foto assina apenas o seletor booleano `useCartStore(s => s.hasPhoto(photo.id))`. Selecionar 1 foto re-renderiza **apenas 1 card**, nunca a grade inteira.

### 4.2 Performance de Galerias com Milhares de Fotos
1. **Paginação Cursor-Based + Infinite Scroll:** endpoint `GET /api/events/:slug/photos?albumId=...&timeBucket=...&cursor=...&limit=60`. Evita duplicação ou pulo de itens caso o fotógrafo continue subindo fotos durante o evento.
2. **Virtualização de Linhas (`@tanstack/react-virtual` v3):** `[Fato: v3.14+ atual, headless — npmjs.com, 2026]` Em vez de renderizar 3.000 tags `<img>` (o que causa crash OOM no iOS Safari e Android de entrada `[Estimativa]`), a grade renderiza **apenas as linhas visíveis na viewport + overscan de 3 linhas** (~20–40 imagens no DOM).
   * **Regra de layout no MVP:** grade uniforme responsiva (2 colunas no mobile, 4–5 no desktop) com `aspect-[4/3]` ou `aspect-square` e `object-cover` nos cards, exibindo a proporção real no lightbox. Isso elimina cálculos complexos de *masonry* virtualizado e garante **CLS = 0**.
3. **Formato WebP + Carregamento Progressivo:**
   * `[Fato]` WebP possui **95–97% de suporte global**, decodificação mais rápida e menor consumo de bateria/CPU em smartphones Android intermediários/entrada do que AVIF, além de encoding muito mais veloz no Sharp `[speedvitals.com / fixphotolab.com, 2026]`.
   * Cards usam `thumb` (~400px WebP, marca d'água em tiling) com `loading="lazy"`, `decoding="async"` e placeholder de fundo via `dominant_color` (hexadecimal de 7 bytes) ou `blurhash` curto (~25 bytes), evitando inflar o JSON com base64.
4. **Descoberta Rápida sem Reconhecimento Facial:**
   * Como biometria está **terminantemente fora do MVP** (LGPD Art. 11 + custo), a UX compensa com **2 filtros fixos no topo (sticky)**:
     1. **Chips de Subálbuns** (ex.: *Largada*, *Quadra 1*, *Chegada*).
     2. **Seletor de Faixa de Horário** gerado a partir de `photos.captured_at` (EXIF `DateTimeOriginal` extraído no servidor antes do strip), permitindo pular direto para `08:30–09:00` sem rolar 2.000 fotos.
5. **Lightbox Mobile com Gestos e Seleção sem Perder Scroll:**
   * Biblioteca **`yet-another-react-lightbox`** (plugins Zoom + Counter + toolbar customizada).
   * Abre em portal sobreposto **sem desmontar a lista virtualizada**, preservando 100% da posição exata de scroll ao fechar.
   * Suporta *swipe* horizontal (disparando `fetchNextPage()` ao se aproximar do fim da página carregada), *pinch-to-zoom*, *double-tap* e botão de 1 toque **"Selecionar / Remover"** + ação discreta no menu (`...`) **"Solicitar remoção desta foto (LGPD)"**.

---

## 5. Arquitetura de UX: Upload em Massa e Checkout Pix

### 5.1 Experiência de Upload em Massa (Fotógrafo)
* **Motor:** **Uppy (`@uppy/core` + `@uppy/aws-s3`)** com interface enxuta em Tailwind/shadcn.
* **Seleção:** *drag-and-drop* de arquivos ou pastas inteiras (`webkitdirectory`), filtrando extensões permitidas (`.jpg`, `.jpeg`, `.png`, `.webp`) e tamanho máximo no cliente antes do envio.
* **Proteção de Memória no Navegador:** **nunca** gerar `URL.createObjectURL` ou thumbnails locais simultâneos para 1.500+ arquivos. Exibir barra de progresso agregada do lote (`Enviando 420 / 1.500`), velocidade estimada e lista virtualizada filtrável (*Enviando*, *Falhou*, *Concluído*), além de aviso `beforeunload` enquanto houver envios ativos.
* **Hash SHA-256 sob demanda em Web Worker:** em vez de pré-hashear 1.500 fotos antes de começar a subir (o que trava a UI), o Web Worker calcula o SHA-256 **sob demanda na fila de concorrência (4 arquivos paralelos)**. Antes de cada bloco (lotes de 50–100 arquivos), o frontend chama `POST /api/uploads/check-hashes` (pulando duplicatas/arquivos já enviados em retomadas após queda de internet) e `POST /api/uploads/presign-batch` (**Single-PUT** para arquivos `≤ 15 MB`; **S3 Multipart** apenas para `> 15 MB`).
* **Feedback de Processamento Assíncrono:** após o upload, TanStack Query faz **polling inteligente** (`GET /api/uploads/batches/:id/status` a cada `3s` / `3000 ms` configurável, pausando em aba inativa e encerrando ao concluir) mostrando `{ uploaded, processed, failed }` e botão **"Reprocessar falhos"**.

### 5.2 Fluxo de Acesso a Eventos Privados (`events.is_private`)
Quando um evento está marcado como privado (`is_private = true`, `allow_search_indexing = false` com `noindex, nofollow`):
1. Ao acessar `/eventos/:slug`, o servidor verifica o cookie assinado do evento; se ausente/inválido, exibe apenas a tela de desbloqueio por código/senha.
2. O endpoint `POST /api/events/:slug/unlock` aplica **rate limit por IP + `event_id`** (ex.: 5 tentativas / 15 min) e compara o código com `events.access_code_hash`.
3. Se válido, emite cookie **`HttpOnly`, `Secure` (em HTTPS), `SameSite=Lax`** assinado com HMAC contendo `{ eventId, accessCodeVersion, exp }` (TTL configurável via `private_event_cookie_ttl_hours`, padrão `24h`).
4. Se o fotógrafo alterar a senha do evento, `events.access_code_version` é incrementado, invalidando imediatamente todos os cookies anteriores.

### 5.2 Fluxo de Compra Mobile (Guest Checkout Pix em 3 Toques)
Para maximizar conversão por impulso no Brasil `[Hipótese]`, eliminamos a exigência de criar conta/senha:
1. **Toque 1 (Selecionar):** 1 toque no ícone `+` do card ou no Lightbox adiciona a foto. Uma **barra flutuante inferior** aparece imediatamente (`3 fotos · R$ 60,00 · Finalizar`).
2. **Toque 2 (Identificação Mínima — Guest Checkout):** Tela única enxuta solicitando apenas **Nome completo, E-mail e CPF** `[Fato: exigidos na prática para emissão de Pix via API/Checkout Transparente do Mercado Pago]` + WhatsApp opcional + aceite dos Termos de Uso.
   * *Regra 1:1:* Se o usuário tentar adicionar fotos de um segundo fotógrafo enquanto há itens no carrinho, a UI avisa de forma clara que o checkout é concluído por fotógrafo/evento (compatível com Mercado Pago Split 1:1).
3. **Toque 3 (Pagamento Pix Mobile-First):**
   * Botão primário em destaque: **"Copiar código Pix (Copia e Cola)"** (no celular, escanear o próprio QR Code é impossível; o QR Code aparece como opção secundária para quem paga com outro aparelho).
   * **Polling automático** (`GET /api/orders/:id/status` a cada 2–3s). A partir de ~15s em `pending`, o backend executa **fallback ativo** consultando a API do Mercado Pago caso o webhook tenha atrasado. **Nunca** se confia em parâmetros de URL/redirect para liberar download.
4. **Entrega Imediata (Sem `.zip` Server-Side no MVP):**
   * Assim que o backend confirma `PAID`, a própria tela transita para os botões individuais **"Baixar foto"** (cada clique solicita uma **Presigned GET URL** de 5–10 min com `Content-Disposition: attachment`, facilitando salvar direto na galeria do celular sem sofrer com descompactação de `.zip`).
   * Em paralelo, o **Resend** envia o **link mágico** (válido por 30 dias, 5–10 downloads por foto) por e-mail para baixar depois no computador, além de existir a rota pública **"Reenviar meus pedidos"** por e-mail.

---

## 6. Diagramas de Fluxo (Sequência)

### 6.1 Fluxo de Upload em Massa e Processamento Assíncrono

```mermaid
sequenceDiagram
    actor Photog as Fotógrafo (Browser + Uppy)
    participant WW as Web Worker (SHA-256)
    participant Web as Next.js API (/api/uploads)
    participant DB as PostgreSQL (Prisma + pg-boss)
    participant R2Priv as R2 (originals-private)
    participant Worker as Worker (Sharp)
    participant R2Pub as R2 (previews-public + CDN)

    Photog->>Photog: Seleciona pasta (ex: 1.500 fotos) e cria UploadBatch
    loop Fila de concorrência (4 paralelos) em blocos de 50-100
        Photog->>WW: Calcula SHA-256 sob demanda
        WW-->>Photog: Retorna hashes do bloco
        Photog->>Web: POST /api/uploads/check-hashes
        Web->>DB: Verifica hashes existentes no evento
        DB-->>Web: Lista de hashes faltantes (pula duplicatas)
        Web-->>Photog: Retorna apenas arquivos pendentes
        Photog->>Web: POST /api/uploads/presign-batch
        Web-->>Photog: Presigned Single-PUT (<=15MB) ou Multipart (>15MB)
        Photog->>R2Priv: Upload direto do arquivo (Browser -> R2)
        R2Priv-->>Photog: 200 OK (ETag)
        Photog->>Web: POST /api/uploads/complete-batch
        Web->>DB: Cria Photos (uploaded) + enfileira jobs pg-boss
    end

    loop Processamento Assíncrono (Worker Simples)
        Worker->>DB: Consome job da fila pg-boss
        Worker->>R2Priv: Baixa original
        Worker->>Worker: Extrai DateTimeOriginal + width/height + .rotate()
        Worker->>Worker: Strip 100% EXIF/GPS + Marca d'água tiling (400px e 1200px WebP)
        Worker->>R2Pub: Salva thumb.webp e preview.webp
        Worker->>DB: Atualiza Photo (ready, captured_at, dominant_color)
    end

    Photog->>Web: Polling GET /api/uploads/batches/:id/status (a cada 3s)
    Web-->>Photog: Progresso atualizado (uploaded / processed / failed)
```

### 6.2 Fluxo de Compra (Guest Checkout Pix) e Download Seguro

```mermaid
sequenceDiagram
    actor Buyer as Comprador (Mobile)
    participant Web as Next.js API (/api/orders)
    participant DB as PostgreSQL
    participant MP as Mercado Pago (Split 1:1)
    participant Resend as Resend (E-mail)
    participant R2Priv as R2 (originals-private)

    Buyer->>Buyer: Seleciona fotos (Zustand + localStorage)
    Buyer->>Web: POST /api/orders (eventId, photoIds, nome, email, cpf)
    Web->>DB: Valida 1 Order = 1 Photographer e cria Order (pending)
    Web->>MP: Cria cobrança Pix c/ Split (token OAuth do fotógrafo)
    MP-->>Web: Retorna QR Code + Pix Copia-e-Cola
    Web-->>Buyer: Exibe botão "Copiar código Pix" + QR Code

    Buyer->>MP: Paga Pix no app do banco
    MP->>Web: POST /api/webhooks/mercadopago (HMAC válido)
    Web->>DB: Grava WebhookEvents (unique idempotente) + Order = PAID
    Web->>DB: Cria DownloadGrants (hash SHA-256 do token, 30d, 5-10 downloads)
    Web->>Resend: Envia e-mail com Link Mágico do pedido

    loop Polling na tela (a cada 2-3s)
        Buyer->>Web: GET /api/orders/:id/status
        Note over Web,MP: Se >15s pending, faz fallback ativo consultando API do MP
        Web-->>Buyer: Status PAID + token de acesso à tela de download
    end

    Buyer->>Web: Clica "Baixar foto" (GET /api/downloads/:token/photo/:id)
    Web->>DB: Valida DownloadGrant (status PAID, expiração, limite) + AuditLogs (IP/UA)
    Web-->>Buyer: Redireciona/retorna Presigned GET URL (TTL 5-10 min)
    Buyer->>R2Priv: Download direto do original sem marca d'água
```

---

## 7. Jornadas Resumidas dos Três Perfis

| Perfil | Jornada Principal no MVP | Restrições e Controles de UX/Segurança |
| :--- | :--- | :--- |
| **Comprador** | Link WhatsApp/IG/QR → Evento (subálbuns + faixa de horário EXIF) → Seleção 1-toque / Lightbox → Guest Checkout (Nome, E-mail, CPF) → Pix Copia-e-Cola → Download individual na mesma tela + Link mágico por e-mail. | Sem login obrigatório; sem `.zip` server-side; suporte a tela de **senha/código** em eventos privados (`noindex, nofollow`); link discreto **"Solicitar remoção (LGPD)"** sem login no rodapé e no lightbox. |
| **Fotógrafo** | Login (Email/Senha via Better Auth) → Conectar conta Mercado Pago (OAuth) → Criar Evento (preço único + checkbox obrigatório de declaração sobre menores) → Criar Subálbuns → Upload em massa (Uppy) → Acompanhar processamento → Publicar + Copiar Link/QR Code → Extrato simples de vendas. | 1 conta = 1 fotógrafo (sem `Organizations` no MVP); aviso de retenção de 90 dias; isolamento estrito por `photographer_id` da sessão no servidor. |
| **Admin** | Login Admin → Aprovar/suspender fotógrafos → Fila de **Takedown LGPD** (1 clique oculta foto, grava `AuditLogs` e dispara Cloudflare Cache Purge) → Visão de pedidos/reembolsos e publicação/ocultação de eventos. | Interface funcional enxuta em shadcn/ui (sem analytics complexos ou BI no MVP). |
