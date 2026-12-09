# Decisões Pendentes de Aprovação do Fundador (`OPEN_QUESTIONS`)

> **Projeto:** Marketplace Regional Brasileiro de Fotografias de Eventos  
> **Fase:** 1 — Consolidação de Arquitetura (Pós-Auditoria Técnica — Regra Zero)  
> **Data:** 08/12/2026  
> **Status:** **Aprovado pelo Fundador (08/12/2026)** — Decisões comerciais e técnicas fechadas para o MVP local.  
> **Nota de Rigor (Regra Zero):** Nenhuma decisão aprovada comercialmente aqui deve ser interpretada como validação jurídica, fiscal/contábil ou homologação do gateway de pagamento. Todos os itens marcados com **Gate Externo** exigem validação formal (advogado, contador e Sandbox real do Mercado Pago) antes de Staging/Produção.

---

## Resumo Executivo das Decisões Aprovadas e Gates Externos

| ID | Decisão | Categoria | Decisão Aprovada pelo Fundador (08/12/2026) | Gate / Status |
| :--- | :--- | :--- | :--- | :--- |
| **Q1** | Banco de Dados + Auth no MVP | Infra / Custo | **Neon Free (`sa-east-1`, R$ 0) em dev** → **Neon Launch + Better Auth** em Produção | **Aprovado** |
| **Q2** | Estrutura de Comissão & Taxa do Gateway | Negócio / Financeiro | **10% de comissão + taxa do gateway paga pelo fotógrafo** (padrão pós-piloto) + **0% para piloto (60d)**; campos `fee_model` e `applied_commission_bps` em `orders` | **Aprovado** *(validar cálculo em Sandbox MP)* |
| **Q3** | Pix-only no MVP v1 vs Pix + Cartão | Produto / Risco | **Lançar MVP v1 100% Pix** (Cartão na Fase 2), com tratamento explícito de **MED, bloqueio cautelar, devolução e aprovação tardia** | **Aprovado** |
| **Q4** | Mercado Pago Checkout Transparente vs Pro | Produto / UX | **Checkout Transparente Pix via API direta** | **Aprovado** *(validação obrigatória em Sandbox MP)* |
| **Q5** | Política Oficial de Retenção de Originais | Infra / Produto | **90 dias pós-evento + 30 dias pós-última compra** como **parâmetro configurável padrão** (`platform_settings`) | **Aprovado** *(sujeito à revisão jurídica)* |
| **Q6** | Metadados EXIF/GPS nos Originais Vendidos | Segurança / Produto | Política configurável `original_metadata_policy` (`preserve_original` \| `strip_gps` \| `strip_all_exif`), padrão **`preserve_original`**; prévias/thumbs sempre 100% strip | **Aprovado** *(sujeito à revisão jurídica)* |
| **Q7** | Orçamento Jurídico e Contábil Pré-Go-Live | Jurídico / Fiscal | **Gate obrigatório pré-Produção/Beta pago** (custo zero durante dev local e piloto 0% sem retenção de receita) | **Gate Obrigatório** |
| **Q8** | Nicho Âncora Regional e Restrição a Menores | Estratégia / LGPD | **Esportes amadores adultos locais**; proibir galerias infantis/escolares abertas; declaração versionada configurável + modo privado c/ senha e `noindex` | **Aprovado** *(revisão jurídica pré-Go-Live)* |
| **Q9** | Política de Reembolso de Arquivos Digitais | Negócio / Jurídico | Política e textos de aceite como **configuração/versão flexível** (`platform_settings`), mantendo `AuditLogs` de download para lastro operacional | **Aprovado** *(revisão jurídica Art. 49 CDC)* |
| **Q10** | Regime de Abertura da Empresa (MEI vs ME) | Fiscal / Pagamentos | **Gate obrigatório pré-Produção/Beta pago** (validar CNAE/Fator R com contador antes de reter comissão própria) | **Gate Obrigatório** |

---

## Detalhamento das Decisões Pendentes

### Q1. Banco de Dados + Autenticação no MVP (Neon vs Supabase Pro)
- **Categoria:** Infraestrutura / Custo Fixo
- **Contexto:** A meta de orçamento inicial é manter o custo fixo de nuvem baixo (~R$ 150–200/mês). O Supabase Free pausa o banco após 7 dias de inatividade (inaceitável em produção), exigindo Supabase Pro ($25/mês). Já o Neon Launch (`sa-east-1`, São Paulo) cobra por uso com custo inicial estimado de $5–12/mês.
- **Opções:**
  1. **Neon Postgres Launch (`sa-east-1`, ~$5–12/mês) + Better Auth ($0):** mantém o custo fixo total (Neon + Fly.io `web`/`worker`) em ~$18–25/mês (~R$ 105–150/mês), com dados de auth 100% no seu PostgreSQL.
  2. **Supabase Pro (`sa-east-1`, $25/mês) + Supabase Auth:** menos código de autenticação para configurar e dashboard visual pronto, porém eleva o custo fixo inicial para ~$33–40/mês (~R$ 200–240/mês antes do storage R2).
- **Recomendação do CTO / Decisão Aprovada:** **Aprovado Neon Free (`sa-east-1`, R$ 0) sem Docker para desenvolvimento local → Neon Launch + Better Auth em Produção.** *(Docker Compose mantido apenas como alternativa opcional offline.)*
- **Impacto:** Custo fixo zero no desenvolvimento local; economia de ~$15–20/mês no lançamento frente ao Supabase Pro.
- **Status:** **Aprovado pelo Fundador (08/12/2026).**

---

### Q2. Estrutura Comercial de Comissão e Taxa de Gateway (Mercado Pago Split)
- **Categoria:** Negócio / Unit Economics
- **Contexto:** No Mercado Pago Split 1:1 (`marketplace_fee`), a taxa do gateway (Pix 0,99%; Cartão ~3,98%–4,98%) é descontada da parte do **vendedor** por padrão, enquanto a plataforma recebe o `marketplace_fee` cheio. Se prometermos "15% tudo incluso", o backend terá que descontar a taxa do MP dinamicamente do `marketplace_fee`.
- **Opções:**
  1. **10% de comissão da plataforma + taxa do gateway paga pelo fotógrafo:** transparente, simples no código (`marketplace_fee = 10%`), custo total ao fotógrafo de ~11% no Pix (muito competitivo).
  2. **15% "tudo incluso":** discurso comercial simples, mas exige lógica dinâmica de cálculo por meio de pagamento e aperta margem em vendas no cartão.
  3. **Repasse ao comprador (ex: 0% ou 5% do fotógrafo + 10% taxa de serviço no checkout):** forte apelo para atrair fotógrafos (modelo Banlek/Sympla), mas aumenta o preço final percebido pelo atleta.
- **Recomendação do CPO / Decisão Aprovada:** **Aprovada Opção 1 (`10% de comissão + taxa do gateway paga pelo fotógrafo`) como padrão pós-piloto, com suporte a `0% de comissão` para fotógrafos piloto nos primeiros 60 dias.** Adicionados os campos `fee_model` (`platform_plus_gateway` | `all_in` | `buyer_pays`) e `applied_commission_bps` em `orders` para conciliação exata.
- **Impacto:** Direto na margem líquida por pedido (~R$ 4,22–4,70/pedido em ticket de R$ 50) e na facilidade de adesão de fotógrafos.
- **Status:** **Aprovado pelo Fundador (08/12/2026)** — validar comportamento do `marketplace_fee` em Sandbox real do Mercado Pago antes de Produção.

---

### Q3. Meios de Pagamento no MVP v1: 100% Pix vs Pix + Cartão de Crédito
- **Categoria:** Produto / Risco Financeiro
- **Contexto:** Em compras de ticket baixo no Brasil (R$ 20–60), o Pix domina a conversão mobile, tem liquidação instantânea e taxa menor (referência de ~0,99% no MP, a confirmar). **Atenção:** o Pix **não** é livre de contestação ou devolução — está sujeito ao **MED (Mecanismo Especial de Devolução do Banco Central)**, bloqueio cautelar, devoluções e falhas operacionais (como aprovação tardia após expiração do QR Code do pedido). Já o Cartão de Crédito exige mais UI/tratamento de erros, tem taxa maior (~4–5%) e amplia exposição a chargeback após download.
- **Opções:**
  1. **Lançar MVP v1 100% Pix** e habilitar Cartão de Crédito na Fase 2 (após validar demanda nos primeiros 5–10 eventos).
  2. **Lançar MVP v1 já com Pix + Cartão à vista.**
- **Decisão Aprovada:** **Aprovado 100% Pix no MVP v1 (Cartão na Fase 2)**, modelando explicitamente tratamento de **MED, bloqueio cautelar, devolução e aprovação tardia pós-expiração do pedido** (`disputed_med`, `late_approved`) com revogação automática de `download_grants`.
- **Impacto:** Redução estimada de 1–2 semanas de desenvolvimento/testes no MVP e simplificação da conciliação, mantendo proteção técnica contra disputas MED.
- **Status:** **Aprovado pelo Fundador (08/12/2026).**

---

### Q4. Mercado Pago: Checkout Transparente (API) vs Checkout Pro (Redirect)
- **Categoria:** Produto / UX / Engenharia
- **Contexto:** Compradores acessam galerias pelo celular (WhatsApp/Instagram). Redirecionar para fora do site (Checkout Pro) gera queda de conversão e dificulta o retorno automático para a tela de download, mas exige menos código.
- **Opções:**
  1. **Checkout Transparente (API direta de Pix):** comprador preenche nome, e-mail e CPF em 1 passo, vê QR Code + botão "Copiar código Pix" na própria tela e recebe o download automaticamente via polling + webhook. *(Necessita validar em sandbox do MP se CPF é obrigatório para Pix Split).*
  2. **Checkout Pro (redirect hospedado pelo MP):** mais rápido se incluir Cartão no Dia 1, porém pior UX mobile e maior dependência de retorno de aba.
- **Decisão Aprovada:** **Aprovado Checkout Transparente Pix via API direta.**
- **Impacto:** Alta conversão mobile e fluxo de download imediato na mesma tela.
- **Status / Gate:** **Aprovado pelo Fundador (08/12/2026)** — validação obrigatória em **Sandbox real do Mercado Pago** na etapa de pagamentos antes de ir a Produção (confirmando exigência de CPF e regras reais do split).

---

### Q5. Política Oficial de Retenção de Originais no Storage (90 dias vs 180 dias)
- **Categoria:** Infraestrutura / Modelo de Negócio
- **Contexto:** Storage acumulado no Cloudflare R2 é o maior custo variável da operação (~50–64% da fatura em escala). Manter fotos indefinidamente sem receita recorrente destrói a margem de eventos antigos que não vendem mais.
- **Opções:**
  1. **90 dias ativos pós-evento** para originais não vendidos + extensão garantida de **30 dias após a última compra** para fotos vendidas. Retenção estendida (6–12 meses) oferecida no futuro Plano Pro.
  2. **180 dias (6 meses) grátis** para todos os eventos (dobra o custo acumulado de R2).
- **Decisão Aprovada:** **Aprovado manter 90 dias pós-evento + 30 dias pós-última compra apenas como parâmetro configurável padrão (`platform_settings`)**, não *hardcoded*, sujeito à validação jurídica pré-Produção.
- **Impacto:** Corta o custo de storage R2 pela metade e permite ajuste rápido caso a revisão jurídica ou o modelo comercial exija outro prazo.
- **Status:** **Aprovado pelo Fundador (08/12/2026)** — **Gate Jurídico pré-Produção**.

---

### Q6. Metadados EXIF/GPS nos Arquivos Originais Vendidos
- **Categoria:** Segurança / Privacidade (LGPD) / Produto
- **Contexto:** Já está definido na Baseline que as **prévias e thumbnails públicas** terão **100% de EXIF/GPS removidos** pelo Sharp (após extrair `captured_at` para o banco). A dúvida refere-se apenas ao **arquivo original** entregue ao comprador pagante.
- **Opções:**
  1. **`preserve_original` (padrão inicial):** entregar o arquivo original intacto exatamente como o fotógrafo subiu.
  2. **`strip_gps` ou `strip_all_exif`:** higienizar metadados na ingestão (gravando a versão limpa no bucket privado `originals-private`) para manter o download direto via Presigned GET sem proxy de aplicação.
- **Decisão Aprovada:** **Aprovada política configurável (`original_metadata_policy`: `preserve_original` | `strip_gps` | `strip_all_exif`) com padrão inicial `preserve_original`** (em `platform_settings`, com override opcional por evento). Caso mude no futuro para `strip_gps` ou `strip_all_exif`, a higienização ocorrerá na ingestão no bucket privado.
- **Impacto:** Flexibilidade total sem alterar fluxo de download direto via Presigned GET.
- **Status:** **Aprovado pelo Fundador (08/12/2026)** — sujeito à confirmação jurídica pré-Produção.

---

### Q7. Orçamento Jurídico e Contábil Obrigatório Pré-Go-Live
- **Categoria:** Jurídico / Fiscal (Crítico)
- **Contexto:** Operar marketplace com intermediação financeira e imagens de pessoas no Brasil exige enquadramento correto para evitar: (a) **bitributação** (pagar imposto sobre 100% do GMV em vez de apenas a comissão), (b) surpresa no **Anexo V do Simples Nacional (15,5%)** por falta de Fator R, e (c) passivos de **LGPD / Direito de Imagem / ECA**.
- **Opções:**
  1. **Contratar validação pontual antes de abrir para transações reais (Beta pago):** contador especializado em negócios digitais/marketplaces + advogado de Direito Digital/LGPD (para revisar Termos do Fotógrafo, Termos do Comprador, Política de Privacidade e Cláusula-modelo para Organizadores).
  2. **Ir para produção com termos genéricos de internet** *(NÃO recomendado — alto risco financeiro e jurídico).*
- **Decisão Aprovada:** **Aprovado como Gate obrigatório pré-Produção/Beta pago.** Durante o desenvolvimento local e eventual piloto com 0% de comissão (sem retenção de receita própria), manter custo fixo zero.
- **Impacto:** Protege o patrimônio pessoal do fundador e valida a viabilidade tributária antes de cobrar comissões reais.
- **Status:** **Gate Obrigatório pré-Produção/Beta pago.**

---

### Q8. Nicho Âncora Regional e Restrição Formal a Eventos Infantis/Escolares
- **Categoria:** Estratégia Comercial / LGPD
- **Contexto:** Fotografias de menores de idade exigem consentimento específico de ao menos um dos pais/responsáveis (LGPD Art. 14 + ECA), inviabilizando galerias públicas abertas no MVP.
- **Opções:**
  1. **Focar o lançamento em esportes amadores adultos locais** (beach tennis, futevôlei, crossfit, corridas de 200–800 atletas, MTB) e **proibir contratualmente eventos escolares/infantis abertos** no MVP (oferecendo galeria privada com senha + `noindex` apenas como válvula de escape controlada).
  2. **Permitir qualquer evento aberto desde o Dia 1** *(NÃO recomendado — risco jurídico desproporcional).*
- **Decisão Aprovada:** **Aprovado foco em esportes amadores adultos locais**, proibindo galerias infantis/escolares abertas no MVP, com trava técnica de declaração versionada configurável (`ConsentRecords` / `platform_settings`) e modo evento privado com senha (`is_private`) + `noindex, nofollow`.
- **Impacto:** Reduz risco jurídico crítico e melhora aderência do produto sem reconhecimento facial.
- **Status:** **Aprovado pelo Fundador (08/12/2026)** — textos legais sujeitos à revisão jurídica na Q7.

---

### Q9. Política de Reembolso para Arquivos Digitais (CDC vs Produto Digital)
- **Categoria:** Negócio / Jurídico
- **Contexto:** Uma vez que o comprador baixa a foto em alta resolução sem marca d'água, não é possível "devolver" o arquivo. É necessário definir uma política clara (validada juridicamente à luz do Art. 49 do CDC) e registrá-la no aceite do checkout.
- **Opções:**
  1. **Reembolso garantido em caso de falha técnica, arquivo corrompido ou cobrança duplicada**; após download bem-sucedido (registrado em `AuditLogs` com IP/timestamp), análise caso a caso com mediação do admin.
  2. **Reembolso irrestrito em 7 dias mesmo após download** (abre brecha para abuso/fraude em fotos digitais).
- **Decisão Aprovada:** **Tratar política de reembolso e textos de aceite como configuração/versão de documento flexível** (`platform_settings` + `ConsentRecords`, sem codificar regra jurídica definitiva no sistema), mantendo `AuditLogs` de download para lastro operacional até revisão formal pelo advogado frente ao Art. 49 do CDC antes do Go-Live.
- **Impacto:** Evita retrabalho de código quando o advogado ajustar a redação legal.
- **Status:** **Aprovado pelo Fundador (08/12/2026)** — **Gate Jurídico pré-Produção (Q7)**.

---

### Q10. Enquadramento Societário (MEI vs ME no Simples Nacional)
- **Categoria:** Fiscal / Operacional
- **Contexto:** Atividades de intermediação de negócios/marketplace (CNAEs típicos de intermediação ou portais/provedores de conteúdo) frequentemente **não são permitidas no MEI** e exigem abertura de **ME (Microempresa)** no Simples Nacional, além de conta PJ para o Mercado Pago Marketplace.
- **Opções:**
  1. **Validar com contador o CNAE exato** e abrir ME (Simples Nacional) antes de faturar comissionamento recorrente; durante o piloto concierge da Fase 0 (taxa 0% de comissão da plataforma, só validando fluxo), o fundador não retém comissão própria.
  2. **Tentar operar comissão de marketplace via CPF ou MEI irregular** *(NÃO recomendado — risco de desenquadramento retroativo e bloqueio de conta no gateway).*
- **Decisão Aprovada:** **Aprovado como Gate obrigatório pré-Produção/Beta pago** — validar CNAE exato com contador e abrir ME antes de reter comissão própria; manter custo zero de CNPJ durante desenvolvimento local e piloto 0% sem retenção de receita.
- **Impacto:** Evita gastar com CNPJ/contador antes de validar demanda, garantindo operação regular ao monetizar.
- **Status:** **Gate Obrigatório pré-Produção/Beta pago.**
