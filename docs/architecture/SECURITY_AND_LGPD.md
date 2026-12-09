# Segurança, Pagamentos e LGPD — Marketplace Regional de Fotografia de Eventos

> **Versão:** 1.0 (Fase 1 — Arquitetura Consolidada)  
> **Data de Referência das Fontes:** 08/12/2026  
> **Escopo:** Autenticação, RBAC, isolamento multi-tenant, proteção de arquivos originais, marca d'água, pagamentos com split no Brasil, LGPD, direitos de imagem, menores de idade, biometria (fora do MVP) e matriz de riscos.  
> **Legenda de Rigor:**  
> - `[FATO]` — Dado verificado em legislação ou documentação oficial (com fonte e data).  
> - `[ESTIMATIVA]` — Projeção técnica ou financeira para o MVP.  
> - `[HIPÓTESE / VALIDAÇÃO JURÍDICA]` — Premissa operacional ou interpretação jurídica que exige revisão formal por advogado especialista (LGPD/Direito Digital) e/ou contador antes do lançamento comercial (*Go-Live*).
> - **Aviso (Regra Zero):** Nenhuma política jurídica, fiscal ou de gateway descrita neste documento constitui validação legal, contábil ou aprovação do gateway. O código implementa **estruturas técnicas flexíveis configuráveis (`platform_settings`)** sem codificar regras jurídicas definitivas.

---

## 1. Autenticação, Autorização (RBAC) e Isolamento Lógico

### 1.1 Decisão Tecnológica: Provedor de Autenticação (7 Pontos)

1. **Tecnologia Recomendada:** **Better Auth** (open-source, TypeScript, rodando dentro do Monólito Modular Next.js 16 sobre o mesmo PostgreSQL gerenciado na Neon `sa-east-1`).
2. **Alternativas Avaliadas:** Supabase Auth, Clerk, Auth.js (NextAuth), implementação própria com JWT.
3. **Vantagens:** `[FATO]` Licença MIT com custo **$0 por MAU**; dados de usuários e sessões ficam 100% no banco PostgreSQL próprio (facilita chaves estrangeiras diretas, exclusão LGPD e soberania de dados); arquitetura modular com suporte nativo futuro a `organization`, OAuth social e 2FA sem reescrita (fonte: `better-auth.com`, 08/12/2026).
4. **Desvantagens:** Não oferece telas de login hospedadas prontas como o Clerk (exige formulários simples em `shadcn/ui`) e o gerenciamento de migrações/backups fica sob responsabilidade da aplicação.
5. **Complexidade:** Baixa a Média (CLI gera o schema Prisma automaticamente; no MVP v1 usamos apenas fluxo básico).
6. **Custo Estimado:** `[FATO]` **$0/mês** (self-hosted open-source; camada cloud gerenciada opcional a partir de $20/mês).  
   *Comparativo verificado em 08/12/2026:*
   - **Clerk:** Grátis até 50.000 MRU (com branding obrigatório), Pro a partir de **$25/mês** + ~$0,02/MRU excedente; dados hospedados na nuvem dos EUA (`clerk.com` / `idppricing.com`).
   - **Supabase Auth:** Grátis até 50.000 MAU (pausa após 7 dias sem uso), Pro **$25/mês** até 100.000 MAU — viável apenas se o fundador optar por hospedar o banco no Supabase Pro em vez do Neon Launch (`supabase.com`).
   - **JWT Próprio:** **$0 em licença**, porém **vetado** pelo alto risco de falhas críticas de segurança (rotação de refresh token, revogação de sessão, CSRF, session fixation, reset de senha inseguro) para um fundador em aprendizado.
7. **Justificativa:** Como compradores utilizam **Guest Checkout** no MVP, o sistema autentica inicialmente apenas 5–20 fotógrafos e 1 administrador. Better Auth entrega custo zero por usuário, zero *vendor lock-in* e alinhamento total com a meta de custo fixo enxuto (`~$25–35/mês`).

### 1.2 Escopo Minimalista de Auth no MVP v1

Para reduzir superfície de ataque e esforço de desenvolvimento no Dia 1:
* **Fotógrafos e Admin:** Apenas **E-mail + Senha (hash Argon2/scrypt via Better Auth) + Recuperação de Senha por e-mail (Resend)**. Sem OAuth social, sem 2FA obrigatório e sem painel de equipes no MVP v1 (evolução via plugins do Better Auth na Fase 2).
* **Compradores:** **Guest Checkout** (sem criação obrigatória de conta) + entrega do pedido por **link mágico assinado** enviado via Resend + rota pública segura **"Reenviar links dos meus pedidos"** (o comprador informa o e-mail e recebe os links válidos de seus pedidos pagos, com rate limiting para evitar enumeração de e-mails).
* **Segurança de Sessão:** Cookies `HttpOnly`, `Secure`, `SameSite=Lax`, proteção contra CSRF nas rotas mutáveis, e rate limiting nas rotas de login e reset de senha.

### 1.3 RBAC e Isolamento Multi-Tenant

No MVP v1, conforme a Baseline Arquitetural Unificada, as entidades `Organizations` e `OrganizationMembers` são adiadas para a Fase 2 (`1 conta = 1 fotógrafo`).

| Papel (`User.role`) | Permissões no MVP | Restrições Obrigatórias |
| :--- | :--- | :--- |
| **Visitante / Comprador (Guest)** | Navegar em galerias públicas (ou privadas com senha), comprar via Pix/Cartão, baixar fotos do próprio `DownloadGrant`, solicitar remoção LGPD (sem login). | Nunca acessa bucket `originals-private` diretamente; nunca lista pedidos de terceiros. |
| **`PHOTOGRAPHER`** | Gerenciar apenas seus próprios `Events`, `Albums`, `Photos`, `UploadBatches`, conectar conta Mercado Pago (OAuth) e visualizar seus próprios `Orders`/`Payments`. | **Proibido** ler, editar ou excluir recursos de outro fotógrafo; não pode reverter takedown de admin. |
| **`ADMIN`** | Gerenciar takedowns (`RemovalRequests`), suspender eventos/fotógrafos, visualizar auditoria (`AuditLogs`) e atuar em disputas/chargebacks. | Toda ação administrativa sensível (ex: takedown, suspensão, estorno) gera registro obrigatório em `AuditLogs`. |

**Regra de Ouro contra IDOR / BOLA (Broken Object Level Authorization):**
* Toda entidade pertencente ao vendedor (`Events`, `Albums`, `Photos`, `UploadBatches`, `Orders`) carrega `photographer_id NOT NULL`.
* Todas as consultas e mutações autenticadas no backend (`src/modules/*`) **devem extrair `photographer_id` exclusivamente da sessão validada no servidor** — nunca aceitar `photographerId` vindo do corpo da requisição ou query string.
* Na Fase 2, ao introduzir estúdios (`Organizations`), o isolamento evolui de `photographer_id` para `organization_id` sem reescrever a arquitetura.

---

## 2. Proteção de Arquivos Originais, Marca d'Água e Downloads

### 2.1 Decisão Tecnológica: Arquitetura de Proteção de Mídia (7 Pontos)

1. **Tecnologia Recomendada:** **2 Buckets separados no Cloudflare R2** (`originals-private` 100% privado + `previews-public` atrás da Cloudflare CDN) + **marca d'água queimada nos pixels via Worker Sharp** (em *tiling* diagonal) + tabela `DownloadGrants` emitindo **Presigned GET URLs efêmeras (5–10 min)**.
2. **Alternativas Avaliadas:** Marca d'água via CSS/Canvas no navegador (**rejeitada** — trivial de burlar via DevTools); proxy de download via servidor Node.js (risco de OOM e gargalo de banda); geração de `.zip` server-side (**rejeitada no MVP** — risco de OOM em containers de 512 MB); URLs públicas ofuscadas por UUID (inseguro contra compartilhamento/vazamento).
3. **Vantagens:** O arquivo original jamais possui URL pública; a marca d'água é inseparável da prévia; downloads vão direto do R2 para o navegador do comprador sem sobrecarregar a API e com **$0 de egress**; links assinados expiram em minutos.
4. **Desvantagens:** Exige pipeline assíncrono (`pg-boss` + Sharp) para processar cada foto antes de publicá-la e um endpoint autenticado para assinar cada download.
5. **Complexidade:** Média (padrão consolidado em arquiteturas S3/R2).
6. **Custo Estimado:** `[ESTIMATIVA]` **$0 em licenças**; custo apenas de armazenamento R2 ($0,015/GB-mês em 2026; reajuste anunciado para $0,0185/GB-mês em 2027) e operações Class A/B (detalhado em `INFRASTRUCTURE_COSTS.md`).
7. **Justificativa:** A foto original em alta resolução é o único ativo monetizável do marketplace. Um único vazamento de bucket destrói a confiança dos fotógrafos e inviabiliza o negócio.

### 2.2 Pipeline Seguro de Processamento e Política Configurável de Metadados (Worker Sharp)

Para atender simultaneamente à UX de busca por horário (sem biometria) e à privacidade LGPD:
1. **Leitura controlada:** O worker lê o original do bucket `originals-private`, extrai **apenas** `DateTimeOriginal` (salvo em `photos.captured_at`), `width`, `height`, calcula `blurhash`/cor dominante e aplica `.rotate()` (orientação EXIF).
2. **Proibição de persistência de GPS:** **Não salvar `exif_json` bruto ou coordenadas GPS no banco de dados.**
3. **Strip total nas prévias:** Remover **100% dos metadados EXIF/IPTC/XMP/GPS** ao gerar as versões públicas (`thumb` e `preview`).
4. **Política configurável para o original entregue (`original_metadata_policy`):** Configurada via `platform_settings` (com override opcional por evento) entre `preserve_original` (padrão inicial), `strip_gps` ou `strip_all_exif`. Caso mude no futuro para `strip_gps` ou `strip_all_exif`, a higienização ocorre **na ingestão** (gravando a versão limpa no bucket `originals-private`) para manter o download direto via Presigned GET sem proxy de aplicação.
5. **Marca d'água em Tiling Diagonal (Obrigatória em AMBOS os tamanhos):**
   - **Thumb (~400px WebP):** Marca d'água queimada nos pixels com opacidade calibrada para preservar legibilidade na grade mobile e impedir uso gratuito como foto de perfil (WhatsApp/Instagram).
   - **Preview (~1200px WebP, qualidade ~75–80%):** Marca d'água em padrão diagonal repetido (*tiling*) cobrindo áreas centrais (muito mais resistente a remoção por ferramentas de IA do que um logotipo isolado no canto).

### 2.3 Proteção de Downloads (`DownloadGrants`) e Anti-Scraping

* **Emissão do Grant:** Criado exclusivamente após confirmação server-side de pagamento `PAID` (nunca via redirect de frontend).
* **Token do Link Mágico:** Gerar token criptográfico aleatório de 256 bits (`crypto.randomBytes(32)`); armazenar **apenas o hash SHA-256** no banco (`DownloadGrants.token_hash`).
* **Presigned GET URL sob demanda:** Ao clicar em "Baixar" na página do pedido, o backend verifica:
  1. Validade do `token_hash`;
  2. Status do pedido `PAID` (não estornado/revogado);
  3. Validade temporal (**30 dias** após a compra);
  4. Limite de downloads (**5 a 10 emissões por foto** — generoso para reconexões no 4G, restritivo contra distribuição em massa).
  Em seguida, retorna Presigned GET URL do R2 com:
  - **TTL curto:** 5 a 10 minutos;
  - **`Content-Disposition: attachment; filename="evento-foto-XXXX.jpg"`** (força download no navegador);
  - **`Cache-Control: private, no-store`** na resposta HTTP da API que entrega a URL assinada;
  - **Sem lock por IP:** Não vincular a Presigned URL ao IP do cliente (em redes móveis 4G/5G brasileiras o IP muda frequentemente entre requisições e quebraria downloads legítimos).
* **Auditoria para Disputas:** Cada emissão de URL registra em `AuditLogs` (e incrementa contadores em `DownloadGrants`): `order_id`, `photo_id`, `timestamp`, `ip` e `user_agent`.
* **Anti-Scraping nas Prévias:** Ativar **Cloudflare Bot Fight Mode**, bloquear listagem direta de buckets R2 e aplicar **rate limiting por IP** nas rotas públicas de listagem de fotos (`/api/events/:slug/photos`).

---

## 3. Pagamentos e Split de Marketplace no Brasil

### 3.1 Comparativo de Gateways Brasileiros (Consulta em 08/12/2026)

| Gateway | Pix (Taxa) `[FATO]` | Cartão Crédito à Vista `[FATO]` | Split Nativo `[FATO]` | KYC / Vendedores `[FATO]` | Restrição Crítica p/ MVP |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mercado Pago** | **0,99%** (recebimento na hora) | ~3,99% (D+30) a ~4,98% (na hora) | **Split 1:1** (OAuth + `marketplace_fee`) e **Split 1:N** (até 10 sellers via Orders API + liberação comercial) | Aceita **CPF, MEI e CNPJ** via OAuth (altíssima penetração entre fotógrafos) | **Split 1:1 aceita apenas 1 vendedor por pagamento.** Exige invariante `1 Order = 1 Photographer` no MVP. |
| **Pagar.me** (Stone) | **~0,99% a 1,19%** (referência) | ~4,19% (D+2, Plano Essencial; varia por contrato) | **1:N nativo** (`split_rules` em Pix e Cartão), com controle granular de MDR e chargeback (`liable`) | Aceita **CPF (`individual`) e CNPJ (`company`)** | Exige onboarding comercial/aprovação de marketplace; taxas finais negociadas por volume. |
| **Efí Bank** (ex-Gerencianet) | **1,19%** (instantâneo) | 3,49% (D+31) | **1:N nativo** (até 20 contas no Pix; ilimitado no cartão); `mode=1/2` para rateio de taxa | Exige conta Efí para cada vendedor (via API de abertura de contas) | Maior fricção de onboarding: fotógrafos raramente possuem conta Efí prévia. |
| **Asaas** | **R$ 1,59 a R$ 2,15 fixo** (promo R$ 0,79–0,99 nos 3 primeiros meses) | R$ 0,49 + ~2,99% (D+32) | **1:N nativo** via `walletId` de subcontas | Conta-pai **exige CNPJ**; subcontas aceitam **CPF e CNPJ** | **Taxa fixa no Pix inviabiliza ticket baixo:** em 1 foto de R$ 20, R$ 1,99 consome **~10%** só de gateway. |
| **Stripe Connect Brasil** | **1,19%** | 3,99% + R$ 0,39 | Sim (Stripe Connect) | KYC Connect (maior fricção para PF/autônomo brasileiro) | Custos adicionais de Connect por conta ativa/payout em modelos customizados; menor familiaridade local. |

*Fontes oficiais e referências consultadas em 08/12/2026:* `mercadopago.com.br` (Developers — Split 1:1 / 1:N / Orders API), `abacatepay.com` (comparativos de taxas MP/Pagar.me), `pagar.me` / `stone.com.br`, `asaas.com` (API v3 subcontas/split), `nacao.digital`, `efipay.com.br` / `sejaefi.com.br`, `stripe.com/br/pricing`.

### 3.2 Decisão Tecnológica: Gateway e Split (7 Pontos)

1. **Tecnologia Recomendada:** **Mercado Pago Marketplace (Split 1:1 via OAuth)** no MVP v1 (**100% Pix via Checkout Transparente**, modelo **`10% de comissão + taxa do gateway paga pelo fotógrafo`**, com **`0%`** para piloto 60d), encapsulado atrás de uma interface `PaymentProvider` no backend (com provedor Mock no dev local) e sob a invariante **`1 Order = 1 Photographer`**. *(Cartão na Fase 2; homologação obrigatória em Sandbox real antes de Produção.)*
2. **Alternativas Avaliadas:** Pagar.me (principal alternativa de evolução caso carrinho multi-fotógrafo seja necessário na Fase 2+), Efí Bank, Asaas (viável apenas se ticket médio superar R$ 80), Stripe Connect Brasil.
3. **Vantagens:** Pix percentual a **0,99%** *(a reconfirmar em conta/Sandbox)*; **R$ 0 de mensalidade**; confiança consolidada no consumidor brasileiro; fotógrafos PF/MEI/PJ conectam a conta via OAuth em minutos.
4. **Desvantagens:** Split 1:1 não permite dividir uma única cobrança entre 2 fotógrafos diferentes; tokens OAuth expiram em **6 horas** exigindo rotina robusta de refresh; **Pix não é imune a disputas/devoluções (MED e bloqueio cautelar)**.
5. **Complexidade:** Média (OAuth + criptografia de tokens + webhook idempotente + fallback de polling + tratamento MED).
6. **Custo Estimado:** `[FATO — revalidar]` **R$ 0/mês fixo**; **0,99% por Pix** (pago pelo fotógrafo no modelo `platform_plus_gateway`).
7. **Justificativa:** É a única opção de prateleira sem aprovação comercial demorada que combina **Pix <= 1% (percentual)**, **split automático real** e **baixo atrito de KYC para fotógrafos CPF/MEI**.

### 3.3 Split Automático, Documentação Fiscal (NFS-e) e Repasse Manual

* **Decisão:** **Split Automático obrigatório desde o Dia 1. Repasse manual é vetado.**
* `[HIPÓTESE / VALIDAÇÃO JURÍDICA]` **Risco Tributário (Bitributação) e Dados Fiscais do Fotógrafo:** Para viabilizar a emissão futura de NFS-e exclusivamente sobre a comissão da plataforma, `photographer_profiles` armazena **`document_encrypted` (CPF/CNPJ criptografado com AES-256-GCM)** além de `document_hash`. A coleta de CPF do comprador em `orders` permanece mínima/configurável conforme exigência real validada no Sandbox do Mercado Pago.
* `[HIPÓTESE / VALIDAÇÃO JURÍDICA]` **Risco Regulatório (Banco Central):** Reter recursos de terceiros e liquidá-los manualmente aproxima a operação de arranjo de pagamento/subadquirência sem autorização do BACEN. Com o split automático em instituição de pagamento regulada (Mercado Pago), o fluxo financeiro é segregado na liquidação.
* **Ordem de Dedução no Mercado Pago `[FATO — validar em Sandbox]`:** O Mercado Pago desconta primeiro a taxa do gateway e em seguida o `marketplace_fee`. Como o modelo aprovado é `platform_plus_gateway` (`10% + gateway`), o backend registra `fee_model` e `applied_commission_bps` em `orders` para conciliação exata.

### 3.4 Arquitetura Resiliente de Pagamentos: OAuth, Webhooks Idempotentes e Fallback Ativo

```mermaid
sequenceDiagram
    participant B as "Comprador (Browser)"
    participant API as "Next.js API (Fly.io)"
    participant DB as "PostgreSQL (Neon)"
    participant MP as "Mercado Pago API"
    participant R2 as "Cloudflare R2 (Privado)"

    B->>API: "POST /api/orders (eventId, photoIds, email, nome, CPF)"
    API->>DB: "Cria Order (status: PENDING, photographer_id)"
    API->>MP: "Cria Pagamento Pix c/ token do seller + marketplace_fee"
    MP-->>API: "Retorna QR Code + Copia e Cola + mp_payment_id"
    API-->>B: "Exibe Pix + inicia polling (2-3s)"

    par Fluxo Primario (Webhook)
        MP->>API: "POST /api/webhooks/mercadopago (x-signature)"
        API->>API: "Valida assinatura HMAC x-signature"
        API->>DB: "INSERT WebhookEvents (event_id UNIQUE)"
        API->>MP: "GET /v1/payments/{id} (confirmacao ativa)"
        MP-->>API: "status: approved"
        API->>DB: "Transacao: Order=PAID + cria DownloadGrant + AuditLog"
    and Fluxo Fallback (Polling > 15s)
        B->>API: "GET /api/orders/{id}/status"
        Note over API,MP: "Se PENDING ha >15s, API consulta GET /v1/payments/{id}"
        API->>MP: "GET /v1/payments/{id}"
        MP-->>API: "status: approved"
        API->>DB: "Executa mesma rotina idempotente (Order=PAID + DownloadGrant)"
        API-->>B: "Retorna status: PAID + link/lista de downloads"
    end

    B->>API: "GET /api/downloads/{token}/{photoId}"
    API->>DB: "Valida hash, status PAID, prazo 30d e limite 5-10x + grava AuditLog"
    API->>R2: "Gera Presigned GET URL (TTL 5-10 min)"
    API-->>B: "Redireciona / entrega URL efemera (no-store)"
```

**Controles Obrigatórios de Segurança Financeira:**
1. **Gestão de Tokens OAuth do Fotógrafo:**
   - Criptografar `access_token` e `refresh_token` em repouso no PostgreSQL usando **AES-256-GCM** com chave armazenada em secret do Fly.io (nunca em texto plano).
   - Implementar **job agendado (`pg-boss`) de renovação proativa** (tokens MP expiram em 6 horas) + renovação *on-demand* antes de criar cobrança se faltar < 30 min para expirar.
   - Em caso de revogação do OAuth pelo fotógrafo, pausar automaticamente o checkout de seus eventos e enviar alerta imediato por e-mail.
2. **Webhooks Idempotentes e Verificados:**
   - Validar obrigatoriamente o header de assinatura criptográfica do Mercado Pago (`x-signature`) antes de processar.
   - Registrar o identificador único da notificação em `WebhookEvents` (`UNIQUE`). Notificações repetidas retornam `200 OK` sem efeitos colaterais.
   - **Nunca liberar download apenas por parâmetros de URL de retorno do checkout.**
3. **Fallback Ativo no Polling:**
   - Se o webhook atrasar (comum em picos de Pix), o endpoint `GET /api/orders/:id/status` — após ~15 segundos em `PENDING` — consulta ativamente `GET /v1/payments/{id}` no Mercado Pago (com throttle/lock por pedido) e executa exatamente a mesma rotina transacional idempotente do webhook.
4. **MED (Mecanismo Especial de Devolução), Bloqueio Cautelar e Falhas Operacionais no Pix:**
   - **O Pix não é livre de contestação ou devolução.** Em casos de suspeita de fraude/golpe, o banco pagador pode acionar o **MED (Banco Central)**, gerando bloqueio cautelar e eventual devolução de recursos mesmo após a entrega da foto.
   - **Tratamento técnico flexível:** `orders.status` e `payments.status` suportam `disputed_med` (com `dispute_type = 'pix_med'` e `dispute_status`) e `late_approved` (quando o webhook aprova um Pix pago próximo ou após a expiração de 30 min do pedido, permitindo decidir entre liberar o download ou acionar estorno automático).
   - Ao receber notificação de reembolso, bloqueio MED (`disputed_med`) ou contestação (`charged_back`), **revogar imediatamente todos os `DownloadGrants`** do pedido (`revoked_at = NOW()`), registrar em `AuditLogs` (IP, timestamp, user-agent, histórico de downloads para eventual defesa) e alertar o Admin e o Fotógrafo.
   - **Política de reembolso configurável:** textos e regras de reembolso ficam parametrizados (`platform_settings` / `ConsentRecords`) sujeitos à revisão jurídica frente ao Art. 49 do CDC antes do Go-Live.
5. **E-mail Transacional Seguro (Resend):**
   - Configurar obrigatoriamente registros DNS **SPF, DKIM e DMARC** no domínio `.com.br` antes do lançamento para evitar que links mágicos de download caiam em spam ou sofram spoofing.

---

## 4. LGPD, Direitos de Imagem e Menores de Idade

### 4.1 Bases Legais e Direito de Imagem

* `[FATO]` **Direito de Imagem (Código Civil, Art. 20 e Súmula 403 do STJ):** A exposição ou comercialização de imagem de pessoa identificável sem autorização pode ensejar indenização por dano moral independentemente de prova de prejuízo.
* `[HIPÓTESE / VALIDAÇÃO JURÍDICA]` **Arranjo Jurídico Defensável para Eventos Adultos:**
  1. **Cadeia contratual com o Organizador:** Priorizar eventos (ex: corridas de rua, campeonatos esportivos amadores adultos, congressos) cujo regulamento de inscrição contenha cláusula expressa de ciência e autorização de captação e comercialização fotográfica por fotógrafos credenciados.
  2. **Bases Legais LGPD (Art. 7º):** Combinação de **Execução de Contrato** (Art. 7º, V — regulamento do evento/compra) e **Legítimo Interesse** (Art. 7º, IX — com teste de proporcionalidade/LIA), **sempre acompanhada de transparência clara e canal imediato de oposição/remoção (opt-out/takedown)**.
  3. **Responsabilidade do Fotógrafo:** No cadastro e na publicação de cada evento, o fotógrafo firma aceite versionado (gravado em `ConsentRecords` com `terms_version`, `accepted_at`, `ip` e `user_agent`) declarando autoria das imagens, autorização/credenciamento no evento e responsabilidade regressiva por reclamações de terceiros.

### 4.2 Proteção Crítica de Menores de Idade (Art. 14 LGPD + ECA)

* `[FATO]` **Art. 14 da LGPD e Enunciado CD/ANPD nº 1/2023 (DOU 24/05/2023):** A ANPD consolidou que o tratamento de dados de crianças (<12 anos) e adolescentes (12–18 anos) pode se apoiar nas bases dos arts. 7º e 11º da LGPD **desde que prevaleça o melhor interesse do menor** avaliado no caso concreto; contudo, o Art. 14 §1º exige **consentimento específico e em destaque de pelo menos um dos pais ou responsável legal** para crianças, e os **Arts. 17 e 18 do ECA** impõem proteção integral contra exposição indevida da imagem de menores (fonte: `gov.br/anpd`, 2023).
* **Política e Travas Técnicas Obrigatórias no MVP:**
  1. **Proibição de galerias públicas infantis/escolares no MVP:** Termos de Uso vedam a publicação aberta de eventos escolares, infantis ou categorias de base menores de idade sem autorização formal.
  2. **Trava Técnica 1 — Declaração Obrigatória no Cadastro do Evento:** Checkbox obrigatório (desmarcado por padrão) antes de publicar qualquer evento: *"Declaro que este evento não consiste em evento escolar/infantil aberto ao público e que possuo autorização para captação e comercialização das imagens"*, gravado em `ConsentRecords` (timestamp, IP, versão do termo).
  3. **Trava Técnica 2 — Galeria Privada por Senha/Código (`is_private`) + `noindex`:** Para eventos fechados ou que envolvam famílias/menores com autorização formal do organizador/escola, o evento **deve** operar em modo privado (acesso restrito por código/senha distribuído aos responsáveis) e emitir headers/meta tags `X-Robots-Tag: noindex, nofollow` para impedir indexação no Google/buscadores. O desbloqueio via `POST /api/events/:slug/unlock` aplica **rate limit por IP + `event_id`** (ex.: 5 tentativas / 15 min) e emite **cookie `HttpOnly`, `Secure` (HTTPS), `SameSite=Lax` assinado (HMAC)** contendo `{ eventId, accessCodeVersion, exp }` (TTL configurável via `platform_settings`, padrão 24h), invalidado automaticamente se o fotógrafo alterar o código (`access_code_version++`).
  4. **Trava Técnica 3 — Prioridade Máxima no Takedown:** Solicitações de remoção marcadas com o motivo *"Sou responsável por menor de idade na foto"* disparam ocultação preventiva imediata (ou SLA máximo de 24h) com alerta prioritário ao Admin.

### 4.3 Procedimento de Takedown (Art. 18 LGPD) e Cache Purge

O canal de remoção deve estar visível no rodapé de toda galeria pública e no menu (`...`) do lightbox de cada foto, **sem exigir criação de conta ou login**.

```mermaid
flowchart LR
    A["Titular/Responsavel clica em Solicitar Remocao"] --> B["Formulario sem login (Nome, Contato, Motivo, URL/ID)"]
    B --> C["Grava RemovalRequests (status: OPEN) + AuditLog"]
    C --> D{"Envolve menor de idade?"}
    D -- "Sim" --> E["Ocultacao preventiva imediata da foto na API"]
    D -- "Nao" --> F["Fila Admin (SLA <= 24h-48h)"]
    E --> G["Notifica Admin e Fotografo"]
    F --> G
    G --> H["Aprovacao de Remocao (Admin)"]
    H --> I["Apaga preview/thumb no R2 + trata original/grant conforme takedown_sold_original_policy"]
    I --> J["Chama Cloudflare Cache Purge API (URLs thumb e preview)"]
    J --> K["Atualiza RemovalRequests=approved_removed + AuditLog + e-mail ao solicitante"]
```

* **Detalhe Crítico de Infra (`Cloudflare Cache Purge`):** Como as prévias no R2/CDN utilizam cache agressivo (`Cache-Control: public, max-age=31536000, immutable`), **apagar o arquivo no R2 não remove a foto da borda da CDN**. O endpoint administrativo de conclusão de takedown **deve obrigatoriamente chamar a Cloudflare Cache Purge API** para as URLs de `thumb` e `preview` da foto removida.

* **Conflito Takedown vs. Foto Já Vendida (Regra Padronizada):**
  1. **Sempre:** ocultar imediatamente da vitrine (`photos.status = 'removed'`, `deleted_at = NOW()`), apagar `thumb` e `preview` de `previews-public` e chamar a **Cloudflare Cache Purge API**.
  2. **Nunca:** executar `DELETE` físico em `orders`, `order_items`, `payments` ou no registro de `photos` vendidas (`ON DELETE RESTRICT`, preservando trilha financeira por 5 anos).
  3. **Originais (`originals-private`) e `download_grants` já pagos:** seguem política configurável **`takedown_sold_original_policy`** em `platform_settings` — sendo **`revoke_and_purge` obrigatório** em casos envolvendo menores de idade (`is_minor_related = true`) ou ordem judicial, e `keep_existing_grant_until_expiry` (ou `revoke_and_purge`, conforme orientação jurídica) nos demais casos.

### 4.4 Política de Retenção e Ciclo de Vida de Dados *(Parâmetros Configuráveis — Sujeitos à Revisão Jurídica)*

| Categoria de Dado | Prazo de Retenção no MVP | Base / Justificativa |
| :--- | :--- | :--- |
| **Fotos Originais e Prévias (não vendidas)** | **90 dias** após a data do evento | Minimização LGPD + controle de custo R2 (expurgo físico automatizado via job). |
| **Fotos Originais (vendidas)** | Maior prazo entre **90 dias do evento** ou **30 dias após a última compra** | Garante integridade da janela de download de 30 dias do `DownloadGrant`. |
| **Pedidos, Pagamentos e Metadados Fiscais** (`Orders`, `Payments`) | **5 anos** | `[FATO]` Prazo prescricional tributário/fiscal (CTN) e CDC (Art. 27). |
| **Registros de Acesso e Auditoria** (`AuditLogs`) | **Mínimo 6 meses** (recomendado 12–24 meses p/ downloads pagos) | `[FATO]` Marco Civil da Internet (Lei 12.965/2014, Art. 15) + defesa em chargebacks. |
| **Registros de Consentimento e Takedown** (`ConsentRecords`, `RemovalRequests`) | **5 anos** | Prova de conformidade perante ANPD e defesa em eventuais ações cíveis. |

---

## 5. Biometria e Reconhecimento Facial (ESTRITAMENTE FORA DO MVP)

> **Diretriz Arquitetural:** Reconhecimento facial e busca por selfie **NÃO serão implementados no MVP** (nem na Fase 2 inicial). Esta seção documenta os requisitos mínimos caso o fundador avalie o recurso no futuro (Fase 3+).

### 5.1 Riscos Jurídicos (LGPD)
* `[FATO]` **Dado Pessoal Sensível (LGPD, Art. 5º, II):** Dados biométricos vinculados a uma pessoa natural têm regime jurídico agravado.
* `[FATO]` **Restrição de Bases Legais (LGPD, Art. 11):** **Não é permitido usar Legítimo Interesse** para tratamento de dados biométricos. O tratamento exige **consentimento específico e destacado** do titular (Art. 11, I) ou hipóteses restritas que raramente se aplicam a marketplaces comerciais de fotografia.
* **O Paradoxo da Galeria de Evento:** Para que um comprador encontre suas fotos enviando uma *selfie*, o sistema precisaria previamente extrair vetores biométricos (*face embeddings*) de **todos os milhares de rostos presentes nas fotos do evento** — inclusive de pessoas que nunca entraram no site, não deram consentimento destacado e podem ser menores de idade. Isso expõe a plataforma a sanções da ANPD e ações coletivas.

### 5.2 Riscos Técnicos e de Privacidade
1. **Irreversibilidade do Vazamento:** *Face embeddings* (vetores numéricos) continuam sendo dados biométricos identificáveis. Diferente de uma senha ou cartão, ninguém pode "trocar de rosto" após um vazamento.
2. **Governança Obrigatória Prévia:** Exigiria elaboração formal de **RIPD (Relatório de Impacto à Proteção de Dados)**, nomeação de DPO/Encarregado, criptografia isolada de vetores, exclusão imediata da selfie e dos vetores logo após a busca/expiração do evento e fluxo de *opt-out* biométrico.
3. **Custo e Falsos Positivos:** Serviços como AWS Rekognition adicionam custo variável relevante por evento e risco de falsos positivos (expor fotos de terceiros semelhantes).

### 5.3 Alternativa Segura para MVP e Fase 2
* **No MVP:** Navegação por **Subálbuns + Filtro por Faixa de Horário (`photos.captured_at` extraído do EXIF)** + grade virtualizada mobile-first.
* **Na Fase 2 (se nicho esportivo):** **OCR de Número de Peito** (leitura de texto/números em camisetas de corrida via visão computacional — **não constitui biometria**).

---

## 6. Matriz de Riscos Consolidada

| ID | Risco | Categoria | Prob. | Impacto | Mitigação Obrigatória no MVP |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **R1** | Vazamento de fotos originais sem pagamento | Segurança | Média | **Crítico** | Bucket `originals-private` 100% fechado + marca d'água tiling em thumb e preview (Sharp) + Presigned GET URL 5–10 min via `DownloadGrants`. |
| **R2** | Bitributação ou enquadramento irregular no BACEN | Fiscal / Legal | Alta | **Crítico** | **Split automático obrigatório desde o Dia 1** (Mercado Pago 1:1) + validação contábil de NFS-e apenas sobre a comissão. |
| **R3** | Processo judicial por imagem de menor (ECA/LGPD) | Jurídico | Média | **Crítico** | Proibir galerias públicas infantis/escolares no MVP + checkbox obrigatório (`ConsentRecords`) + modo galeria privada com senha e `noindex` + takedown prioritário. |
| **R4** | Foto removida (takedown) continuar acessível na CDN | LGPD / Infra | Alta | **Alto** | Chamada obrigatória à **Cloudflare Cache Purge API** integrada ao endpoint de conclusão de takedown. |
| **R5** | Expiração de OAuth token do MP no pico de domingo | Pagamentos | Alta | **Alto** | Criptografia AES-256-GCM dos tokens no DB + job proativo de refresh (`pg-boss`) + refresh sob demanda antes do checkout. |
| **R6** | Webhook Pix atrasado travar entrega da foto | Pagamentos / UX | Média | **Alto** | Fallback ativo no polling (`GET /api/orders/:id/status` consulta `GET /v1/payments/{id}` após 15s) usando rotina idempotente + `WebhookEvents` unique. |
| **R7** | Taxa fixa de Pix corroer margem em foto avulsa | Negócio | Alta | **Alto** | Adotar Mercado Pago (**0,99% percentual**) em vez de gateways com taxa fixa no Pix (ex: Asaas R$ 1,59–2,15). |
| **R8** | IDOR (fotógrafo acessar dados/fotos de outro) | Segurança | Média | **Alto** | Filtro obrigatório por `photographer_id` extraído da sessão server-side em todas as queries/rotas; testes de autorização. |
| **R9** | Vazamento de localização GPS dos participantes | Privacidade | Alta | **Médio** | Extrair apenas `DateTimeOriginal`/dimensões no Sharp, não salvar `exif_json` no banco e fazer **strip 100% de EXIF/GPS** nas prévias. |
| **R10** | Chargeback em cartão após download da foto | Financeiro | Média | **Médio** | Priorizar Pix no checkout + trilha de `AuditLogs` (IP, timestamp, user-agent, entrega de e-mail) + revogação imediata do `DownloadGrant` em caso de estorno. |
| **R11** | Links mágicos de download caírem em spam / spoofing | Segurança / UX | Média | **Médio** | Resend com DNS **SPF, DKIM e DMARC** configurados + rota "Reenviar links dos meus pedidos" com rate limiting. |

---

## 7. Checklist de Validação Jurídica e Contábil Pré-Go-Live

Antes de cobrar a primeira comissão comercial fora de testes fechados, o fundador deve validar os seguintes pontos marcados como `[HIPÓTESE / VALIDAÇÃO JURÍDICA]`:

1. **Advogado (LGPD / Direito Digital / Consumidor):**
   - Redação final dos **Termos de Uso do Fotógrafo** (declaração de autoria, credenciamento, proibição de menores sem autorização e cláusula de responsabilidade regressiva).
   - Redação final dos **Termos de Uso do Comprador** e **Política de Privacidade (LGPD)** (licença de uso pessoal das fotos, janela de download de 30 dias, política de retenção de 90 dias e canal de Encarregado/DPO).
   - **Cláusula-modelo de Cessão de Imagem** para fornecer gratuitamente aos organizadores de eventos regionais incluírem em seus regulamentos de inscrição.
   - Confirmação se os arquivos **originais entregues ao comprador** devem manter EXIF intacto (preferência de fotógrafos) ou também remover tags de GPS.
2. **Contador (Tributário / Fiscal):**
   - Abertura/enquadramento de **CNPJ** e **CNAE** adequado para intermediação de negócios / marketplace digital (avaliando enquadramento no Simples Nacional e impacto do **Fator R** entre Anexo III e Anexo V).
   - Confirmação do fluxo de emissão de **NFS-e exclusivamente sobre a comissão retida no split** (e responsabilidade fiscal de cada fotógrafo PF/MEI/PJ pela venda das fotos).
3. **Sandbox Real do Mercado Pago (Obrigatório Pré-Staging/Produção):**
   - Validar em conta Sandbox real: exigência de CPF no Checkout Transparente Pix, comportamento líquido do `marketplace_fee` no Split 1:1, fluxo exato de refresh de tokens OAuth (6h), assinatura `x-signature` de webhooks e simulação de devolução/MED.
