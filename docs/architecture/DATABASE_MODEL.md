# Modelagem do Banco de Dados (PostgreSQL + Prisma ORM v7+)

> **Projeto:** Marketplace Regional Brasileiro de Fotografias de Eventos  
> **SGBD / ORM:** PostgreSQL 16/17 (Neon Free `sa-east-1` em dev/staging → Neon Launch em Produção) + Prisma ORM `7.10.1` (`@prisma/adapter-pg`)  
> **Data:** 08/12/2026  
> **Escopo:** **15 tabelas de domínio/configuração no MVP** (+ tabelas internas do Better Auth `session`, `account`, `verification` e schema isolado `pgboss` para filas) e **6 entidades adiadas para Fase 2+** com plano de evolução sem reescrita.

---

## 1. Visão Geral e Diagrama Entidade-Relacionamento (MVP — 15 Tabelas de Domínio/Configuração)

```mermaid
erDiagram
    users ||--o| photographer_profiles : "possui (1:1)"
    users ||--o{ orders : "compra (opcional guest)"
    users ||--o{ consent_records : "registra aceite"
    users ||--o{ audit_logs : "ator (opcional)"
    users ||--o{ removal_requests : "resolve (admin)"

    photographer_profiles ||--o{ events : "cria"
    photographer_profiles ||--o{ upload_batches : "envia"
    photographer_profiles ||--o{ photos : "possui"
    photographer_profiles ||--o{ orders : "recebe (1 Order = 1 Photographer)"

    events ||--o{ albums : "organiza em"
    events ||--o{ upload_batches : "recebe"
    events ||--o{ photos : "contem"
    events ||--o{ orders : "origina"

    albums ||--o{ upload_batches : "destino opcional"
    albums ||--o{ photos : "agrupa"

    upload_batches ||--o{ photos : "rastreia"

    orders ||--|{ order_items : "contem"
    orders ||--o{ payments : "pago por"
    orders ||--o{ download_grants : "libera"

    photos ||--o{ order_items : "vendida em"
    photos ||--o{ download_grants : "autoriza download"
    photos ||--o{ removal_requests : "alvo LGPD"

    order_items ||--o| download_grants : "gera"

    webhook_events {
        uuid id PK
        varchar provider
        varchar provider_event_id UK
        varchar event_type
        varchar status
    }

    platform_settings {
        varchar key PK
        jsonb value_json
        uuid updated_by FK
        timestamptz updated_at
    }
```

---

## 2. Convenções e Notas Técnicas Críticas

1. **Chaves Primárias:** `UUID v7` (ou `UUID v4` com `gen_random_uuid()`). Preferir `UUID v7` gerado na aplicação para manter boa localidade de índice B-Tree em `photos`, `orders` e `audit_logs`.
2. **Valores Monetários:** Sempre em **centavos (`INTEGER`)** com sufixo `_cents` (nunca `FLOAT`/`DOUBLE`) para evitar erros de arredondamento. Percentuais de comissão em **basis points (`INTEGER`, sufixo `_bps`)** — ex.: `1500` = `15,00%`.
3. **Datas e Fusos:** Sempre `TIMESTAMPTZ` (UTC no banco; formatação `America/Sao_Paulo` na UI).
4. **Integração Prisma `7.10.1` + Better Auth `1.7.30` + `pg-boss` `12.41.0`:**
   - **Prisma `7.10.1`:** Utiliza `prisma.config.ts` na raiz (onde fica `datasource.url`), `provider = "prisma-client"` no `schema.prisma` e o driver adapter `@prisma/adapter-pg` (`PrismaPg`) em runtime. **Não** usar `prisma@8.0.0-rc.42` (`latest` no npm).
   - **Better Auth:** Cria/utiliza suas tabelas (`user` mapeado para `users`, `session`, `account`, `verification`) no schema `public` via `@better-auth/prisma-adapter`. As credenciais (`password` hash) ficam exclusivamente em `account`, evitando duplicação em `users`.
   - **`pg-boss` (Atenção Crítica):** O `pg-boss` cria automaticamente o schema separado `pgboss` no PostgreSQL. **Regra obrigatória:** manter o `schema.prisma` restrito ao schema `public` para que `prisma migrate` nunca tente alterar ou dropar as tabelas internas da fila (caso `multiSchema` seja ativado no futuro, declarar as tabelas `pgboss.*` em `tables.external` no `prisma.config.ts`).
5. **Integridade Financeira (`ON DELETE RESTRICT`):** Nenhuma entidade financeira (`orders`, `order_items`, `payments`, `download_grants`) nem `photos` já vendidas podem usar `ON DELETE CASCADE`. Toda remoção usa **soft-delete** (`deleted_at` + `status`).

---

## 3. Especificação das 15 Tabelas do MVP

### 3.1 `users`
Armazena fotógrafos, administradores e compradores opcionais (compradores usam *Guest Checkout* no MVP v1). Alinhada ao schema oficial do **Better Auth** (senhas/credenciais ficam na tabela `account`, nunca duplicadas aqui).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `email` | `VARCHAR(255)` | `UNIQUE NOT NULL` (normalizado em minúsculas) |
| `name` | `VARCHAR(160)` | `NOT NULL` |
| `email_verified` | `BOOLEAN` | `NOT NULL DEFAULT false` |
| `image` | `TEXT` | Nullable (campo padrão Better Auth) |
| `role` | `VARCHAR(20)` | `NOT NULL DEFAULT 'buyer'` (`buyer`, `photographer`, `admin`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `deleted_at` | `TIMESTAMPTZ` | Nullable (soft-delete) |

---

### 3.2 `photographer_profiles`
Perfil operacional e financeiro do vendedor (relação **1:1** com `users` no MVP).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `user_id` | `UUID` | `UNIQUE NOT NULL FK -> users(id) ON DELETE RESTRICT` |
| `display_name` | `VARCHAR(160)` | `NOT NULL` |
| `slug` | `VARCHAR(120)` | `UNIQUE NOT NULL` (URL pública do fotógrafo) |
| `bio` | `TEXT` | Nullable |
| `city` | `VARCHAR(100)` | Nullable |
| `state` | `CHAR(2)` | Nullable (UF) |
| `instagram_handle` | `VARCHAR(80)` | Nullable |
| `whatsapp_phone` | `VARCHAR(20)` | Nullable |
| `document_type` | `VARCHAR(10)` | Nullable (`cpf`, `cnpj`) |
| `document_hash` | `VARCHAR(64)` | Nullable (SHA-256 para busca/deduplicação sem expor dado cru) |
| `document_encrypted` | `TEXT` | Nullable (**criptografado com AES-256-GCM** para futura emissão de NFS-e da comissão) |
| `mp_user_id` | `VARCHAR(100)` | Nullable (ID da conta conectada no Mercado Pago) |
| `mp_access_token_enc` | `TEXT` | Nullable (**criptografado com AES-256-GCM**) |
| `mp_refresh_token_enc` | `TEXT` | Nullable (**criptografado com AES-256-GCM**) |
| `mp_token_expires_at` | `TIMESTAMPTZ` | Nullable (job proativo renova antes de expirar em 6h) |
| `commission_rate_bps` | `INTEGER` | `NOT NULL DEFAULT 1000` (`10,00%` padrão pós-piloto; `0` para fotógrafos piloto nos primeiros 60d) |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'pending_approval'` (`pending_approval`, `active`, `suspended`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.3 `events`
Evento fotográfico publicado no marketplace.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `photographer_id` | `UUID` | `NOT NULL FK -> photographer_profiles(id) ON DELETE RESTRICT` |
| `title` | `VARCHAR(200)` | `NOT NULL` |
| `slug` | `VARCHAR(160)` | `UNIQUE NOT NULL` |
| `description` | `TEXT` | Nullable |
| `event_date` | `DATE` | `NOT NULL` |
| `location_city` | `VARCHAR(100)` | `NOT NULL` |
| `location_state` | `CHAR(2)` | `NOT NULL` |
| `organizer_name` | `VARCHAR(160)` | Nullable |
| `cover_photo_id` | `UUID` | Nullable (sem FK cíclica rígida ou `DEFERRABLE`) |
| `default_photo_price_cents` | `INTEGER` | `NOT NULL` (preço único por foto no MVP v1; `CHECK > 0`) |
| `pricing_rules_json` | `JSONB` | Nullable (**reservado p/ Fase 2**: descontos progressivos/pacotes) |
| `is_private` | `BOOLEAN` | `NOT NULL DEFAULT false` (galeria privada p/ eventos restritos/menores) |
| `access_code_hash` | `TEXT` | Nullable (hash da senha/código quando `is_private = true`) |
| `access_code_version` | `INTEGER` | `NOT NULL DEFAULT 1` (incrementado ao alterar a senha; invalida cookies assinados ativos) |
| `allow_search_indexing` | `BOOLEAN` | `NOT NULL DEFAULT true` (forçado `false` -> `noindex` se `is_private`) |
| `has_minors_declared` | `BOOLEAN` | `NOT NULL DEFAULT false` (trava técnica LGPD/ECA no cadastro) |
| `original_metadata_policy` | `VARCHAR(24)` | Nullable (`preserve_original` \| `strip_gps` \| `strip_all_exif`; `NULL` = herda de `platform_settings`) |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'draft'` (`draft`, `published`, `archived`, `removed`) |
| `published_at` | `TIMESTAMPTZ` | Nullable |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` (calculado na criação via `retention_days_default` em `platform_settings`, padrão inicial `event_date + 90 dias`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `deleted_at` | `TIMESTAMPTZ` | Nullable |

---

### 3.4 `albums`
Subálbuns dentro de um evento (ex.: "Quadra 1", "Largada", "10h–11h") — **essenciais** para busca sem reconhecimento facial.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `event_id` | `UUID` | `NOT NULL FK -> events(id) ON DELETE RESTRICT` |
| `photographer_id` | `UUID` | `NOT NULL FK -> photographer_profiles(id) ON DELETE RESTRICT` |
| `name` | `VARCHAR(120)` | `NOT NULL` |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `deleted_at` | `TIMESTAMPTZ` | Nullable |

---

### 3.5 `upload_batches`
Rastreia o envio em massa e o processamento assíncrono de centenas/milhares de fotos.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `event_id` | `UUID` | `NOT NULL FK -> events(id) ON DELETE RESTRICT` |
| `album_id` | `UUID` | Nullable `FK -> albums(id) ON DELETE SET NULL` |
| `photographer_id` | `UUID` | `NOT NULL FK -> photographer_profiles(id) ON DELETE RESTRICT` |
| `total_files` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `uploaded_files` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `processed_files` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `failed_files` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `status` | `VARCHAR(24)` | `NOT NULL DEFAULT 'uploading'` (`uploading`, `processing`, `completed`, `partial_error`, `failed`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `completed_at` | `TIMESTAMPTZ` | Nullable |

---

### 3.6 `photos`
Metadados de cada fotografia. **Regra de privacidade:** NÃO armazenar `exif_json` bruto nem coordenadas GPS; apenas `captured_at`, `width`, `height` e `blurhash`/`dominant_color`.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `event_id` | `UUID` | `NOT NULL FK -> events(id) ON DELETE RESTRICT` |
| `album_id` | `UUID` | Nullable `FK -> albums(id) ON DELETE SET NULL` |
| `photographer_id` | `UUID` | `NOT NULL FK -> photographer_profiles(id) ON DELETE RESTRICT` |
| `upload_batch_id` | `UUID` | Nullable `FK -> upload_batches(id) ON DELETE SET NULL` |
| `file_hash` | `CHAR(64)` | `NOT NULL` (SHA-256 do arquivo original p/ deduplicação) |
| `original_filename` | `VARCHAR(255)` | `NOT NULL` |
| `original_key` | `TEXT` | `NOT NULL` (path no bucket privado `originals-private`) |
| `original_size_bytes` | `BIGINT` | `NOT NULL` |
| `preview_key` | `TEXT` | Nullable (path no bucket `previews-public` — 1200px WebP c/ marca d'água) |
| `thumb_key` | `TEXT` | Nullable (path no bucket `previews-public` — 400px WebP c/ marca d'água) |
| `width` | `INTEGER` | Nullable (preenchido pelo Worker Sharp após `.rotate()`) |
| `height` | `INTEGER` | Nullable (preenchido pelo Worker Sharp após `.rotate()`) |
| `blurhash` | `VARCHAR(64)` | Nullable (placeholder instantâneo na grade mobile) |
| `dominant_color` | `CHAR(7)` | Nullable (fallback hex `#RRGGBB`) |
| `captured_at` | `TIMESTAMPTZ` | Nullable (extraído de `DateTimeOriginal` antes do strip EXIF) |
| `price_cents` | `INTEGER` | Nullable (`NULL` = herda `events.default_photo_price_cents`) |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'pending_upload'` (`pending_upload`, `uploaded`, `processing`, `ready`, `failed`, `rejected`, `removed`) |
| `error_reason` | `VARCHAR(255)` | Nullable (ex.: arquivo corrompido ou dimensões inválidas) |
| `storage_expires_at` | `TIMESTAMPTZ` | Nullable (atualizado para `GREATEST(event.expires_at, now() + 30d)` quando vendida) |
| `purged_from_storage_at` | `TIMESTAMPTZ` | Nullable (preenchido após exclusão física no R2) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `deleted_at` | `TIMESTAMPTZ` | Nullable (soft-delete / takedown) |

---

### 3.7 `orders`
Pedido de compra. **Invariante obrigatória do MVP:** **`1 Order = 1 Photographer`** (compatível com Mercado Pago Split 1:1).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `order_code` | `VARCHAR(24)` | `UNIQUE NOT NULL` (código legível p/ suporte, ex: `MF-2026-8F3A21`) |
| `photographer_id` | `UUID` | `NOT NULL FK -> photographer_profiles(id) ON DELETE RESTRICT` |
| `event_id` | `UUID` | `NOT NULL FK -> events(id) ON DELETE RESTRICT` |
| `buyer_id` | `UUID` | Nullable `FK -> users(id) ON DELETE RESTRICT` (`NULL` em Guest Checkout) |
| `buyer_name` | `VARCHAR(160)` | `NOT NULL` |
| `buyer_email` | `VARCHAR(255)` | `NOT NULL` |
| `buyer_phone` | `VARCHAR(20)` | Nullable (WhatsApp opcional) |
| `buyer_document_hash` | `VARCHAR(64)` | Nullable (coleta mínima/configurável do CPF para Pix conforme exigência real validada em Sandbox MP; nunca guardar CPF cru sem necessidade fiscal) |
| `fee_model` | `VARCHAR(30)` | `NOT NULL DEFAULT 'platform_plus_gateway'` (`platform_plus_gateway`, `all_in`, `buyer_pays`) |
| `applied_commission_bps` | `INTEGER` | `NOT NULL` (snapshot da taxa de comissão aplicada no pedido, ex.: `1000` = 10% ou `0` no piloto) |
| `subtotal_cents` | `INTEGER` | `NOT NULL` |
| `discount_cents` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `platform_fee_cents` | `INTEGER` | `NOT NULL` (comissão da plataforma) |
| `gateway_fee_cents` | `INTEGER` | `NOT NULL DEFAULT 0` (taxa real informada pelo gateway após liquidação) |
| `photographer_net_cents` | `INTEGER` | `NOT NULL` |
| `total_cents` | `INTEGER` | `NOT NULL` |
| `status` | `VARCHAR(24)` | `NOT NULL DEFAULT 'pending'` (`pending`, `paid`, `expired`, `late_approved`, `refunded`, `partially_refunded`, `disputed_med`, `disputed`, `cancelled`) |
| `access_token_hash` | `CHAR(64)` | `UNIQUE NOT NULL` (SHA-256 do link mágico da página de download do pedido) |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` (expiração do QR Code Pix, ex.: 30 min) |
| `paid_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.8 `order_items`
Snapshot imutável das fotos compradas em um pedido.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `order_id` | `UUID` | `NOT NULL FK -> orders(id) ON DELETE RESTRICT` |
| `photo_id` | `UUID` | `NOT NULL FK -> photos(id) ON DELETE RESTRICT` |
| `unit_price_cents` | `INTEGER` | `NOT NULL` (preço congelado no momento da criação do pedido) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.9 `payments`
Registro transacional da cobrança junto ao gateway (`PaymentProvider`).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `order_id` | `UUID` | `NOT NULL FK -> orders(id) ON DELETE RESTRICT` |
| `provider` | `VARCHAR(30)` | `NOT NULL` (`mercado_pago`) |
| `provider_payment_id` | `VARCHAR(120)` | `UNIQUE NOT NULL` |
| `method` | `VARCHAR(20)` | `NOT NULL` (`pix`, `credit_card`) |
| `amount_cents` | `INTEGER` | `NOT NULL` |
| `status` | `VARCHAR(24)` | `NOT NULL` (`pending`, `approved`, `late_approved`, `rejected`, `cancelled`, `refunded`, `disputed_med`, `charged_back`) |
| `dispute_type` | `VARCHAR(24)` | Nullable (`pix_med`, `card_chargeback`, `operational`) |
| `dispute_status` | `VARCHAR(24)` | Nullable (`open`, `under_review`, `won`, `lost`, `resolved`) |
| `pix_qr_code` | `TEXT` | Nullable (copia-e-cola; pode ser limpo após expiração/pagamento) |
| `paid_at` | `TIMESTAMPTZ` | Nullable |
| `refunded_at` | `TIMESTAMPTZ` | Nullable (substitui tabela `Refunds` no MVP) |
| `refund_amount_cents` | `INTEGER` | Nullable |
| `refund_reason` | `TEXT` | Nullable |
| `raw_payload` | `JSONB` | Nullable (resposta sanitizada do gateway p/ auditoria) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.10 `webhook_events`
Garante **idempotência** no processamento de webhooks de pagamento.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `provider` | `VARCHAR(30)` | `NOT NULL` (`mercado_pago`) |
| `provider_event_id` | `VARCHAR(160)` | `NOT NULL` (`UNIQUE (provider, provider_event_id)`) |
| `event_type` | `VARCHAR(80)` | `NOT NULL` |
| `payload` | `JSONB` | `NOT NULL` |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'received'` (`received`, `processed`, `ignored`, `failed`) |
| `error_message` | `TEXT` | Nullable |
| `received_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |
| `processed_at` | `TIMESTAMPTZ` | Nullable |

---

### 3.11 `download_grants`
Controla a emissão sob demanda de Presigned GET URLs efêmeras (5–10 min) para cada foto comprada. **Sem lock por IP** (evita quebras no 4G brasileiro).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `order_id` | `UUID` | `NOT NULL FK -> orders(id) ON DELETE RESTRICT` |
| `order_item_id` | `UUID` | `UNIQUE NOT NULL FK -> order_items(id) ON DELETE RESTRICT` |
| `photo_id` | `UUID` | `NOT NULL FK -> photos(id) ON DELETE RESTRICT` |
| `token_hash` | `CHAR(64)` | `UNIQUE NOT NULL` (SHA-256 do token de autorização) |
| `download_count` | `INTEGER` | `NOT NULL DEFAULT 0` |
| `max_downloads` | `INTEGER` | `NOT NULL DEFAULT 10` (faixa recomendada: 5–10 emissões) |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` (padrão: `paid_at + 30 dias`) |
| `last_downloaded_at` | `TIMESTAMPTZ` | Nullable |
| `last_download_ip` | `INET` | Nullable (prova mínima em caso de disputa/chargeback) |
| `revoked_at` | `TIMESTAMPTZ` | Nullable (preenchido imediatamente em reembolso/chargeback) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.12 `removal_requests`
Fluxo público (sem login) de solicitação de remoção por LGPD / Direito de Imagem (Art. 18 LGPD / Art. 20 CC / ECA).

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `photo_id` | `UUID` | `NOT NULL FK -> photos(id) ON DELETE RESTRICT` |
| `event_id` | `UUID` | `NOT NULL FK -> events(id) ON DELETE RESTRICT` |
| `requester_name` | `VARCHAR(160)` | `NOT NULL` |
| `requester_email` | `VARCHAR(255)` | `NOT NULL` |
| `requester_phone` | `VARCHAR(20)` | Nullable |
| `reason` | `VARCHAR(40)` | `NOT NULL` (`self_image`, `minor_guardian`, `misuse`, `other`) |
| `details` | `TEXT` | Nullable |
| `is_minor_related` | `BOOLEAN` | `NOT NULL DEFAULT false` (aciona ocultação preventiva prioritária) |
| `status` | `VARCHAR(24)` | `NOT NULL DEFAULT 'open'` (`open`, `hidden_pending_review`, `approved_removed`, `rejected`) |
| `cdn_purged_at` | `TIMESTAMPTZ` | Nullable (confirmação da chamada à Cloudflare Cache Purge API) |
| `resolved_by` | `UUID` | Nullable `FK -> users(id) ON DELETE RESTRICT` |
| `resolved_at` | `TIMESTAMPTZ` | Nullable |
| `resolution_notes` | `TEXT` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.13 `consent_records` *(Minimalista Append-Only)*
Prova versionada de aceite de Termos de Uso, Política de Privacidade, autoria de fotos e declaração sobre menores de idade.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `user_id` | `UUID` | Nullable `FK -> users(id) ON DELETE RESTRICT` |
| `subject_email` | `VARCHAR(255)` | `NOT NULL` (cobre Guest Checkout) |
| `consent_type` | `VARCHAR(40)` | `NOT NULL` (`photographer_terms`, `event_minors_declaration`, `buyer_checkout_terms`, `privacy_policy`) |
| `document_version` | `VARCHAR(32)` | `NOT NULL` (ex.: `v1.0-2026-12`) |
| `document_hash` | `CHAR(64)` | `NOT NULL` (SHA-256 do texto legal aceito) |
| `reference_entity_type` | `VARCHAR(30)` | Nullable (`event`, `order`, `photographer_profile`) |
| `reference_entity_id` | `UUID` | Nullable |
| `ip_address` | `INET` | `NOT NULL` |
| `user_agent` | `TEXT` | Nullable |
| `accepted_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.14 `audit_logs` *(Minimalista Append-Only)*
Trilha imutável restrita a eventos críticos de segurança, financeiro e LGPD (Marco Civil da Internet Art. 15 e defesa de chargeback). Sem UI complexa no MVP.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `id` | `UUID` | `PK` |
| `actor_user_id` | `UUID` | Nullable `FK -> users(id) ON DELETE RESTRICT` |
| `actor_type` | `VARCHAR(20)` | `NOT NULL` (`admin`, `photographer`, `buyer_guest`, `system`, `webhook`) |
| `action` | `VARCHAR(60)` | `NOT NULL` (ex.: `download.url_issued`, `takedown.approved`, `order.marked_paid`, `payment.refunded`, `event.published`, `photographer.approved`) |
| `entity_type` | `VARCHAR(30)` | `NOT NULL` (`photo`, `event`, `order`, `payment`, `download_grant`, `removal_request`) |
| `entity_id` | `UUID` | `NOT NULL` |
| `ip_address` | `INET` | Nullable |
| `user_agent` | `TEXT` | Nullable |
| `metadata_json` | `JSONB` | Nullable (resumo sanitizado — **nunca** salvar tokens/senhas/CPF cru) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

---

### 3.15 `platform_settings` *(Parâmetros Configuráveis da Plataforma)*
Centraliza configurações operacionais e parâmetros sujeitos a revisão jurídica/comercial sem *hardcoding* no código. Pode ser combinada com defaults tipados por ambiente.

| Coluna | Tipo | Restrições / Observações |
| :--- | :--- | :--- |
| `key` | `VARCHAR(80)` | `PK` |
| `value_json` | `JSONB` | `NOT NULL` |
| `description` | `TEXT` | Nullable |
| `updated_by` | `UUID` | Nullable `FK -> users(id) ON DELETE RESTRICT` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` |

**Chaves iniciais previstas:**
- `retention_days_default`: `90` (dias pós-evento para originais não vendidos)
- `sold_retention_grace_days`: `30` (dias mínimos após última compra)
- `download_grant_expiry_days`: `30`
- `download_max_attempts`: `10`
- `batch_polling_interval_ms`: `3000`
- `original_metadata_policy`: `"preserve_original"` (`preserve_original` \| `strip_gps` \| `strip_all_exif`)
- `takedown_sold_original_policy`: `"keep_existing_grant_until_expiry"` (`revoke_and_purge` \| `keep_existing_grant_until_expiry`)
- `private_event_cookie_ttl_hours`: `24`
- `active_terms_versions`: `{ "photographer_terms": "v1.0-draft", "buyer_checkout_terms": "v1.0-draft", "privacy_policy": "v1.0-draft", "event_minors_declaration": "v1.0-draft" }`

---

## 3.16 Enums Oficiais (`snake_case` Minúsculo — Fonte Única de Verdade)

Todos os serviços, APIs, worker e frontend devem usar exclusivamente os valores abaixo:

| Entidade / Campo | Valores Permitidos (`snake_case`) |
| :--- | :--- |
| `events.status` | `draft`, `published`, `archived`, `removed` |
| `upload_batches.status` | `uploading`, `processing`, `completed`, `partial_error`, `failed` |
| `photos.status` | `pending_upload`, `uploaded`, `processing`, `ready`, `failed`, `rejected`, `removed` *(expurgo físico usa `purged_from_storage_at`, nunca um status separado)* |
| `orders.status` | `pending`, `paid`, `expired`, `late_approved`, `refunded`, `partially_refunded`, `disputed_med`, `disputed`, `cancelled` |
| `payments.status` | `pending`, `approved`, `late_approved`, `rejected`, `cancelled`, `refunded`, `disputed_med`, `charged_back` |
| `removal_requests.status` | `open`, `hidden_pending_review`, `approved_removed`, `rejected` |

---

## 4. Índices Críticos de Performance e Integridade

```sql
-- 1. Listagem paginada por cursor (keyset) em galerias com milhares de fotos
CREATE INDEX idx_photos_gallery_cursor
  ON photos (event_id, album_id, status, captured_at DESC NULLS LAST, id DESC)
  WHERE deleted_at IS NULL;

-- 2. Deduplicação de fotos no upload em massa por evento
CREATE UNIQUE INDEX uq_photos_event_hash_active
  ON photos (event_id, file_hash)
  WHERE deleted_at IS NULL AND status <> 'rejected';

-- 3. Monitoramento de lotes e GC de uploads órfãos (> 48h)
CREATE INDEX idx_photos_batch_status ON photos (upload_batch_id, status);
CREATE INDEX idx_photos_orphan_gc ON photos (status, created_at)
  WHERE status IN ('pending_upload', 'failed');

-- 4. Expurgo automático de originais vencidos (retenção 90d / +30d pós-compra)
CREATE INDEX idx_photos_storage_expiry ON photos (storage_expires_at)
  WHERE purged_from_storage_at IS NULL;

-- 5. Painel do fotógrafo (isolamento + ordenação)
CREATE INDEX idx_events_photographer_date ON events (photographer_id, event_date DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_orders_photographer_created ON orders (photographer_id, created_at DESC);

-- 6. Expiração de pedidos Pix pendentes e recuperação de pedidos por e-mail
CREATE INDEX idx_orders_pending_expiry ON orders (status, expires_at)
  WHERE status = 'pending';
CREATE INDEX idx_orders_buyer_email_created ON orders (buyer_email, created_at DESC);

-- 7. Idempotência de webhooks e acesso rápido a downloads
CREATE UNIQUE INDEX uq_webhook_events_provider_id ON webhook_events (provider, provider_event_id);
CREATE INDEX idx_download_grants_order ON download_grants (order_id);

-- 8. Fila de takedown LGPD (prioridade para menores) e auditoria
CREATE INDEX idx_removal_requests_open ON removal_requests (status, is_minor_related DESC, created_at ASC)
  WHERE status IN ('open', 'hidden_pending_review');
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, created_at DESC);
```

---

## 5. Isolamento Lógico, Retenção e Exclusão

### 5.1 Isolamento Lógico (Prevenção contra IDOR/BOLA)
- Todas as tabelas pertencentes ao vendedor carregam `photographer_id NOT NULL` (`events`, `albums`, `upload_batches`, `photos`, `orders`).
- **Regra obrigatória na camada de domínio (`src/modules/*`):** toda consulta ou mutação no painel do fotógrafo recebe `session.photographerId` extraído da sessão autenticada no servidor e aplica `WHERE photographer_id = session.photographerId`. Jamais confiar em `photographerId` vindo do payload/URL do cliente.
- **Evolução futura:** Row-Level Security (RLS) do PostgreSQL pode ser ativada na Fase 2 caso o marketplace passe a suportar estúdios multi-usuário (`Organizations`).

### 5.2 Política de Exclusão e Retenção de Dados *(Parâmetros Configuráveis — Sujeitos à Validação Jurídica)*

> Todos os prazos abaixo são **parâmetros iniciais configuráveis via `platform_settings`** (não codificados de forma rígida) e devem ser validados juridicamente antes da entrada em Produção.

| Categoria de Dado | Prazo Configurável Inicial | Ação ao Expirar / Takedown |
| :--- | :--- | :--- |
| **Originais de fotos NÃO vendidas (R2)** | **`90 dias`** (`retention_days_default`) após `events.event_date` | Job periódico exclui objeto do bucket `originals-private` e marca `purged_from_storage_at`. |
| **Originais de fotos VENDIDAS (R2)** | Maior entre **`90 dias`** do evento ou **`30 dias`** (`sold_retention_grace_days`) após a última compra | `photos.storage_expires_at` é estendido a cada venda; após expirar, expurgo físico do R2 (metadado permanece). |
| **Prévias e Thumbs (R2 + CDN)** | **`90 dias`** (ou até arquivamento do evento) | Excluídos no arquivamento ou **imediatamente** em `RemovalRequests` (`approved_removed`) + chamada à **Cloudflare Cache Purge API**. |
| **Takedown de foto JÁ VENDIDA** | Política configurável (`takedown_sold_original_policy`) | **Sempre:** oculta da vitrine (`removed`), apaga `thumb`/`preview`, purga CDN e preserva `orders`/`order_items`/`payments` (`ON DELETE RESTRICT`). **Para `originals-private` e `download_grants`:** se envolver menor de idade ou ordem judicial, aplica `revoke_and_purge` obrigatoriamente; nos demais casos, segue `takedown_sold_original_policy` (`keep_existing_grant_until_expiry` ou `revoke_and_purge`, conforme orientação jurídica). |
| **Uploads órfãos (`pending_upload`/`failed`)** | **48 horas** (e 24h via Lifecycle Rule p/ Multipart) | Job semanal de GC remove objeto órfão no R2 e limpa/marca registro no banco. |
| **Pedidos, Itens e Pagamentos** | **5 anos** *(referência fiscal/CDC a validar)* | Retenção obrigatória sem exclusão física; dados pessoais podem ser anonimizados após prazo legal. |
| **Logs de Auditoria (`audit_logs`)** | **Mínimo 6 meses** *(Marco Civil Art. 15, a validar)* | Arquivamento/rotação após 6–12 meses. |

---

## 6. As 6 Entidades Adiadas (Fase 2+) e Evolução Sem Reescrita

| Entidade Adiada | Por que foi cortada no MVP | Como evoluir na Fase 2+ sem reescrita |
| :--- | :--- | :--- |
| **`Organizations`** e **`OrganizationMembers`** | `[HIPÓTESE]` No MVP regional, 1 conta = 1 fotógrafo ou estúdio. Multi-tenancy de equipe (convites, papéis, split interno) dobra a complexidade de auth/UI. | Adicionar tabela `organizations` + coluna nullable `organization_id` em `events`/`photos`/`orders` com migração online; manter `photographer_id` como autor da foto. |
| **`PriceLists`** e **`Products`** | No MVP só existe 1 produto (foto digital avulsa) com preço único por evento (`events.default_photo_price_cents`). | Usar `events.pricing_rules_json` para descontos progressivos rápidos; criar `products`/`price_lists` apenas quando vender impressões/produtos físicos. |
| **`Carts`** (no banco) | Carrinho vive no cliente (Zustand + `localStorage`) e é validado no servidor ao criar `orders`, eliminando escritas desnecessárias no banco. | Criar tabela `carts` + `cart_items` somente quando implementar recuperação de carrinho abandonado por e-mail/WhatsApp. |
| **`Refunds`** | Estornos no MVP são raros e operados via painel do gateway + campos `refunded_at`, `refund_amount_cents` e `refund_reason` em `payments`. | Promover para tabela dedicada `refunds (1:N com payments)` quando habilitar reembolso parcial automatizado/self-service. |
