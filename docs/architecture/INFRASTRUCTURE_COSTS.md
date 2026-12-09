# Estimativa de Custos de Infraestrutura e Operação

> **Projeto:** Marketplace Regional de Fotografia de Eventos (Brasil)  
> **Responsável:** Agente 2 — Infraestrutura, Armazenamento e Upload  
> **Data de consulta das tabelas oficiais:** **08/12/2026**  
> **Alinhamento:** Baseline Arquitetural Unificada (Fase 1) — valores revisados após auditoria da **Regra Zero** (separação de ambientes Local/Staging/Produção, remoção de `scale-to-zero` não comprovado do worker e sincronização com modelo aprovado `10% + taxa do gateway` em ticket médio de **R$ 50,00**).
>
> **Classificação de evidências:**
> - **[FATO]** — Preço, cota gratuita ou taxa verificada em página oficial em **08/12/2026** *(pendente de reconfirmação antes da contratação em Produção)*.
> - **[ESTIMATIVA]** — Consumo calculado de storage, operações, CPU e conversão cambial.
> - **[HIPÓTESE]** — Premissa de volume de negócio (eventos/mês, fotos/evento, visitantes, conversão, ticket médio).

---

## 0. Separação Rigorosa de Custos por Ambiente

| Ambiente | Infraestrutura | Objetivo | Custo Mensal Estimado |
|---|---|---|---|
| **1. Desenvolvimento Local** | Neon Free (`sa-east-1`) + Modo Console (e-mail) + R2 Free (10 GB na Etapa 1.2) + Gateway Mock | Desenvolvimento e testes da Etapa 1 (sem Docker) | **R$ 0,00 / mês** |
| **2. Staging Controlado** | Neon Free (`sa-east-1`) + Cloudflare R2 Free (10 GB) + Resend Free (3k/mês) + Mercado Pago Sandbox + deploy sob demanda | Homologação pré-lançamento e testes reais de upload/Pix | **US$ 0 – 5 / mês** |
| **3. Produção Real** | Neon Launch + Fly.io `gru` (`web` + `worker`) + R2 Pago + Resend + Mercado Pago Produção | Operação comercial *(ativada só após gates jurídico, contábil e sandbox)* | **Simulado nas Seções 2–7 abaixo** |

---

## 1. Premissas Explícitas da Simulação (Produção)

Todas as projeções abaixo partem de premissas transparentes e auditáveis para um marketplace regional brasileiro (ex: corridas de rua, ciclismo, surf, eventos esportivos amadores):

| Parâmetro | Valor Adotado | Tipo | Racional |
|---|---:|---|---|
| Eventos por mês por fotógrafo | **4 eventos/mês** | `[HIPÓTESE]` | Média de 1 evento por fim de semana |
| Fotos novas por evento | **1.500 fotos/evento** | `[HIPÓTESE]` | Eventos regionais variam de 500 a 5.000 fotos |
| Fotos novas por mês por fotógrafo | **6.000 fotos/mês** | `[HIPÓTESE]` | `4 × 1.500` |
| Tamanho médio do Original (JPEG 20–24 MP) | **6,00 MB** | `[ESTIMATIVA]` | JPEGs de entrega variam entre 4 e 8 MB |
| Derivados WebP (Thumb 400px + Preview 1200px) | **225 KB** (`45 KB + 180 KB`) | `[ESTIMATIVA]` | WebP q75/q80 com marca d'água queimada (~3,75% do original) |
| Storage total por foto | **6,225 MB** | `[ESTIMATIVA]` | `6,00 MB + 0,225 MB` (~37,35 GB novos/mês por fotógrafo) |
| **Política de Retenção Base (MVP)** | **90 dias (3 meses)** | `[HIPÓTESE]` | Originais não vendidos expurgados após 90d (+30d pós-compra p/ vendidas). *Sensibilidade para 180d na Seção 5.* |
| Visitantes únicos por evento | **300 visitantes/evento** | `[HIPÓTESE]` | Cada visitante carrega ~150 thumbs + 15 prévias ampliadas (`9,45 MB` → **2,84 GB/evento**) |
| Conversão e Downloads pagos | **4% das fotos** (`60 fotos/evento`) | `[HIPÓTESE]` | `60 fotos × 1,5 downloads × 6 MB` = **0,54 GB/evento** |
| **Egress total por evento** | **3,38 GB/evento** | `[ESTIMATIVA]` | `2,84 GB` navegação + `0,54 GB` downloads (`13,52 GB/mês` por fotógrafo) |
| Operações R2 Class A (Single-PUT ≤ 15 MB) | **3 ops/foto nova** | `[ESTIMATIVA]` | `1 PUT original + 1 PUT thumb + 1 PUT preview` |
| Operações R2 Class B (com 70% cache hit CDN) | **16.440 ops/evento** | `[ESTIMATIVA]` | `30% × 49.500 views` (`14.850`) + `1.500` leituras worker + `90` downloads |
| Câmbio de referência (USD → BRL) | **R$ 5,80** (efetivo **R$ 6,09** c/ ~5% IOF+spread) | `[ESTIMATIVA]` | Cartão corporativo/remessa internacional sobre serviços em USD |

---

## 2. Volumes Mensais Projetados (Regime Estacionário — Retenção 90 Dias)

| Métrica | **5 Fotógrafos** *(Pequena / MVP)* | **20 Fotógrafos** *(Intermediária)* | **50 Fotógrafos** *(Crescimento)* | **100 Fotógrafos** *(Escala Regional)* |
|---|---:|---:|---:|---:|
| Eventos / mês | 20 | 80 | 200 | 400 |
| Fotos novas / mês | 30.000 | 120.000 | 300.000 | 600.000 |
| Storage novo / mês | 186,8 GB | 747,0 GB | 1,87 TB | 3,74 TB |
| **Storage acumulado (90 dias)** | **560,3 GB** *(540 orig + 20,3 prev)* | **2,24 TB** *(2.160 orig + 81 prev)* | **5,60 TB** *(5.400 orig + 202,5 prev)* | **11,21 TB** *(10.800 orig + 405 prev)* |
| **Egress mensal total** (`eventos × 3,38 GB`) | **67,6 GB** | **270,4 GB** | **676,0 GB** | **1,35 TB** |
| R2 Class A ops / mês (`fotos × 3`) | 90.000 *(Free)* | 360.000 *(Free)* | 900.000 *(Free)* | 1.800.000 *(0,8M pagas)* |
| R2 Class B ops / mês (c/ 70% CDN hit) | 328.800 *(Free)* | 1,32M *(Free)* | 3,29M *(Free)* | 6,58M *(Free)* |
| CPU Sharp estimada / mês (`0,25s/foto`) | ~2,1 h | ~8,3 h | ~20,8 h | ~41,7 h |

---

## 3. Simulação de Custos — Stack Recomendada (USD e BRL / Mês)

**Stack Base (Alinhada com Baseline Unificada):**
- **App (`web` Next.js 16 standalone) + `worker` (Sharp):** Fly.io `gru` (São Paulo); em 50–100 fotógrafos, workers de imagem migram para Hetzner VPS (reduz custo de CPU mantendo `web` em `gru`).
- **Banco de Dados + Auth:** Neon Postgres Launch (`sa-east-1` São Paulo) + Better Auth (`$0`).
- **Storage + CDN:** Cloudflare R2 (2 buckets) + Cloudflare CDN (`$0` egress).
- **Fila:** `pg-boss` no PostgreSQL (5–20 fotógrafos, `$0`); Upstash Redis Fixo + BullMQ (50–100 fotógrafos, `$10/mês`).
- **E-mail Transacional:** Resend (Free 3k/mês → Pro `$20/mês` em 50–100 fotógrafos).

| Tipo | Componente de Infraestrutura | **5 Fotógrafos** *(Pequena)* | **20 Fotógrafos** *(Intermediária)* | **50 Fotógrafos** *(Crescimento)* | **100 Fotógrafos** *(Escala)* |
|---|---|---:|---:|---:|---:|
| **FIXO** | Fly.io `gru` — `web` (Next.js standalone) | $8,50 | $18,00 | $36,00 *(2× HA)* | $65,00 *(2× 4GB HA)* |
| **FIXO** | Banco PostgreSQL — Neon (`sa-east-1`) | $8,00 | $23,00 | $45,00 | $75,00 |
| **FIXO** | Fila / Redis (`pg-boss` → Upstash Fixo) | $0,00 | $0,00 | $10,00 | $10,00 |
| **FIXO** | E-mail Transacional (Resend) | $0,00 *(Free 3k)* | $0,00 *(Free 3k)* | $20,00 *(Pro 50k)* | $20,00 *(Pro 50k)* |
| **FIXO** | Domínio `.com.br` (rateio mensal R$ 40/ano) | $0,60 | $0,60 | $0,60 | $0,60 |
| **SUBTOTAL FIXO CLOUD** | | **$17,10** | **$41,60** | **$111,60** | **$170,60** |
| **VARIÁVEL** | Storage Cloudflare R2 (90d, `$0,015/GB`, 10 GB free)* | $8,25 | $33,47 | $83,89 | $167,93 |
| **VARIÁVEL** | Requisições R2 (Class A + Class B c/ CDN) | $0,00 | $0,00 | $0,00 | $3,60 |
| **VARIÁVEL** | Tráfego / Egress (Cloudflare R2 + CDN) | **$0,00** | **$0,00** | **$0,00** | **$0,00** |
| **VARIÁVEL** | Processamento Workers Sharp (Fly `gru` contínuo mínimo → scale/Hetzner) | $6,00 – $9,00* | $12,00 | $22,00 | $45,00 |
| **SUBTOTAL VARIÁVEL CLOUD** | | **$14,25 – $17,25** | **$45,47** | **$105,89** | **$216,53** |
| **TOTAL CLOUD (USD / mês)** | *Sem IA futura* | **$31,35 – $34,35** | **$87,07** | **$217,49** | **$387,13** |
| **TOTAL CLOUD (BRL / mês)** | *Câmbio efetivo R$ 6,09 (R$ 5,80 + ~5% IOF/spread)* | **R$ 190,92 – R$ 209,19** | **R$ 530,26** | **R$ 1.324,51** | **R$ 2.357,62** |
| *Fixo Cloud em BRL* | *Meta do produto: < R$ 150/mês no MVP (c/ dev local a R$ 0)* | **R$ 104,14** *(OK)* | R$ 253,34 | R$ 679,64 | R$ 1.038,95 |
| *Custo Cloud por fotógrafo ativo* | *USD / fotógrafo / mês* | *$6,27 – $6,87* | *$4,35* | *$4,35* | *$3,87* |

*\*Nota técnica sobre o Worker (Regra Zero #9):* Como o consumidor `pg-boss` faz *polling* no PostgreSQL sem expor HTTP, o `auto-start` por HTTP do Fly.io não acorda o worker de `0` máquinas sem acionamento remoto dedicado. Até que uma prova técnica de hibernação seja validada em Staging, o cenário de Produção inicial considera o worker em execução contínua mínima (~US$ 6–9/mês em `gru`), elevando o total inicial de US$ 28,85 para **US$ 31,35–34,35/mês**.
*\*\*Nota [FATO]: A Cloudflare anunciou reajuste do R2 Standard de `$0,015` para `$0,0185/GB-mês` a partir de 2027 (+23,3% na linha de storage). No cenário de 100 fotógrafos (90d), o storage R2 passará de `$167,93` para `~$207,11/mês`.*

---

## 4. Comparativo de Alternativas de Infraestrutura

### 4.1 Camada de Mídia: Cloudflare R2 vs AWS S3 (`sa-east-1`) + CloudFront (Retenção 90d)

| Cenário | Cloudflare R2 + CDN *(Storage + Ops + Egress)* | AWS S3 `sa-east-1` + CloudFront *(Storage + Ops + Egress)* | Economia com R2 |
|---|---:|---:|---:|
| **5 Fotógrafos** (560 GB / 67,6 GB egress) | **$8,25/mês** | ~$23,40/mês | **-65%** |
| **20 Fotógrafos** (2,24 TB / 270,4 GB egress) | **$33,47/mês** | ~$93,60/mês | **-64%** |
| **50 Fotógrafos** (5,60 TB / 676 GB egress) | **$83,89/mês** | ~$233,90/mês | **-64%** |
| **100 Fotógrafos** (11,21 TB / 1,35 TB egress) | **$171,53/mês** | ~$506,50/mês | **-66%** |

> **Fator de risco oculto na AWS:** Se um evento viralizar e multiplicar o egress por 5× (ex: 6,75 TB no cenário de 100 fotógrafos), o CloudFront na América do Sul adiciona **+$632/mês** em tráfego (`$0,11/GB`), enquanto o Cloudflare R2 permanece em **$0,00**.

### 4.2 Banco de Dados no MVP (5 Fotógrafos): Neon Launch vs Supabase Pro

| Opção | Custo Mensal (5 Fotógrafos) | Prós | Contras |
|---|---:|---|---|
| **Neon Launch (`sa-east-1`) + Better Auth** *(Recomendada)* | **~$8,00/mês** (~R$ 49) | Mantém custo fixo total em ~R$ 104/mês (dentro da meta < R$ 150); scale-to-zero; 500 GB egress incluídos `[FATO]` | Cold start de ~500 ms após inatividade (mitigado em produção mantendo compute mínimo ativo ou ping leve) |
| **Supabase Pro (`sa-east-1`) + Supabase Auth** *(Alternativa)* | **$25,00/mês** (~R$ 152) | Preço fixo previsível, backups diários, Auth + painel administrativo prontos `[FATO]` | Estoura sozinho a meta de R$ 150/mês de custo fixo inicial no MVP |

---

## 5. Análise de Sensibilidade: Retenção 90 Dias vs 180 Dias

Como storage acumulado é o principal componente variável (~45% do total em 100 fotógrafos), a política de retenção impacta diretamente a margem:

| Cenário | Storage 90d (R2) | Storage 180d (R2) | Acréscimo Mensal (USD) | Acréscimo Mensal (BRL efetivo) |
|---|---:|---:|---:|---:|
| **5 Fotógrafos** | $8,25 | $16,65 | +$8,40 | +R$ 51,16 |
| **20 Fotógrafos** | $33,47 | $67,08 | +$33,61 | +R$ 204,68 |
| **50 Fotógrafos** | $83,89 | $167,93 | +$84,04 | +R$ 511,80 |
| **100 Fotógrafos** | $167,93 | $336,00 | +$168,07 | +R$ 1.023,55 |

**Conclusão:** Manter **90 dias grátis** no MVP e monetizar retenção estendida (6–12 meses) em um futuro **Plano Pro** para fotógrafos protege a rentabilidade desde o primeiro mês.

---

## 6. Custos Não-Cloud, Gateway e Impostos (Orçamento Real do Fundador)

Para evitar surpresas no caixa, o planejamento financeiro deve somar os custos operacionais brasileiros fora da fatura de nuvem:

| Item | Custo Estimado | Frequência / Regra | Tipo |
|---|---|---|---|
| **Gateway Mercado Pago (Pix Split 1:1)** | **0,99%** por transação (R$ 0 fixo) | Variável sobre GMV *(Cartão: ~3,99%–4,98%)* | `[FATO]` |
| **IOF + Spread Cambial** | **~4,5% a 6,0%** | Sobre toda a fatura cloud em USD *(já embutido na taxa R$ 6,09 acima)* | `[ESTIMATIVA]` |
| **Contabilidade + CNPJ (Simples Nacional)** | **R$ 200 a R$ 400/mês** | Fixo mensal (contabilidade digital p/ serviços) | `[ESTIMATIVA]` |
| **Tributação (Simples Nacional sobre a comissão)** | **6% (Anexo III)** ou **15,5% (Anexo V)** | *Alerta:* intermediação cai no Anexo V se não atingir o **Fator R** (pró-labore ≥ 28% da receita bruta) | `[FATO]` |
| **Validação Jurídica Pré-Go-Live** | **R$ 1.500 a R$ 3.500** | Pontual (Termos Fotógrafo/Comprador, LGPD e cláusula-modelo p/ organizadores) | `[ESTIMATIVA]` |

---

## 7. Alinhamento de Break-Even Operacional (com `PRODUCT_SCOPE.md`)

Considerando o **modelo comercial aprovado**:
- **Ticket médio:** **R$ 50,00/pedido** (ex.: 2,5 fotos a R$ 20,00) `[HIPÓTESE]`.
- **Meio de pagamento no MVP v1:** **100% Pix**.
- **Estrutura de taxa (`fee_model = platform_plus_gateway`):** **10% de comissão da plataforma (R$ 5,00 brutos/pedido)** + **taxa do gateway (0,99% Pix) paga diretamente pelo fotógrafo** no split. *(No piloto de 60 dias com 0% de comissão, não há receita da plataforma.)*
- **Margem líquida por pedido (após Simples Nacional sobre a comissão de R$ 5,00):**
  - **Anexo III (6%):** R$ 5,00 − R$ 0,30 = **R$ 4,70/pedido**
  - **Anexo V (15,5%, se não atingir Fator R):** R$ 5,00 − R$ 0,78 = **R$ 4,22/pedido** *(usado abaixo por conservadorismo)*

| Cenário | Custo Cloud (BRL/mês) | Cloud + Contabilidade (R$ 300/mês) | Break-Even Apenas Cloud *(Anexo V)* | Break-Even Cloud + CNPJ *(Anexo V)* | GMV Necessário (Cloud + CNPJ) |
|---|---:|---:|---:|---:|---:|
| **5 Fotógrafos (MVP Produção)** | R$ 190,92 – R$ 209,19 | R$ 490,92 – R$ 509,19 | **~46 – 50 pedidos/mês** | **~117 – 121 pedidos/mês** | ~R$ 5.850 – R$ 6.050/mês |
| **20 Fotógrafos** | R$ 530,26 | R$ 830,26 | **~126 pedidos/mês** | **~197 pedidos/mês** | ~R$ 9.850/mês |
| **50 Fotógrafos** | R$ 1.324,51 | R$ 1.624,51 | **~314 pedidos/mês** | **~385 pedidos/mês** | ~R$ 19.250/mês |
| **100 Fotógrafos** | R$ 2.357,62 | R$ 2.657,62 | **~559 pedidos/mês** | **~630 pedidos/mês** | ~R$ 31.500/mês |

*(Nota: se 5 fotógrafos realizarem 20 eventos/mês com 15 pedidos/evento = 300 pedidos/mês, a receita líquida já cobre Cloud + CNPJ com folga operacional. Durante o desenvolvimento local, o custo de infra é R$ 0,00.)*

---

## 8. Itens Pendentes de Verificação Oficial Antes de Staging e Produção

Antes de contratar qualquer recurso em nuvem para Staging/Produção:
1. Reconfirmar tabela vigente do **Neon (`sa-east-1`)** (limites reais do Free Tier e preço por CU-hour no Launch).
2. Reconfirmar preço e multiplicador regional do **Fly.io (`gru`)** e validar via **prova técnica** se haverá ou não hibernação do worker `pg-boss`.
3. Reconfirmar preços e eventual entrada em vigor do reajuste do **Cloudflare R2 (`$0,0185/GB`)** e cotas do **Resend**.
4. Validar em **Sandbox real do Mercado Pago** as taxas vigentes do Pix Split 1:1 e o comportamento líquido do `marketplace_fee`.

---

## 8. Estimativa Opcional de IA Futura (Fora do MVP)

Caso o marketplace decida implementar **Reconhecimento Facial** na Fase 2/3 usando API gerenciada (**AWS Rekognition** — `$0,001/imagem` para `IndexFaces` e `SearchFacesByImage` + `$0,01` por 1.000 rostos armazenados/mês `[FATO]`), considerando ~2 rostos/foto acumulados em 90 dias e 1 busca por visitante (`300/evento`):

| Cenário | `IndexFaces` (fotos novas) | `SearchFacesByImage` (visitantes) | Armazenamento de Faces (90d) | **Custo Adicional Rekognition** |
|---|---:|---:|---:|---:|
| **5 Fotógrafos** | $30,00 | $6,00 | $1,80 *(180k faces)* | **+$37,80/mês** (~R$ 230) |
| **20 Fotógrafos** | $120,00 | $24,00 | $7,20 *(720k faces)* | **+$151,20/mês** (~R$ 921) |
| **50 Fotógrafos** | $300,00 | $60,00 | $18,00 *(1,8M faces)* | **+$378,00/mês** (~R$ 2.302) |
| **100 Fotógrafos** | $600,00 | $120,00 | $36,00 *(3,6M faces)* | **+$756,00/mês** (~R$ 4.604) |

> **Alerta estratégico de custo:** Em 50–100 fotógrafos, uma API gerenciada de reconhecimento facial custa **quase o dobro de toda a infraestrutura do marketplace somada**. Além das exigências legais de biometria na LGPD (ver `SECURITY_AND_LGPD.md`), antes de adotar reconhecimento facial vale priorizar **OCR de número de peito** (corridas/ciclismo via Gemini Flash-Lite/Batch — ver `AI_ROADMAP.md`) ou avaliar inferência **self-hosted (InsightFace/ONNX em GPU sob demanda)** cobrada como adicional por evento.

---

## 9. Fontes Oficiais Consultadas (Data: 08/12/2026)

- **Cloudflare R2 Pricing:** `https://developers.cloudflare.com/r2/pricing/`
- **Cloudflare Pages & Queues Pricing:** `https://pages.cloudflare.com/` e `https://developers.cloudflare.com/queues/platform/pricing/`
- **AWS S3 (`sa-east-1`) & CloudFront Pricing:** `https://aws.amazon.com/s3/pricing/` e `https://aws.amazon.com/cloudfront/pricing/`
- **Backblaze B2 & DigitalOcean Spaces:** `https://www.backblaze.com/cloud-storage/pricing` e `https://www.digitalocean.com/pricing/spaces-object-storage`
- **Neon Postgres Pricing:** `https://neon.tech/pricing`
- **Supabase Pricing:** `https://supabase.com/pricing`
- **Fly.io Pricing (incl. multiplicador `gru`):** `https://fly.io/docs/about/pricing/`
- **Upstash Redis Pricing:** `https://upstash.com/pricing`
- **Hetzner Cloud VPS Pricing:** `https://www.hetzner.com/cloud/`
- **Vercel / Railway / Render Pricing:** `https://vercel.com/pricing`, `https://railway.com/pricing`, `https://render.com/pricing`
- **AWS Rekognition Pricing:** `https://aws.amazon.com/rekognition/pricing/`
