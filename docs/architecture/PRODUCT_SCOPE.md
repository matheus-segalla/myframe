# Escopo de Produto, Negócio e Viabilidade Financeira

> **Projeto:** Marketplace Regional Brasileiro de Fotografias de Eventos (marca própria, não white-label)  
> **Fase:** 1 — Pesquisa e Arquitetura (Baseline Unificada)  
> **Data de referência:** 08/12/2026  
> **Classificação de evidências:**  
> - `[FATO]` — Dado verificado em fontes públicas/documentação oficial (citadas com data).  
> - `[ESTIMATIVA]` — Projeção financeira, de volume ou técnica derivada de premissas explícitas.  
> - `[HIPÓTESE]` — Suposição de mercado/comportamento que exige validação real com fotógrafos e compradores na Fase 0/Beta.

---

## 1. Visão Geral e Proposta de Valor

### 1.1 O Problema
No Brasil, grandes marketplaces de fotografia de eventos (como Banlek, Fotto e Fotop) concentram sua operação e aquisição em grandes provas esportivas e eventos de alto volume, apoiados fortemente em reconhecimento facial. No mercado regional (cidades médias e eventos amadores locais de 100 a 800 participantes), persistem lacunas claras:
1. **Fotógrafos independentes locais** sofrem com gargalos de upload pós-evento, compressão de margem (comissão + gateway + mensalidade), baixa visibilidade em grandes vitrines nacionais e processos manuais inviáveis (Google Drive + WhatsApp + conferência manual de Pix).
2. **Organizadores de eventos regionais** (torneios de beach tennis, futevôlei, crossfit, corridas locais, MTB) precisam entregar uma boa experiência de fotos pós-evento para engajar atletas nas redes sociais, mas raramente possuem estrutura própria de venda/distribuição.
3. **Participantes/compradores** querem encontrar e baixar suas fotos pelo celular em poucos minutos após o evento, pagando via Pix sem cadastros burocráticos.

### 1.2 Proposta de Valor (Marca Própria Regional)
Construir um **marketplace regional de marca própria** que conecta fotógrafos independentes, organizadores locais e participantes com foco em:
- **Publicação rápida pós-evento:** upload direto do navegador com retomada, deduplicação e geração automática de prévias com marca d'água.
- **Descoberta viável sem biometria no MVP:** organização obrigatória por **subálbuns** (quadra, categoria, largada, bateria) + **filtro por faixa de horário (`captured_at` extraído do EXIF)** em galeria mobile-first ultrarrápida.
- **Compra sem atrito:** *Guest Checkout* (sem criar conta/senha) focado em **Pix instantâneo** com liberação automática e download imediato em alta resolução.
- **Relacionamento local:** parceria direta com organizadores e fotógrafos da região (divulgação oficial no WhatsApp/Instagram do evento) + atendimento humano rápido em dias de pico (fins de semana).

> **Tese crítica de posicionamento `[HIPÓTESE]`:** Sem reconhecimento facial no MVP (decisão deliberada por custo e risco LGPD Art. 11), competir frontalmente com Banlek/Fotto em maratonas de 5.000+ atletas resultaria em UX inferior. A vantagem competitiva inicial é **distribuição local (exclusividade/parceria com organizadores)** e **execução impecável em eventos de pequeno e médio porte**.

---

## 2. Benchmarking de Mercado no Brasil

### 2.1 Comparativo dos Principais Players `[FATO — consulta em 08/12/2026]`

| Plataforma | Modelo de Negócio | Comissão / Mensalidade | Preço Médio Foto Digital | Diferenciais Principais | Fontes (dez/2026) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Banlek** | Marketplace + Assinatura opcional | **Até 10%** (grátis) ou **9%** (plano pago ~R$ 97/mês). Permite repassar taxa ao comprador ("taxa 0%" p/ fotógrafo). Saque via Pix em até 24h. | R$ 20,00 – R$ 30,00 | IA de reconhecimento facial, app uploader, forte presença em esportes/shows. | `banlek.com`, `braziljournal.com`, `businessmoment.com.br` |
| **Fotto** | Marketplace ("Pague se vender") | **10% fixo tudo incluso** (gateway + plataforma + IA facial/numérica + storage ilimitado). **R$ 0/mês**. Fotógrafo fica com 90%. | R$ 15,00 – R$ 40,00 (mercado) | Simplicidade comercial (zero custo fixo, zero taxa extra de saque). | `fotto.com.br`, `alboompro.com` |
| **Fotop** | Marketplace + Parcerias de grandes eventos | **~8% – 10%** padrão + taxas de pagamento (varia em grandes provas com contratos de organização). **R$ 0/mês**. | Avulsa: R$ 15 – R$ 35; Pacotes atleta: R$ 35 – R$ 90 | Liderança histórica em grandes corridas de rua e maratonas; OCR + facial. | `fotop.com`, `memorizeclipe.com` |
| **Alboom Proof** | SaaS de galerias próprias | **0% comissão** (apenas taxas de pagamento Alboom Pay). Planos por storage a partir de **~R$ 39/mês (5 GB)** até 20–70 GB+. | Definido pelo estúdio | Foco em estúdios/ensaios com clientes já captados; integração Lightroom. | `alboompro.com` |

### 2.2 Dores Reais Mapeadas `[FATO / síntese de mercado e comunidades]`
- **Fotógrafos:**
  1. **Velocidade de upload pós-evento:** no esporte, o *timing* define o faturamento — quem sobe as fotos primeiro (ainda no domingo) vende muito mais. Uploads lentos ou que travam com 2.000 arquivos são a reclamação #1.
  2. **Compressão de margem:** soma de comissão + taxas de cartão + mensalidades reduz o lucro líquido.
  3. **Concorrência desleal em eventos abertos:** múltiplos fotógrafos disputando o mesmo público sem coordenação com o organizador.
  4. **Suporte lento em picos de fim de semana:** instabilidades no domingo à noite sem atendimento rápido custam vendas irrecuperáveis.
- **Compradores:**
  1. **Dificuldade de encontrar as próprias fotos:** galerias desorganizadas com milhares de arquivos fazem o usuário desistir no celular.
  2. **Preço percebido como alto em fotos avulsas:** ausência de pacotes/combos (ponto relevante para a Fase 2).
  3. **Fricção no checkout/download:** obrigar cadastro com senha no 4G ou falhas ao baixar a foto paga após o Pix gera abandono e pedidos de estorno.

---

## 3. Escopo Rigoroso do MVP (Corte de Gorduras)

Para proteger o tempo e o orçamento de um fundador solo aprendendo desenvolvimento e IA, o escopo foi classificado com disciplina absoluta, alinhado à **Baseline Arquitetural Unificada** (**15 tabelas** no MVP incluindo `platform_settings`, 6 entidades adiadas, `1 Order = 1 Photographer`, **100% Pix no MVP v1**, sem biometria).

> **Separação de ambientes (custo):** Desenvolvimento **Local (Neon Free `sa-east-1` + Modo Console + R2 Free na Etapa 1.2 + Gateway Mock)** tem custo **R$ 0/mês**; **Staging** usa free tiers controlados; custos reais aplicam-se apenas em **Produção** após gates jurídico, contábil e sandbox do Mercado Pago.

### 3.1 Matriz de Funcionalidades

| Perfil | (A) Essencial no MVP (v1) | (B) Fase 2 (Pós-Validação) | (C) Descartar / Adiar Indefinidamente |
| :--- | :--- | :--- | :--- |
| **Fotógrafo** | • Cadastro/login simples (Email + Senha + Reset via Better Auth)<br>• **1 conta = 1 fotógrafo** (`PhotographerProfile`, sem estúdios/times)<br>• Conexão OAuth com Mercado Pago (Split 1:1)<br>• Criar evento (título, data, cidade, preço único por foto, flag de evento privado c/ senha, checkbox LGPD/menores)<br>• Criar **subálbuns** (ex: "Quadra 1", "Largada", "10h–11h")<br>• Upload em massa direto do navegador com retomada, deduplicação e barra de progresso do lote<br>• Marca d'água automática server-side em todas as prévias e thumbs<br>• Extrato simples de vendas (pedidos pagos + valor líquido) | • Pacotes/desconto progressivo ("leve 3+, pague menos") via `pricing_rules_json`<br>• Cupons de desconto<br>• Opção de repassar taxa de serviço ao comprador<br>• Múltiplos membros/estúdios (`Organizations` / `OrganizationMembers`)<br>• Busca por número de peito (OCR não-biométrico)<br>• Estatísticas de funil (visitas → carrinho → conversão)<br>• Retenção estendida de galerias (Plano Pro) | • Reconhecimento facial / biometria (risco LGPD Art. 11 + custo alto)<br>• Venda de produtos físicos/impressos (logística inviável solo)<br>• Plugin Adobe Lightroom<br>• White-label / domínio customizado por fotógrafo<br>• App mobile nativo para fotógrafo<br>• Chat interno com compradores |
| **Comprador** | • Navegação **mobile-first** por Evento → Subálbum → Filtro por faixa de horário (EXIF `captured_at`)<br>• Grade virtualizada rápida + lightbox com prévia protegida<br>• Carrinho no navegador (`localStorage`, sem tabela no banco)<br>• **Guest Checkout** (sem criar conta/senha — nome, e-mail, CPF)<br>• Pagamento via **Pix** (destaque principal; Cartão opcional conforme decisão do fundador em `OPEN_QUESTIONS.md`)<br>• Liberação imediata na mesma tela (webhook + fallback de polling ativo) + **link mágico por e-mail** (Resend)<br>• Download individual em alta resolução via Presigned URL (5–10 min, validade 30 dias, limite 5–10 downloads, **sem `.zip` server-side**)<br>• Rota *"Reenviar link dos meus pedidos"*<br>• Botão **"Solicitar remoção de foto"** (LGPD) sem exigir login | • Conta de comprador com histórico de compras<br>• Favoritos / compartilhar seleção no WhatsApp<br>• Compra de combos/pacotes<br>• Busca por número de peito (OCR)<br>• Carrinho multi-fotógrafo (quando migrar para Split 1:N) | • Feed social, curtidas e comentários<br>• Login social complexo no MVP<br>• Parcelamento longo com juros subsidiados<br>• App mobile nativo |
| **Admin / Plataforma** | • Aprovação manual de novos fotógrafos (qualidade + antifraude no Dia 1)<br>• Lista de eventos (publicar/ocultar) e pedidos/reembolsos<br>• **Takedown imediato** de foto/evento (remove do DB + dispara **Cloudflare Cache Purge API** + registra em `AuditLogs`)<br>• Visualização de `RemovalRequests` (prioridade para menores) | • Relatórios financeiros/fiscais automatizados<br>• Gestão de comissões customizadas por evento/organizador<br>• Onboarding/KYC totalmente automatizado de novos gateways | • Moderação automática por IA<br>• Sistema complexo de tickets/SLA<br>• CRM/BI avançado integrado<br>• RBAC granular multi-nível |

### 3.2 Cortes Estruturais Confirmados na Modelagem
- **Cortadas no MVP (6 entidades):** `Organizations`, `OrganizationMembers`, `PriceLists`, `Products`, `Carts` (fica no `localStorage`) e `Refunds` (controlado em campos de `Payments`/`Orders`).
- **Mantidas no MVP por compliance/segurança/configuração (incluídas nas 15 tabelas):** `WebhookEvents`, `DownloadGrants`, `RemovalRequests`, `ConsentRecords` (minimalista append-only), `AuditLogs` (minimalista append-only) e `PlatformSettings` (parâmetros configuráveis de retenção, downloads, metadados e termos).
- **Regra de domínio do MVP:** `1 Order = 1 Photographer` (alinhada ao Split 1:1 do Mercado Pago, evitando bitributação e simplificando o checkout).

---

## 4. Modelo Financeiro, Unit Economics Corrigidos e Break-Even

### 4.1 Referências de Taxas de Pagamento no Brasil `[FATO — dez/2026]`
Fontes: `mercadopago.com.br`, `asaas.com`, `compararsoftware.com.br`, `abacatepay.com`.
- **Mercado Pago (Marketplace / Split 1:1 — Recomendado no MVP):**
  - **Pix:** **0,99%** (R$ 0 de tarifa fixa).
  - **Cartão de Crédito à vista:** **~3,98%** (recebimento em 30 dias) a **4,98%** (recebimento na hora).
- **Pagar.me (Alternativa Fase 2 — Split 1:N):** Pix ~0,99%, Cartão à vista ~4,19%.
- **Asaas (Descartado para foto avulsa no MVP):** Pix com tarifa **fixa ~R$ 2,15** (promocional ~R$ 1,08); Cartão R$ 0,49 + 2,99%. *Motivo do descarte:* em um pedido de 1 foto (R$ 20–25), R$ 2,15 fixo consome **8,6% a 10,7%** do valor bruto.

### 4.2 Modelo Comercial Aprovado e Alerta sobre o Split do Mercado Pago
1. **Decisão Aprovada (`fee_model = platform_plus_gateway`):** **10% de comissão da plataforma (`applied_commission_bps = 1000`) + taxa do gateway paga diretamente pelo fotógrafo no split**, com **0% de comissão (`0`) para fotógrafos piloto nos primeiros 60 dias**.
2. **Meio de pagamento no MVP v1:** **100% Pix** (Cartão de Crédito na Fase 2). **Atenção:** Pix está sujeito ao **MED (Mecanismo Especial de Devolução do BC)** e falhas operacionais — o sistema modela `disputed_med`, `late_approved` e revogação de `download_grants`.
3. **Ordem de dedução no Mercado Pago `[FATO — validar em Sandbox]`:** no Split 1:1 (`marketplace_fee`), a taxa do gateway (referência 0,99% Pix) é descontada da parcela do vendedor, enquanto a plataforma recebe o `marketplace_fee` cheio (R$ 5,00 em pedido de R$ 50,00). O campo `orders.fee_model` permite evoluir futuramente para `all_in` ou `buyer_pays` sem reescrita.

### 4.3 Unit Economics Corrigidos por Pedido (Modelo Aprovado 10% + Gateway) `[ESTIMATIVA]`
Premissas: Ticket médio **R$ 50,00** (2,5 fotos × R$ 20,00), **100% Pix no MVP v1**, comissão da plataforma **10% = R$ 5,00 brutos/pedido** (taxa Pix de 0,99% descontada do fotógrafo no split). Comparação sob dois regimes do Simples Nacional (alerta crítico do **Fator R**: intermediação cai no **Anexo V — ~15,5%** se não atingir folha/pró-labore ≥ 28% para migrar ao **Anexo III — ~6%**).

| Componente (Pedido de R$ 50,00 via Pix) | Anexo III (6%) *(c/ Fator R)* | Anexo V (15,5%) *(sem Fator R)* |
| :--- | :---: | :---: |
| **Receita Bruta Plataforma (10% GMV)** | **R$ 5,00** | **R$ 5,00** |
| (-) Taxa Gateway Pix (0,99% paga pelo fotógrafo) | R$ 0,00 | R$ 0,00 |
| (-) Imposto Simples (sobre a comissão de R$ 5,00)* | -R$ 0,30 | -R$ 0,78 |
| **Margem de Contribuição (antes de infra)** | **R$ 4,70 (9,4%)** | **R$ 4,22 (8,4%)** |

*\*Nota fiscal `[HIPÓTESE/JURÍDICO]`: assume emissão de NFS-e exclusivamente sobre a comissão (R$ 5,00), viabilizada pelo Split automático e `photographer_profiles.document_encrypted`. Requer validação formal com contador antes do Go-Live.*

### 4.4 Custo Real de Infraestrutura Rateado e Break-Even Operacional `[ESTIMATIVA]`
Alinhado a `INFRASTRUCTURE_COSTS.md` (câmbio de referência R$ 5,80/USD + ~5% IOF/spread = **R$ 6,09/USD**):
- **Desenvolvimento Local:** **R$ 0,00/mês** (Neon Free `sa-east-1` + Modo Console + R2 Free na Etapa 1.2 + Gateway Mock).
- **Infraestrutura Cloud em Produção (5 fotógrafos, Neon Launch + Fly.io `gru` `web`/`worker` contínuo mínimo + R2 90d):** **~US$ 31,35–34,35/mês (~R$ 191–209/mês já com IOF/spread)**.
- **Custos Não-Cloud (obrigatórios para operação formal em Produção):**
  - Contabilidade + CNPJ: **~R$ 200 – R$ 400/mês** `[ESTIMATIVA]`.
  - Domínio `.com.br`: ~R$ 40/ano; Resend: R$ 0 até 3.000 e-mails/mês `[FATO]`.
  - Revisão jurídica inicial (Termos, LGPD, cláusula organizadores): custo único pré-Go-Live `[ESTIMATIVA: R$ 1.500 – R$ 4.000]`.

**Tabela de Break-Even em Produção (Ticket médio R$ 50,00 | 100% Pix | Margem R$ 4,22/pedido no cenário conservador Anexo V):**

| Nível de Cobertura | Custo Mensal Estimado | Pedidos / Mês | GMV Mensal Necessário |
| :--- | :---: | :---: | :---: |
| **1. Break-Even Cloud (paga servidores/R2)** | ~R$ 191 – R$ 209 | **46 – 50 pedidos** | **R$ 2.300 – R$ 2.500** |
| **2. Break-Even Operacional (Cloud + Contabilidade R$ 300)** | ~R$ 491 – R$ 509 | **117 – 121 pedidos** | **R$ 5.850 – R$ 6.050** |

> **Política para o Beta Fechado (primeiros 60 dias):** taxa promocional de **0% de comissão da plataforma** (cobrando apenas a taxa do gateway Mercado Pago) para os primeiros 5–10 fotógrafos em troca de comprometimento real em 1–2 eventos e feedback semanal (sem retenção de receita própria durante a validação inicial).

### 4.5 Evolução de Monetização e Política de Retenção (Fase 2/3) `[HIPÓTESE]`
- **Política Configurável de Retenção no MVP (`platform_settings`):** **`90 dias ativos`** (`retention_days_default`) a partir da data do evento para originais e prévias de fotos não vendidas, e maior entre 90 dias do evento ou **`30 dias após a última compra`** (`sold_retention_grace_days`) para fotos vendidas *(parâmetro técnico flexível sujeito à revisão jurídica pré-Produção)*.
- **Planos Futuros (Fase 2/3):**
  - **Plano Gratuito (Freemium):** R$ 0/mês + comissão padrão (10% + gateway ou 15% all-in) + retenção de 90 dias. Motor de aquisição sem barreira.
  - **Plano Pro (~R$ 79–99/mês):** reduz comissão para ~8–9%, libera retenção estendida (6–12 meses), cupons/pacotes avançados e destaque na vitrine regional. Financeiramente atrativo para fotógrafos faturando > R$ 1.500–2.000/mês.
  - *Evitar modelo puro de venda de storage (estilo Alboom)* como core para não competir como commodity contra Google Drive/Alboom.

---

## 5. Estratégia de Lançamento Regional e Riscos Comerciais

### 5.1 Nicho Inicial Recomendado `[HIPÓTESE]`
- **APOSTA PRINCIPAL (Nicho Âncora):** **Esportes amadores adultos locais de pequeno e médio porte** — torneios de beach tennis, futevôlei, campeonatos amadores de futebol/vôlei, crossfit local, ciclismo/MTB regional e corridas de rua de 200–800 atletas.
  - *Por quê?* (1) Recorrência semanal (todo fim de semana há eventos); (2) Forte apelo de ego/Instagram (alta disposição a pagar R$ 20–30 por boas fotos de ação); (3) Segmentação natural por quadra/categoria/horário (viabiliza busca rápida **sem reconhecimento facial**); (4) Baixo risco jurídico (foco em categorias adultas, evitando menores de idade no MVP).
- **EVITAR NO DIA 1:**
  - *Eventos escolares/infantis abertos:* risco jurídico crítico (LGPD Art. 14 + ECA).
  - *Casamentos e formaturas:* modelo de contrato fechado com o fotógrafo (baixa demanda por venda avulsa em marketplace).
  - *Grandes maratonas (3.000+ atletas):* exigem reconhecimento facial/OCR e já possuem contratos de exclusividade com Fotop/Banlek.

### 5.2 Quebrando o Problema do "Ovo e da Galinha"
**Regra de ouro:** **ZERO mídia paga** (Meta/Google Ads) para atrair compradores no início.
- **A oferta traz a demanda:** o fundador fecha parceria com o fotógrafo oficial ou organizador do torneio local → o organizador/fotógrafo dispara o link da galeria (com preview rico Open Graph) no **grupo oficial de WhatsApp dos participantes** e nos **Stories do Instagram do evento** em até 12–24h pós-evento.
- 100% do tráfego inicial é orgânico, hiperqualificado e com custo de aquisição (CAC) próximo de zero.

### 5.3 Mitigação de Desintermediação (Vender por Fora no WhatsApp)
Em eventos com 150+ participantes, enviar prévias, conferir comprovantes de Pix e entregar arquivos originais manualmente pelo WhatsApp é operacionalmente insustentável. A retenção do fotógrafo na plataforma depende de três pilares:
1. **Proteção real:** marca d'água diagonal em *tiling* queimada server-side em todas as prévias e thumbnails (inviabiliza print/uso em perfil sem compra).
2. **Conveniência 24/7:** venda e entrega automáticas via Pix enquanto o fotógrafo descansa ou edita o próximo evento.
3. **Comissão justa:** manter a mordida total competitiva (10% + gateway ou 15% all-in); comissões abusivas (25–30%) incentivam fuga imediata.

---

## 6. Métricas de Validação (30–60–90 Dias) `[HIPÓTESE]`

- **North Star Metric:** **Pedidos pagos e baixados com sucesso por semana** (acompanhado pelo **GMV semanal**). Cadastros de fotógrafos sem eventos publicados são métrica de vaidade.

| Janela | Marco Principal | Metas Objetivas de Validação |
| :--- | :--- | :--- |
| **Dias 1–30** | Validação Fase 0 + Piloto Concierge | • 5–10 entrevistas qualitativas com fotógrafos locais + 3 organizadores<br>• Validação do nicho âncora e modelo de taxas<br>• 1–2 eventos piloto acompanhados de perto |
| **Dias 31–60** | Beta Regional Fechado (MVP v1) | • 5 fotógrafos ativos publicando eventos reais<br>• 5–8 eventos realizados na plataforma<br>• **≥ 100 pedidos pagos**<br>• Taxa de conversão > 5% dos visitantes únicos da galeria<br>• **Sinal real de PMF:** ≥ 3 fotógrafos publicando um **2º evento organicamente** sem incentivo manual |
| **Dias 61–90** | Consolidação Regional | • **R$ 10.000 – R$ 15.000** de GMV acumulado<br>• Ticket médio **≥ R$ 40,00**<br>• Custo cloud dentro do orçamento (~R$ 150–220/mês)<br>• Zero incidentes graves de download, pagamento ou LGPD |

---

## 7. Roteiro de Entrevistas da Fase 0 (Antes de Codar Pesado)

Aplicar presencialmente ou por vídeo/WhatsApp com **5 a 10 fotógrafos locais** (foco em fatos passados, estilo *The Mom Test* — nunca perguntar *"você usaria meu app?"*):

1. **Contexto real:** *"Me conta como foi o último evento em que você vendeu fotos avulsas: quantas fotos subiu, quanto tempo demorou para publicar e quantas vendeu?"*
2. **Ferramenta atual e dor #1:** *"Qual ferramenta você usou (Banlek, Fotto, Drive + WhatsApp)? Qual parte desse processo mais te deu raiva ou trabalho?"*
3. **Descoberta sem IA:** *"Como os participantes encontraram as fotos deles? Você sentiu que muita gente desistiu porque não se achou?"*
4. **Financeiro:** *"Quanto você pagou de taxa/comissão nessa última venda e em quantos dias o dinheiro caiu na sua conta?"*
5. **Distribuição:** *"Como você divulgou o link das fotos para quem estava no evento? O organizador ajudou a divulgar no grupo de WhatsApp?"*
6. **Teste de compromisso (validação real):** *"No seu próximo torneio este mês, se eu te ajudar a subir as fotos organizadas por categoria/horário com venda e entrega automática via Pix cobrando só a taxa do gateway (0% de comissão da plataforma), você topa rodar comigo como piloto?"*

> **Critério de avanço da Fase 0:** só iniciar codificação pesada se pelo menos **3 fotógrafos aceitarem o piloto** em eventos reais nas próximas semanas e confirmarem que a dor de publicação/venda existe no nicho escolhido.
