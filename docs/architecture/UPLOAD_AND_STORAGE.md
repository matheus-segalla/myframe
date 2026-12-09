# Arquitetura de Upload em Massa, Processamento Assíncrono e Armazenamento

> **Projeto:** Marketplace Regional de Fotografia de Eventos (Brasil)  
> **Responsável:** Agente 2 — Infraestrutura, Armazenamento e Upload  
> **Alinhamento:** Baseline Arquitetural Unificada (Fase 1) — revisada após auditoria técnica (`#17`/`#18`)  
> **Classificação de evidências:**
> - **[FATO]** — Especificação técnica, limite oficial ou preço verificado em documentação oficial em **08/12/2026**.
> - **[ESTIMATIVA]** — Cálculo de engenharia (tempo de CPU, consumo de memória, tamanho médio de arquivos).
> - **[HIPÓTESE]** — Premissa de comportamento de uso (tamanho de eventos, padrão de acesso, picos de domingo).

---

## 1. Visão Geral do Pipeline de Mídia

Em um marketplace de fotografia de eventos, o maior gargalo técnico e financeiro não é o banco de dados nem a API de pedidos, mas o **tráfego de mídia** (upload de milhares de originais em alta resolução pelos fotógrafos e navegação massiva de compradores em redes móveis 4G/5G).

Para manter a infraestrutura enxuta, previsível e operável por um fundador solo, o pipeline segue três princípios invioláveis:

1. **Zero tráfego de imagem passando pelo servidor web (`web`):** uploads vão **direto do navegador para o Cloudflare R2** via Presigned URLs; downloads de originais saem **direto do R2** via Presigned GET URLs efêmeras; prévias saem **direto da Cloudflare CDN** (egress `$0,00`) `[FATO]`.
2. **Processamento 100% assíncrono e isolado:** o processo `web` (Next.js standalone) nunca roda `Sharp` em requisições HTTP. Todo redimensionamento, strip de EXIF/GPS e queima de marca d'água ocorre no Process Group `worker` via fila `pg-boss` no PostgreSQL.
3. **Separação física de visibilidade:** originais vivem em bucket **100% privado** (`originals-private`); derivados com marca d'água vivem em bucket **público atrás da Cloudflare CDN** (`previews-public`).

```mermaid
flowchart LR
    subgraph Browser["Navegador do Fotógrafo (Uppy)"]
        A["Seleção de N fotos"] --> B["Web Worker: SHA-256 sob demanda (4 paralelos)"]
        B --> C["POST /api/uploads/check-hashes (Lotes 50-100)"]
        C --> D["POST /api/uploads/presign-batch (Single-PUT até 15MB / Multipart acima)"]
    end

    subgraph R2["Cloudflare R2"]
        E[("Bucket: originals-private (100% Privado)")]
        F[("Bucket: previews-public (Cloudflare CDN - Zero Egress)")]
    end

    subgraph Fly["Fly.io gru (São Paulo) — Mesmo App"]
        G["Process Group: web (Next.js 16 standalone)"]
        H["Process Group: worker (Node.js + Sharp + pg-boss)"]
    end

    subgraph DB["Neon Postgres (sa-east-1)"]
        I[("Tabelas Photos, UploadBatches + schema pgboss")]
    end

    D -->|"Presigned URL"| E
    D --> G
    G -->|"POST /api/uploads/complete-batch"| I
    I -->|"Job pg-boss"| H
    H -->|"1. Lê original"| E
    H -->|"2. Extrai captured_at, strip EXIF/GPS, gera thumb 400px + preview 1200px"| F
    H -->|"3. Atualiza status = READY"| I
```

---

## 2. Upload em Massa pelo Navegador

### 2.1 Decisão Tecnológica (7 Pontos Obrigatórios)

1. **Recomendada:** **Upload direto Browser → Cloudflare R2** via **`@uppy/aws-s3`**, utilizando **Single-PUT (`PutObject`) para arquivos ≤ 15 MB** e **S3 Multipart Upload (partes de 5 MB) apenas para arquivos > 15 MB**, com cálculo de **SHA-256 sob demanda em Web Worker** e endpoints em lote na API.
2. **Alternativas avaliadas:**
   - *TUS Protocol (`tusd` + `@uppy/tus`):* retomada excelente em redes móveis, mas exige servidor intermediário recebendo 100% dos bytes (dobra tráfego e RAM no backend).
   - *S3 Multipart para todos os arquivos:* gera 6 operações Class A por foto (vs 3 no Single-PUT), aumenta latência em fotos de 4–8 MB e multiplica o risco de partes órfãs.
   - *Upload via API Next.js (`multipart/form-data`):* inviável para 1.500+ fotos (estoura RAM/timeout do container).
3. **Vantagens:**
   - **Zero bytes de imagem no servidor `web`**, mantendo o container em 512 MB–1 GB de RAM.
   - **Corta Class A ops pela metade** em 99% das fotos (JPEGs de 4–8 MB usam Single-PUT; apenas arquivos gigantes > 15 MB usam Multipart).
   - **Retomada resiliente:** se a internet cair na foto 742 de 1.500, o fotógrafo seleciona a mesma pasta novamente; o `check-hashes` detecta as 741 já enviadas e retoma instantaneamente a partir da 742.
4. **Desvantagens:**
   - Exige configuração explícita de **CORS** no bucket `originals-private` do R2 (permitindo apenas o domínio do app e métodos `PUT`, `POST`, `HEAD`).
   - Exige **Lifecycle Rule de 24h** no R2 para abortar uploads multipart incompletos e um job semanal de Garbage Collection para registros órfãos.
5. **Complexidade:** **Média** (Uppy resolve fila, retry exponencial e progresso; backend implementa apenas 4 endpoints enxutos).
6. **Custo estimado:** **$0,00** de software (Uppy é licença MIT); operações Class A ficam dentro do Free Tier do R2 (1 milhão/mês) até 50 fotógrafos `[FATO]`.
7. **Justificativa:** Entrega experiência profissional de estúdio (pausa, retomada, deduplicação automática) sem sobrecarregar o backend nem a conta de nuvem.

### 2.2 Controle de Duplicidade (SHA-256 sob Demanda)

> **Regra anti-travamento:** Nunca pré-calcular o hash de 1.500 fotos (~9 GB) antes de iniciar o envio — isso trava navegadores em notebooks modestos.

- O cálculo de **SHA-256** (via `crypto.subtle.digest` em **Web Worker** dedicado) ocorre **sob demanda na fila de concorrência (4 arquivos paralelos)** enquanto o lote avança.
- O cliente acumula janelas de **50 a 100 hashes** por vez e consulta `POST /api/uploads/check-hashes` (escopado por `event_id` e `photographer_id` da sessão).
- Fotos cujo `sha256` já exista no evento com status `uploaded`, `processing` ou `ready` são marcadas no cliente como *"Já enviada (ignorada)"* sem consumir banda nem Class A ops.

### 2.3 Contrato de Endpoints em Lote (Batch API)

Para evitar 4.500 chamadas HTTP individuais ao subir um evento de 1.500 fotos, o fluxo usa endpoints em lote (50–100 itens por chamada):

| Endpoint | Função | Observações |
|---|---|---|
| `POST /api/uploads/batches` | Cria um `UploadBatch` vinculado ao `event_id` / `album_id` | Retorna `batch_id` para telemetria |
| `POST /api/uploads/check-hashes` | Recebe array de `{ client_id, sha256, filename, size_bytes }` | Retorna quais já existem no evento |
| `POST /api/uploads/presign-batch` | Gera URLs assinadas (TTL 15 min) para os arquivos novos | Single-PUT (`≤ 15 MB`) ou `CreateMultipartUpload` (`> 15 MB`). Grava `Photos` em `pending_upload` |
| `POST /api/uploads/complete-batch` | Confirma os arquivos enviados com sucesso ao R2 | Atualiza `Photos` → `uploaded` e enfileira jobs no `pg-boss` na **mesma transação PostgreSQL** |
| `GET /api/uploads/batches/:id/status` | Retorna contadores agregados do lote | Consumido por polling leve (a cada 3s) |

### 2.4 Validação em 2 Camadas

1. **Camada 1 — Navegador (feedback imediato):**
   - Extensão/MIME permitidos: `image/jpeg`, `image/png`, `image/webp` (RAW bloqueado no MVP).
   - Tamanho máximo por arquivo: **25 MB** (rejeita vídeos ou arquivos corrompidos antes de gastar banda).
2. **Camada 2 — Worker Sharp (segurança real):**
   - Validação por **magic bytes** e tentativa de decodificação pelo `Sharp` (`libvips`).
   - Dimensões mínimas (ex: `≥ 800px` no maior lado) e proteção contra *decompression bombs* (`limitInputPixels` configurado no Sharp).
   - Arquivos inválidos/corrompidos são removidos do bucket `originals-private` e marcados como `failed` (ou `rejected` se violarem regra) com motivo legível (`INVALID_IMAGE`, `CORRUPTED_FILE`) no painel do fotógrafo.

### 2.5 Reprocessamento Idempotente

Como o arquivo original permanece intacto em `originals-private`, todo job de processamento é **idempotente**:
- Se um job falhar por erro transitório (ex: timeout de rede com o R2), o `pg-boss` reexecuta com backoff exponencial (até 3 tentativas).
- Caso falhe definitivamente (`failed`), o fotógrafo ou admin pode acionar *"Reprocessar fotos com falha"* (ou reprocessar todo um evento caso a marca d'água seja alterada), re-enfileirando apenas os IDs necessários sem exigir novo upload.

---

## 3. Object Storage, CDN e Proteção de Arquivos

### 3.1 Decisão Tecnológica (7 Pontos Obrigatórios)

1. **Recomendada:** **Cloudflare R2** (Free Tier 10 GB a partir da Etapa 1.2 em dev/staging → plano pago em Produção) com **2 buckets separados** (`originals-private` e `previews-public`) + **Cloudflare CDN** (domínio customizado `cdn.<dominio>.com.br`). Na Etapa 1.1 (autenticação e banco), o Object Storage é tratado como opcional no `/api/health`.
2. **Alternativas avaliadas:**
   - *AWS S3 (`sa-east-1` São Paulo) + CloudFront:* storage 2,7× mais caro (`$0,0405/GB` vs `$0,015/GB`) e egress do CloudFront na América do Sul a `$0,11/GB` após 1 TB `[FATO]`.
   - *Backblaze B2 + Cloudflare CDN:* storage mais barato (`$0,00695/GB` `[FATO]`), mas exige configuração manual de proxy/transformação na Cloudflare; opção válida apenas acima de ~30 TB de acervo frio.
   - *Supabase Storage:* egress de `$0,09/GB` (uncached) / `$0,03/GB` (cached) inviabiliza galerias de alta navegação `[FATO]`.
   - *DigitalOcean Spaces:* sem região na América do Sul e cobra `$0,01/GiB` excedente `[FATO]`.
3. **Vantagens:**
   - **Zero Egress (`$0,00/GB`)** `[FATO]`: elimina o risco financeiro de um evento viralizar e explodir a fatura de banda.
   - **API S3-compatível:** usa `@aws-sdk/client-s3` padrão (zero lock-in de código).
   - **PoPs Cloudflare no Brasil:** prévias cacheadas são entregues com latência mínima em 4G/5G.
4. **Desvantagens:**
   - Escrita no R2 não possui região física dedicada em São Paulo (mitigado no upload por concorrência paralela de 4 arquivos).
   - Reajuste anunciado pela Cloudflare de `$0,015/GB` para `$0,0185/GB` em 2027 `[FATO]` (ainda ~2,2× mais barato que S3 `sa-east-1`, sem contar o egress zero).
5. **Complexidade:** **Baixa**.
6. **Custo estimado:** `$8,25/mês` (5 fotógrafos, retenção 90d) até `$171,53/mês` (100 fotógrafos, retenção 90d).
7. **Justificativa:** Reduz em ~65–70% o custo de mídia frente à AWS no Brasil e zera o risco de custo imprevisível de tráfego.

### 3.2 Estrutura dos 2 Buckets e Convenção de Chaves

| Bucket | Visibilidade | Convenção de Chave (`object_key`) | Cache-Control | Acesso |
|---|---|---|---|---|
| `originals-private` | **100% Privado** (sem domínio público) | `originals/{photographer_id}/{event_id}/{photo_id}.{ext}` | `private, no-store` | Apenas via **Presigned GET URL** efêmera (TTL **5–10 min**) com `Content-Disposition: attachment` |
| `previews-public` | Público atrás da **Cloudflare CDN** | `previews/{event_id}/{photo_id}/thumb-400-{hash8}.webp` e `preview-1200-{hash8}.webp` | `public, max-age=31536000, immutable` | Direto via `https://cdn.<dominio>.com.br/...` |

> **Por que `{hash8}` no nome da prévia?** Permite cache imutável de 1 ano na CDN; se a foto for reprocessada com nova marca d'água, um novo nome é gerado sem conflito de cache.

### 3.3 Regras Críticas de Entrega e Segurança (Alinhadas com `@security`)

- **Sem `.zip` server-side no MVP:** gerar um `.zip` de 20 fotos (120 MB) em memória causaria *Out-Of-Memory (OOM)* em containers de 512 MB–1 GB. Compradores baixam cada foto diretamente do R2 via Presigned GET URL individual (com botão "Baixar todas" disparando downloads sequenciais controlados no cliente + reenvio do link mágico por e-mail).
- **Sem lock de IP na Presigned URL:** redes 4G/5G brasileiras trocam o IP do celular com frequência. A proteção combina: TTL curto (5–10 min) + `Cache-Control: private, no-store` na API emissora + contador de downloads no `DownloadGrant` (limite de 5–10 emissões por foto, janela de 30 dias).
- **Takedown LGPD com Purge Imediato na CDN:** ao aprovar uma remoção (`RemovalRequest` → `approved_removed`), o backend oculta imediatamente a foto (`status = 'removed'`, `deleted_at = NOW()`), apaga `thumb` e `preview` de `previews-public` e chama obrigatoriamente a **Cloudflare Cache Purge API** (`POST /zones/{zone_id}/purge_cache`). Para `originals-private` e `download_grants` já pagos, segue a política configurável `takedown_sold_original_policy` (`revoke_and_purge` obrigatório para menores/ordem judicial vs. `keep_existing_grant_until_expiry` nos demais casos, preservando sempre registros financeiros por `ON DELETE RESTRICT`).

### 3.4 Política de Retenção, Metadados do Original e Garbage Collection *(Parâmetros Configuráveis)*

- **Política de metadados do original entregue (`original_metadata_policy`):** configurável via `platform_settings` (com override opcional por evento) entre `preserve_original` (padrão inicial), `strip_gps` e `strip_all_exif`. Caso o padrão mude no futuro para `strip_gps` ou `strip_all_exif`, a higienização ocorre **na ingestão** (gravando a versão limpa no bucket `originals-private`) para preservar o download direto via Presigned GET. Prévias e thumbs permanecem obrigatoriamente com 100% de strip EXIF/GPS.
- **Retenção configurável do MVP (sujeita à validação jurídica):** **`90 dias`** (`retention_days_default`) a partir da data do evento para originais e prévias de fotos **não vendidas**; para fotos **vendidas**, estendida para `MAX(event_date + retention_days_default, last_purchase_at + sold_retention_grace_days)` (padrão `30 dias` pós-compra).
- **Metadados fiscais e logs:** registros de `Orders`, `Payments` e `OrderItems` são retidos por **5 anos** *(a validar)*; `AuditLogs` por **6 meses** (mesmo após o expurgo físico dos binários no R2).
- **Automação de limpeza (2 mecanismos):**
  1. **R2 Lifecycle Rule (nativa):** abortar uploads multipart incompletos após **24 horas**.
  2. **Cron Job semanal no Worker (`pg-boss` schedule):** (a) expurgar no R2 e preencher `purged_from_storage_at` para fotos com `storage_expires_at < NOW()`; (b) limpar arquivos órfãos cujo registro em `Photos` permaneceu em `pending_upload` ou `failed` há **> 48 horas**.

---

## 4. Processamento Assíncrono de Imagens (`Sharp` + `pg-boss`)

### 4.1 Decisão Tecnológica (7 Pontos Obrigatórios)

1. **Recomendada:** **Worker Node.js/TypeScript com `Sharp` (`libvips`)** consumindo fila **`pg-boss` no PostgreSQL** (MVP: 5–20 fotógrafos). Na Fase 2/Escala (50+ fotógrafos), migrar apenas a camada de fila para **Upstash Redis + BullMQ**, mantendo o mesmo código do processador `Sharp`.
2. **Alternativas avaliadas:**
   - *BullMQ + Redis desde o Dia 1:* excelente solução, mas adiciona mais um serviço gerenciado, credenciais, monitoramento e custo fixo no MVP sem necessidade real abaixo de 50 fotógrafos.
   - *Cloudflare Queues + Cloudflare Images:* Workers não executam `Sharp` nativo (C++); pagar transformação por imagem encarece uploads em massa.
   - *AWS Lambda + Sharp:* introduz segunda nuvem (AWS + Cloudflare), cold starts e gestão de IAM.
3. **Vantagens:**
   - **Atomicidade transacional:** `Photos` é atualizada e o job é enfileirado no `pg-boss` na **mesma transação SQL** (elimina jobs fantasmas ou perdidos).
   - **Zero infraestrutura extra no MVP:** sem Redis para operar; retries, backoff e *dead-letter queue* já vêm prontos.
   - **Performance de `Sharp`:** processa 1 JPEG de 6 MB (20 MP) gerando 2 WebPs + composição de marca d'água em **~150–300 ms por vCPU** `[ESTIMATIVA]`.
4. **Desvantagens:**
   - Em picos extremos (>50 fotógrafos simultâneos), o polling do `pg-boss` compete por conexões com o PostgreSQL da loja — ponto de gatilho para migrar para BullMQ + Upstash Redis.
   - `Sharp` exige cuidado com memória RAM (~150–250 MB por imagem em processamento concorrente `[ESTIMATIVA]`); concorrência do worker deve ser travada (`concurrency = vCPUs`, ex: 2 por container de 1 GB).
   - **Nota técnica Prisma:** `pg-boss` cria seu próprio schema (`pgboss`) no banco; configurar o Prisma (`schemas` ou exclusão em migrações) para nunca dropar o schema `pgboss`.
5. **Complexidade:** **Baixa**.
6. **Custo estimado:** `$0,00` pela fila (`pg-boss`); compute do worker de `$3,50/mês` (5 fot.) a `$45/mês` (100 fot.).
7. **Justificativa:** Máxima simplicidade operacional para o fundador solo com caminho de evolução limpo (abstrair o enfileiramento atrás de uma interface `JobQueue`).

### 4.2 Pipeline Ordenado de Processamento no Sharp (EXIF + Marca d'Água)

A ordem das etapas no worker é **obrigatória** para conciliar UX (filtro por horário) e privacidade/LGPD (zero vazamento de GPS):

1. **Download do original** via stream/buffer de `originals-private`.
2. **Leitura de metadados essenciais:** extrair `DateTimeOriginal` (`captured_at`), `width` e `height`. **Não salvar `exif_json` bruto nem coordenadas GPS no banco de dados.**
3. **Normalização de orientação:** aplicar `.rotate()` no Sharp (respeita a flag EXIF Orientation antes do strip).
4. **Strip total de metadados:** por padrão, o Sharp remove 100% dos metadados EXIF/ICC/GPS ao omitir `.withMetadata()`, garantindo que nenhuma prévia pública exponha localização ou dados da câmera.
5. **Geração dos 2 derivados WebP + Marca d'Água queimada nos pixels:**
   - **Thumb (`400px` largura, WebP q75, ~45 KB `[ESTIMATIVA]`):** marca d'água em **tiling diagonal** com opacidade calibrada para preservar legibilidade na grade mobile e impedir uso gratuito como foto de perfil.
   - **Preview (`1200px` largura, WebP q80, ~180 KB `[ESTIMATIVA]`):** marca d'água em **tiling diagonal** mais evidente (SVG pré-renderizado em memória e composto via `.composite()`).
   - **Placeholder (`dominant_color` ou `blurhash`):** extraído em < 5 ms para renderização suave na galeria mobile.
6. **Upload dos 2 derivados** para `previews-public` e atualização atômica da foto para `ready` no PostgreSQL.

### 4.3 Estrutura Inicial do Worker (Etapa 1) e Prova Técnica de Escala (Pré-Produção)

> **Regra Zero #9:** Na Etapa 1, o worker possui **apenas sua estrutura inicial simples** (processo Node.js/TS local junto ao Docker Compose consumindo `pg-boss`). Não implementaremos `scale-to-zero` nem acionamento remoto sem prova técnica dedicada.

- **Por que não assumir `scale-to-zero` automático sem prova:** O `auto-start` nativo do Fly Proxy responde a requisições HTTP/TCP de entrada, enquanto um consumidor `pg-boss` apenas faz *polling* no PostgreSQL. Portanto, hibernação em `0` máquinas exige mecanismo explícito de acionamento remoto (ex.: Fly Machines API ao enfileirar lote) — assunto reservado para prova técnica específica antes de Produção.
- **Mitigação de picos de domingo (Pré-Produção):** Em eventos de 1.500–6.000 fotos após corridas de domingo `[HIPÓTESE]`, a escala horizontal (2–4 instâncias) e política justa por `batch_id` serão dimensionadas e testadas em Staging/Pré-Produção.

### 4.4 Monitoramento de Lotes e Status

- A tabela `UploadBatches` agrega `total_files`, enquanto `Photos.status` (`pending_upload`, `uploaded`, `processing`, `ready`, `failed`, `rejected`, `removed`) é consultado via índice composto `(upload_batch_id, status)`.
- O painel do fotógrafo faz **polling simples a cada `3000 ms` (3 segundos, configurável via `platform_settings`)** em `GET /api/uploads/batches/:id/status` (pausado automaticamente quando todos os itens atingem estado terminal).

---

## 5. Hospedagem Geral Enxuta (Foco Brasil)

### 5.1 Decisão Tecnológica (7 Pontos Obrigatórios)

1. **Recomendada:**
   - **Aplicação + Worker:** **Fly.io na região `gru` (São Paulo)** `[FATO]` rodando o **Monólito Modular Next.js 16 (`output: "standalone"`)** e o **Worker Node/Sharp** no **mesmo app e mesmo `fly.toml`** via Process Groups (`web` e `worker`).
   - **Banco de Dados:** **Neon Postgres Launch na região `sa-east-1` (São Paulo)** `[FATO]` (pay-as-you-go com scale-to-zero) + **Better Auth** no próprio Postgres (`$0/MAU`). *(Alternativa: Supabase Pro `sa-east-1` a `$25/mês` fixos se o fundador optar por Supabase Auth — documentado em `OPEN_QUESTIONS.md`).*
   - **E-mail Transacional:** **Resend** (Free até 3.000 e-mails/mês → Pro `$20/mês`) com SPF/DKIM/DMARC.
   - **Escala de Workers (50–100 fotógrafos):** mover apenas os containers `worker` para **Hetzner Cloud VPS** (4–8 vCPUs por ~$10–25/mês `[FATO]`), pois processamento assíncrono não depende de latência de 15 ms em São Paulo e evita o prêmio regional de ~62% do Fly.io `gru` `[FATO]`.
2. **Alternativas avaliadas:**
   - *Vercel Hobby / Pro:* **Hobby proíbe uso comercial** `[FATO]`; Pro custa `$20/mês/assento` `[FATO]` apenas para o frontend, exigindo outro provedor para o worker Sharp.
   - *Cloudflare Pages + API separada:* Next.js Full-Stack com Prisma + `pg-boss` + Better Auth gera atrito no runtime Edge do Cloudflare Pages e reintroduz CORS + 2 deploys.
   - *Railway:* excelente experiência visual (DX), porém **não possui região no Brasil** (`sa-east-1`) `[FATO]`, adicionando ~120 ms de RTT em cada query/requisição.
   - *Render:* cobra `$25/mês` fixos de workspace Pro + cada serviço à parte e também não possui região no Brasil `[FATO]`.
3. **Vantagens:**
   - **1 repositório, 1 deploy, zero CORS** (`web` e `worker` compartilham código, tipos e schema Prisma).
   - **Latência nativa no Brasil:** `web` em `gru` (São Paulo) + Neon em `sa-east-1` (São Paulo) + prévias na Cloudflare CDN (PoPs BR).
   - **Custo fixo inicial abaixo de R$ 150/mês**, alinhado à meta de viabilidade do produto.
4. **Desvantagens:**
   - Exige `Dockerfile` enxuto e uso básico da CLI `flyctl` (facilmente automatizado via GitHub Actions).
   - Região `gru` do Fly.io tem acréscimo regional de ~62% em relação aos EUA `[FATO]`, compensado pelo uso de máquinas pequenas + auto-stop no worker.
5. **Complexidade:** **Baixa a Média**.
6. **Custo estimado:** **R$ 0** no ambiente local; em Produção inicial (5 fotógrafos), fixo cloud de **~$17,10/mês** (~R$ 104/mês com IOF+spread) e total estimado de **~$31,35–34,35/mês** (~R$ 191–209/mês, considerando worker contínuo mínimo até prova técnica de hibernação). Detalhamento completo em `INFRASTRUCTURE_COSTS.md`.
7. **Justificativa:** Elimina a complexidade de múltiplos provedores e taxas fixas desnecessárias (Vercel Pro/Supabase Pro) no Dia 1, entregando performance de produção no Brasil com caminho claro de escala.

---

## 6. Checklist Operacional Antes de Ir para Produção (Go-Live)

- [ ] Bucket `originals-private` com acesso público **bloqueado** e política **CORS** restrita ao domínio oficial.
- [ ] **Lifecycle Rule de 24h** ativa no R2 para abortar uploads multipart incompletos.
- [ ] Domínio customizado `cdn.<dominio>.com.br` apontado para `previews-public` com **Cloudflare Bot Fight Mode** ativo.
- [ ] Teste automatizado garantindo que `thumb` e `preview` possuem **0 bytes de metadados EXIF/GPS** e marca d'água visível.
- [ ] Integração da **Cloudflare Cache Purge API** testada no fluxo de takedown LGPD.
- [ ] Configuração do Prisma para **preservar o schema `pgboss`** durante `prisma migrate`.
- [ ] Registros **SPF, DKIM e DMARC** validados no Resend para entrega confiável de links mágicos de download.
