# Roadmap de Implementação (`IMPLEMENTATION_ROADMAP.md`)

> **Versão:** 1.1 (Fase 1 — Pesquisa e Arquitetura Revisada pela Regra Zero)  
> **Data de referência:** 08/12/2026  
> **Perfil de execução:** Fundador solo aprendendo desenvolvimento com apoio de IA, **desenvolvimento 100% local a custo R$ 0**, Staging sob demanda em free tiers e Produção com custos reais (`[Estimativa]` **~US$ 31,35–34,35/mês / ~R$ 191–209/mês** para 5 fotógrafos) ativada somente após gates jurídico, contábil e sandbox do gateway.

---

## 0. Separação Rigorosa dos 3 Ambientes

| Ambiente | Stack / Serviços | Quando Usar | Custo |
|---|---|---|---|
| **1. Local (Passo B — Etapa 1.1+)** | **Neon Free (`sa-east-1`)** + Modo Console (e-mail) + **Cloudflare R2 Free** (a partir da Etapa 1.2) + Worker Node.js simples + Gateway Mock | Todo o desenvolvimento das Etapas 1.1 a 1.5 (sem Docker) | **R$ 0/mês** |
| **2. Staging Controlado** | Neon Free (`sa-east-1`) + Cloudflare R2 Free (10 GB) + Resend Free + Mercado Pago **Sandbox Real** + deploy sob demanda | Homologação ponta a ponta após MVP funcional local | **US$ 0 – 5/mês** |
| **3. Produção Real** | Fly.io `gru` (`web` + `worker`) + Neon Launch + R2 Pago + Resend + Mercado Pago Produção | Somente após validação comercial, contábil, jurídica e sandbox | **Custos reais** |

---

## 1. Visão Macro das Fases

```mermaid
flowchart LR
    F0["Fase 0: Validação Concierge (Sem. 1-2)"] --> F1["Fase 1: MVP Core End-to-End (Sem. 3-7)"]
    F1 --> F2["Fase 2: Beta Regional Controlado (Sem. 8-11)"]
    F2 --> F3["Fase 3: Tração e Eficiência (Sem. 12-16)"]
```

| Fase | Janela Estimada `[Estimativa]` | Objetivo Central | Critério de Saída (Gate para Avançar) |
| :--- | :--- | :--- | :--- |
| **Fase 0 — Validação & Piloto Concierge** | Semanas 1–2 | Validar dor, precificação e disposição de uso **antes de escrever código pesado**. | 5–10 fotógrafos entrevistados + 1–2 organizadores locais + 2 fotógrafos comprometidos com evento piloto real. |
| **Fase 1 — MVP Core End-to-End** | Semanas 3–7 | Construir o fluxo completo: Upload → Processamento → Galeria Mobile → Guest Checkout Pix Split → Download Seguro + Takedown LGPD. | 1 evento real (ou simulado end-to-end com 500+ fotos) publicado, pago via Pix real (R$ 1–5) com split confirmado e original baixado no 4G. |
| **Fase 2 — Beta Regional Controlado** | Semanas 8–11 | Rodar 5–10 eventos reais no nicho âncora (esportes amadores adultos), medir conversão e eliminar atritos operacionais. | `>= 100` pedidos pagos, conversão `> 5%` `[Hipótese]`, e **`>= 3` fotógrafos publicando um 2º evento organicamente**. |
| **Fase 3 — Tração & Eficiência** | Semanas 12–16 | Aumentar ticket médio, reduzir atrito de busca sem biometria e otimizar custo de storage/receita recorrente. | Retenção comprovada na Fase 2 + decisões de negócio validadas (combos, OCR número de peito, Plano Pro). |

---

## 2. Estratégia de Desenvolvimento para Fundador Solo com IA

Para evitar o erro clássico de passar 3 meses construindo infraestrutura desconectada sem conseguir vender 1 foto, a construção da Fase 1 segue **3 regras de disciplina**:

1. **Fatias Verticais (*Vertical Slices*):** Cada etapa entrega algo testável no navegador (da UI até o banco), nunca "100% do backend primeiro e frontend depois".
2. **Um Módulo por Vez:** Respeitar a fronteira `src/modules/<dominio>/` desde o primeiro commit — isso mantém o contexto pequeno e preciso para agentes/ferramentas de IA gerarem código limpo sem quebrar outros módulos.
3. **Sem Over-Engineering Precoce:** Não implementar Redis, `Organizations`, pacotes complexos, `.zip` server-side, IA ou reconhecimento facial na Fase 1.

---

## 3. Detalhamento por Fase e Entregáveis Verificáveis

### Fase 0 — Validação & Piloto Concierge (Semanas 1–2)
*Zero código de aplicação. Foco em reduzir risco comercial e jurídico.*

* **Entregáveis:**
  1. **5–10 entrevistas** com fotógrafos de eventos esportivos/culturais regionais (roteiro em `PRODUCT_SCOPE.md`).
  2. **Decisões de `OPEN_QUESTIONS.md` fechadas** (nicho âncora, % comissão, Pix-only vs Cartão na v1, Neon vs Supabase).
  3. **Validação jurídica e contábil inicial:** confirmar CNAE/Simples Nacional (Fator R) para intermediação com split e minuta dos Termos de Uso (fotógrafo, comprador, política LGPD e proibição de galerias públicas infantis).
  4. **Ambiente Local Sem Docker (R$ 0):** conectar ao **Neon Free (`sa-east-1`)** e ao repositório privado no **GitHub** (`EMAIL_PROVIDER="console"` e Object Storage opcional na Etapa 1.1; Cloudflare R2 Free entra na Etapa 1.2).

---

### Fase 1 — MVP Core End-to-End (Semanas 3–7)
*Ordem técnica recomendada (6 blocos sequenciais, cada um com critério objetivo de conclusão):*

#### Etapa 1.1 — Fundação Local (R$ 0 Sem Docker), Banco e Auth (Semana 3) — **PRIMEIRA ETAPA DE IMPLEMENTAÇÃO**
* **Escopo:**
  * Conectar projeto no **Neon Free (`sa-east-1`)** (`EMAIL_PROVIDER="console"` e Object Storage opcional até a Etapa 1.2).
  * Inicializar repositório Next.js `16.5.1` (`output: "standalone"`), React `19.3.1`, TypeScript, Tailwind CSS `4.3.5`, shadcn `4.24.1`, TanStack Query v5 e Zustand v5.
  * Configurar **Prisma ORM `7.10.1`** (`prisma.config.ts` + `@prisma/adapter-pg`) conectado ao Neon Free com as **15 tabelas do MVP** (`DATABASE_MODEL.md`, incluindo `platform_settings`) e isolamento do schema `pgboss`.
  * Configurar **Better Auth `1.7.30`** (Email + Senha + Reset de senha via terminal em dev) com roles `photographer` e `admin` e helper de sessão (`getSessionPhotographer()`).
  * Criar estrutura de pastas `src/modules/{auth,catalog,uploads,media,checkout,payments,downloads,takedown}` e estrutura inicial simples do Worker em `src/worker/` (`pg-boss@12.41.0`, **sem scale-to-zero nem acionamento remoto**).
* **Entregável verificável:** Fotógrafo e Admin conseguem fazer login/logout/reset de senha localmente com dados persistidos no Neon Free, e `GET /api/health` + `npm run build` verdes.

#### Etapa 1.2 — Eventos, Subálbuns e Pipeline de Upload em Massa (Semana 4)
* **Escopo:**
  * Painel do Fotógrafo: CRUD enxuto de `Events` (título, data, local, preço único em centavos, flag evento privado + senha, checkbox obrigatório de declaração sobre menores gravado em `ConsentRecords`, `expires_at` padrão 90 dias) e `Albums` (subálbuns).
  * Configurar os 2 buckets no **Cloudflare R2** (`originals-private` e `previews-public` atrás da Cloudflare CDN + Lifecycle Rule de 24h para multipart incompleto).
  * Implementar endpoints em lote: `POST /api/uploads/check-hashes`, `POST /api/uploads/presign-batch` (Single-PUT `≤ 15 MB` / Multipart `> 15 MB`) e `POST /api/uploads/complete-batch`.
  * Frontend de upload com **Uppy (`@uppy/core` + `@uppy/aws-s3`)** + **Web Worker SHA-256 sob demanda** (4 paralelos) + barra de progresso agregada + retomada de falhos sem pré-visualização local de milhares de imagens.
* **Entregável verificável:** Subir uma pasta com **300+ fotos reais** pelo navegador, desconectar o Wi-Fi no meio, reconectar e concluir o lote sem duplicar arquivos no R2 nem travar a aba.

#### Etapa 1.3 — Worker Sharp (`pg-boss`), Marca d'Água e Galeria Mobile-First (Semana 5)
* **Escopo:**
  * Implementar o **Worker (`src/worker/`)** consumindo fila `pg-boss` no PostgreSQL:
    1. Baixar original do `originals-private`.
    2. Extrair `DateTimeOriginal` (`captured_at`), `width`, `height`, `dominant_color` e aplicar `.rotate()`.
    3. Gerar `thumb` (~400px WebP) e `preview` (~1200px WebP) com **marca d'água em tiling diagonal queimada nos pixels** e **strip 100% de EXIF/GPS**.
    4. Publicar no `previews-public` e atualizar status da foto para `ready`.
  * Polling de status do lote no painel do fotógrafo (`GET /api/uploads/batches/:id/status` a cada `3000 ms`, configurável via `platform_settings`).
  * Página pública do Evento (SSR com SEO + Open Graph p/ WhatsApp) + tela de desbloqueio por senha (quando `is_private = true`, rate limit 5 tent./15 min, cookie `HttpOnly` assinado por HMAC vinculado a `access_code_version` e `<meta name="robots" content="noindex, nofollow">`).
  * **Galeria Mobile-First:** paginação cursor-based + `@tanstack/react-virtual` (grid uniforme) + filtros sticky de **Subálbum** e **Faixa de Horário (`captured_at`)** + **`yet-another-react-lightbox`** + seleção rápida 1-toque em Zustand/`localStorage` + barra flutuante inferior.
* **Entregável verificável:** Navegar em galeria de **1.000+ fotos** em celular real no 4G com scroll fluido, filtros por subálbum/horário funcionando, posição de scroll preservada ao abrir/fechar lightbox e nenhuma prévia contendo metadados EXIF/GPS.

#### Etapa 1.4 — Pagamentos Pix Split 1:1 (Mercado Pago) e Guest Checkout (Semana 6)
* **Escopo:**
  * Onboarding OAuth do Fotógrafo no Mercado Pago (armazenando `access_token`/`refresh_token` criptografados com **AES-256-GCM** + job recorrente no `pg-boss` para renovação proativa antes da expiração de 6h).
  * Tela de **Guest Checkout** (Nome, E-mail, CPF, WhatsApp opcional, aceite de termos gravado em `ConsentRecords`), validando invariante `1 Order = 1 Photographer` no backend.
  * Emissão de Pix com split (`fee_model = platform_plus_gateway`, `10%` padrão ou `0%` piloto) via interface `PaymentProvider` (Mock em dev → Mercado Pago Checkout Transparente em Staging) + botão primário **"Copiar código Pix"** + QR Code.
  * Endpoint `POST /api/webhooks/mercadopago` (validação HMAC + tabela `WebhookEvents` idempotente + reconsulta na API do MP) + **fallback ativo** no polling `GET /api/orders/:id/status` + tratamento de **MED (`disputed_med`) e aprovação tardia (`late_approved`)** com revogação de `DownloadGrants`.
* **Entregável verificável:** Fluxo completo testado com Mock local e posteriormente validado em **Sandbox real do Mercado Pago** em Staging (confirmando `PAID`, split, `late_approved` e `disputed_med`).

#### Etapa 1.5 — Download Seguro, E-mail Transacional, Takedown LGPD e Admin Mínimo (Semana 7)
* **Escopo:**
  * Criação automática de `DownloadGrants` pós-`PAID` (token aleatório armazenado como hash SHA-256, validade 30 dias, limite 5–10 emissões, sem lock por IP).
  * Tela de download individual (Presigned GET URL de 5–10 min com `Content-Disposition: attachment` + registro de IP/UA em `AuditLogs`).
  * Integração **Resend**: envio automático do link mágico pós-compra + rota pública **"Reenviar meus pedidos"** por e-mail.
  * **Takedown LGPD:** modal sem login no rodapé da galeria e no menu (`...`) do lightbox criando `RemovalRequests`.
  * **Admin Mínimo:** aprovar/suspender fotógrafos, listar pedidos/repasses e fila de Takedown com botão 1-clique que marca `removed`, grava `AuditLogs` e chama a **Cloudflare Cache Purge API**.
  * Jobs de manutenção no `pg-boss`: GC semanal de órfãos (`pending_upload`/`failed` > 48h) e job diário de expurgo de retenção (`90 dias` pós-evento; mínimo `30 dias` pós-última compra para vendidas).
* **Entregável verificável:** Fluxo completo de produção validado de ponta a ponta (upload → compra Pix → e-mail recebido → download original → teste de takedown com purge efetivo na CDN).

---

### Fase 2 — Beta Regional Controlado (Semanas 8–11)
*Execução de 5–10 eventos reais com acompanhamento próximo do fundador.*

* **Prioridades de Produto & Engenharia:**
  1. **Instrumentação e métricas reais:** acompanhar funil básico (visitas → seleção → Pix gerado → Pix pago → download) e tempo médio de upload/processamento em pico de domingo à noite.
  2. **Cartão de Crédito à vista** (se não ativado na Fase 1, aproveitando o mesmo `PaymentProvider` do Mercado Pago).
  3. **1 regra simples de desconto progressivo / combo** (usando a coluna `pricing_rules_json` já reservada em `Events` — ex.: *"3+ fotos com 20% OFF"*) para elevar o ticket médio de R$ 20–25 para R$ 40–60 `[Hipótese]`.
  4. **Ajustes de UX baseados em gravações/suporte real** (ex.: melhorias no salvamento de fotos no iOS Safari / Android e QR Code pronto em PDF/PNG para o fotógrafo imprimir/compartilhar no evento).
  5. **Escala e hibernação do Worker (após prova técnica dedicada):** dimensionar concorrência/instâncias do Worker Sharp em Produção com base em métricas reais de pico, sem assumir `scale-to-zero` automático sem validação prévia.

---

### Fase 3 — Tração e Eficiência (Semanas 12–16, condicionada à retenção da Fase 2)
*Só construir após provar que fotógrafos voltam organicamente para um 2º e 3º evento.*

* **Prioridades:**
  1. **OCR de Número de Peito (IA não-biométrica):** integração assíncrona via **Gemini API (`Flash-Lite` / `Batch API`)** no Worker para indexar números de atletas em corridas/esportes (alto impacto em conversão sem risco biométrico LGPD — detalhes em `AI_ROADMAP.md`).
  2. **Monetização de Retenção (Plano Pro para Fotógrafos):** retenção estendida (6–12 meses em vez de 90 dias), opção de repassar taxa ao comprador e relatórios detalhados de vendas.
  3. **Evolução de Escala (quando > 50 fotógrafos ativos):** migrar fila para Redis/BullMQ ou ajustar compute do PostgreSQL/Worker (ex.: VPS dedicada para Sharp se CPU mensal justificar — ver `INFRASTRUCTURE_COSTS.md`), e avaliar split 1:N (`Pagar.me` / múltiplos fotógrafos no mesmo carrinho) e `Organizations` para estúdios.

---

## 4. Definição Clara da Primeira Etapa de Implementação (Passo B — Local R$ 0)

Assim que o fundador aprovar o Passo A (**"OK para Passo B"**), o primeiro marco de código (**Sprint 1 — Etapa 1.1**) terá escopo fechado e estrito em **ambiente 100% local (R$ 0)**:

1. **Banco Local-First em Nuvem Gratuita:** Neon Free (`sa-east-1`) + Modo Console de e-mail (`docker-compose.yml` opcional offline).
2. **Setup do repositório `myframe`:** Next.js `16.5.1` (`output: "standalone"`), React `19.3.1`, TypeScript, Tailwind CSS `4.3.5`, shadcn `4.24.1`, ESLint/Prettier e estrutura modular `src/modules/*`.
3. **Schema Prisma `7.10.1` (15 tabelas):** `prisma.config.ts` + `@prisma/adapter-pg` + migração inicial no Neon Free + isolamento do schema `pgboss`.
4. **Autenticação Better Auth `1.7.30`:** telas de Login, Cadastro de Fotógrafo (aguardando aprovação do Admin) e Reset de Senha + seed do primeiro usuário `admin` e de `platform_settings`.
5. **Estrutura inicial do Worker (`src/worker/`):** processo simples `pg-boss@12.41.0` + `GET /api/health` verificando conexão com Neon PostgreSQL (e tratando storage como opcional até a Etapa 1.2).

> **Regra de ouro para a Sprint 1:** Não escrever uma única linha de upload, galeria ou Mercado Pago antes que Auth + Banco (15 tabelas no Neon) + Worker básico estejam rodando de ponta a ponta.
