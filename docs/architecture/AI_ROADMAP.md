# Roadmap e Visão Futura de Inteligência Artificial

> **Projeto:** Marketplace Regional Brasileiro de Fotografias de Eventos  
> **Regra Absoluta do MVP (Fase 1):** **NÃO implementar recursos de IA, embeddings, RAG ou `pgvector` no MVP.**  
> **Data de referência dos preços e fontes:** 08/12/2026  
> **Legenda de rigor:** `[FATO]` = verificado em documentação oficial em 08/12/2026; `[ESTIMATIVA]` = projeção técnica/financeira; `[HIPÓTESE]` = premissa de produto/negócio.

---

## 1. Por que ZERO IA no MVP?

1. **Validação de valor real primeiro:** O problema central do MVP é provar que fotógrafos regionais sobem eventos com facilidade e que participantes compram via Pix. IA não corrige falta de oferta local nem falta de divulgação no grupo de WhatsApp do evento.
2. **Orçamento e simplicidade operacional:** Evita custos variáveis de API, consumo elevado de RAM por índices HNSW no PostgreSQL e filas de processamento mais complexas para um fundador solo aprendendo dev/IA.
3. **Compliance LGPD:** Em eventos, o recurso de IA mais pedido (reconhecimento facial) envolve **dados biométricos sensíveis (Art. 5º II e Art. 11 da LGPD)** e risco severo com **menores de idade (Art. 14)**. No MVP, a descoberta de fotos é resolvida de forma segura e barata com **Subálbuns (quadra/categoria/ponto) + filtro por faixa de horário (`captured_at` do EXIF)**.

---

## 2. Decisão Tecnológica de IA para Fase 2+ (Matriz de 7 Pontos)

> **Nota de Rigor (Regra Zero #5):** Os nomes de modelos e preços da Gemini API abaixo (consultados em **08/12/2026**) são referências ilustrativas de planejamento e **devem ser reconfirmados na documentação oficial** antes de qualquer implementação futura na Fase 2+.

### Stack de IA Recomendada (Fase 2+)
1. **Tecnologia Recomendada:** **Gemini API (Paid Tier)** — combinando `Gemini Flash-Lite` (classificação/OCR/descrições), **Batch API** (50% de desconto para processamento assíncrono pós-evento), `Gemini Embedding 2` (multimodal) e **Tool Calling sobre SQL parametrizado** para analytics — integrado assincronamente via Worker Node.js + `pgvector` (v0.8+) no mesmo PostgreSQL quando houver busca semântica.
2. **Alternativas Avaliadas:** OpenAI API (GPT-4o-mini / text-embedding-3), AWS Rekognition (visão/faces), modelos open-source self-hosted em GPU (CLIP, YOLO, PaddleOCR).
3. **Vantagens:**
   - Modelo 100% *pay-as-you-go* (zero custo fixo de GPU ociosa entre eventos).
   - Multimodal nativo (imagem + texto no mesmo ecossistema) com **50% de desconto na Batch API** para lotes assíncronos `[FATO: ai.google.dev, 08/12/2026]`.
   - No **Paid Tier**, prompts e imagens não são usados pelo Google para treinar modelos `[FATO: Google AI Studio / Gemini API Terms, 08/12/2026]`.
4. **Desvantagens:**
   - Custo variável cresce linearmente com o número de fotos se não houver triagem/filtro antes de chamar a API.
   - **Atenção ao Free Tier:** o Free Tier do Google AI Studio tem limites restritos e permite revisão/uso de dados para melhoria de produto `[FATO: ai.google.dev, 08/12/2026]` — **proibido usar Free Tier com fotos reais de clientes em produção**.
5. **Complexidade:** **Média** (novo job assíncrono no Worker + governança de custos/limites por evento).
6. **Custo Estimado (Preços Oficiais Gemini API em 08/12/2026 `[FATO: ai.google.dev/gemini-api/docs/pricing]`):**

| Modelo / Recurso Gemini | Entrada (Input) | Saída (Output) | Observação de Uso |
| :--- | :--- | :--- | :--- |
| **`Gemini 3.1 / 3.5 Flash-Lite`** | **US$ 0,25 – 0,30** / 1M tokens | **US$ 1,50 – 2,50** / 1M tokens | OCR de número de peito, classificação de qualidade, descrições de eventos |
| **`Gemini 3.7 / 3.8 Flash`** | **US$ 0,75** *(intro até 31/12/2026; padrão US$ 1,50)* / 1M | **US$ 3,75** *(padrão US$ 7,50)* / 1M | Assistente de fotógrafos / Tool Calling SQL |
| **`Gemini Embedding 2` (Multimodal)** | **US$ 0,20**/1M (texto) · **US$ 0,45**/1M (imagem ≈ **US$ 0,00012/foto**) | — | Busca semântica visual (texto → foto) e agrupamento |
| **`Gemini Embedding 001` (Texto)** | **US$ 0,15**/1M tokens (**US$ 0,075** em Batch) | — | RAG documental (FAQ, políticas, suporte) |
| **Batch API (Assíncrono)** | **50% de desconto** | **50% de desconto** | Ideal para processar eventos em lote (sem urgência de milissegundos) |

   - `[ESTIMATIVA]` **Exemplo de custo real (1 evento de 1.500 fotos):**
     - Gerar embeddings multimodais com `Gemini Embedding 2`: ~1.500 × US$ 0,00012 = **~US$ 0,18 por evento** (ou ~US$ 1,20 para 10.000 fotos).
     - Extrair número de peito (OCR) + tags de qualidade com `Flash-Lite` (usando a prévia redimensionada de ~512–1024px, nunca o original de 6 MB): **~US$ 0,30–0,80 por evento** `[ESTIMATIVA]` (metade disso via Batch API).
7. **Justificativa:** Oferece a melhor relação custo-benefício para um marketplace regional sem infraestrutura de GPU própria, permitindo ativar capacidades de IA incrementalmente conforme o ROI de cada caso de uso se comprova.

---

## 3. Separação Clara dos 4 Paradigmas de IA

Um erro arquitetural comum é tratar "IA" como uma única coisa (ou tentar resolver estatísticas de vendas com RAG vetorial). Os 4 paradigmas abaixo têm arquiteturas, custos e riscos completamente distintos:

```mermaid
flowchart LR
    U[Usuario / Sistema] --> A["(a) RAG Documental\nFAQ, Termos, Ajuda"]
    U --> B["(b) SQL Estruturado\nVendas, Ticket, Repasses"]
    U --> C["(c) Visao & Embeddings\nOCR Peito, Triagem, Busca Visual"]
    U -.->|"FORA DO MVP"| D["(d) Biometria Facial\nLGPD Art. 11 - Dado Sensivel"]

    A --> A1["Embedding Texto -> pgvector -> LLM"]
    B --> B1["LLM Tool Calling -> Queries SQL Fixas\n(WHERE photographer_id = session)"]
    C --> C1["Worker Sharp -> Gemini Flash-Lite / Embedding 2\n-> Tags/Bibs no Postgres ou pgvector"]
    D -.-> D1["Requer RIPD + Consentimento Especifico\n+ Validacao Juridica Formal"]
```

### (a) RAG Documental (Busca em Texto + Geração)
- **Casos de uso:** Assistente de suporte respondendo dúvidas de fotógrafos e compradores com base na documentação oficial (regras de comissão, como conectar Mercado Pago, prazos de retenção de 90 dias, política de takedown LGPD).
- **Arquitetura:** Chunking de documentos Markdown → `Gemini Embedding 001` → busca por similaridade → resposta gerada por `Flash-Lite` citando a fonte.
- **Quando investir:** **Fase 3** (somente quando o volume de tickets repetitivos de suporte justificar; no MVP e Fase 2, uma página de FAQ bem escrita resolve 95% a custo US$ 0).

### (b) Consultas Estruturadas SQL (Tool Calling — NUNCA RAG Vetorial)
- **Casos de uso:** Assistente do fotógrafo respondendo *"Quanto vendi no torneio de domingo?"*, *"Qual subálbum converteu mais?"* ou *"Qual meu ticket médio nos últimos 30 dias?"*.
- **Regra Arquitetural Crítica:** **Nunca usar RAG vetorial para estatísticas ou valores financeiros** (LLMs alucinam somas sobre trechos de texto). Também **não** permitir que o LLM execute SQL arbitrário gerado livremente em produção.
- **Arquitetura Segura:** Expor um conjunto fechado de **Tools/Funções TypeScript** (ex: `getSalesSummary(eventId, range)`, `getTopAlbums(eventId)`) que executam queries Prisma/SQL parametrizadas e **injetam obrigatoriamente `photographerId` da sessão autenticada** (imune a prompt injection / vazamento entre fotógrafos).
- **Quando investir:** **Fase 2/3**. No MVP, 4 cards numéricos + tabela simples de pedidos no painel do fotógrafo entregam quase todo o valor sem custo de LLM.

### (c) Visão Computacional e Embeddings Multimodais (NÃO Biométricos)
- **Casos de uso ordenados por ROI:**
  1. **OCR de Número de Peito / Placa (Corridas, Ciclismo, MTB) — *Maior ROI*:** Worker lê números visíveis nas prévias via `Gemini Flash-Lite` e grava em `photo_bib_numbers(photo_id, bib_number)` no PostgreSQL (busca exata indexada, **sem precisar de `pgvector`** e **sem biometria!**).
  2. **Descrição Automática de Eventos e SEO:** A partir de título, cidade, data e 3–5 fotos de capa, gerar descrição comercial e meta tags Open Graph para o fotógrafo revisar em 1 clique.
  3. **Triagem de Qualidade Pós-Upload:** Sinalizar fotos severamente desfocadas, tremidas ou subexpostas para o fotógrafo ocultar em lote antes de publicar (melhora a percepção de qualidade da galeria).
  4. **Busca Semântica Visual (`pgvector`):** Comprador digita *"camisa laranja sacando na areia"* → embedding da query busca via `pgvector` (HNSW com `hnsw.iterative_scan = 'on'` filtrado por `event_id` `[FATO: pgvector v0.8+ docs, 08/12/2026]`).
- **Quando investir:**
  - **OCR de número de peito e Descrição de Evento:** **Fase 2** (se o nicho âncora validado incluir corridas/ciclismo, OCR aumenta conversão diretamente).
  - **Busca Semântica Visual com `pgvector`:** **Fase 2/3**, apenas quando houver volume recorrente que justifique dimensionar RAM extra no PostgreSQL para manter o índice HNSW em memória (`shared_buffers`/`maintenance_work_mem` `[FATO: pgvector docs, 08/12/2026]`).

### (d) Reconhecimento Facial / Biometria (**ESTRITAMENTE FORA DO MVP**)
- **Por que NÃO entra no MVP (nem na Fase 2 sem validação jurídica):**
  - `[FATO: LGPD Art. 5º II e Art. 11]` Dados biométricos vinculados a pessoa natural são **dados pessoais sensíveis**. **Não é permitido usar "Legítimo Interesse"** — exige **consentimento específico e destacado** do titular.
  - Em eventos abertos, extrair *face embeddings* de todos os fotografados (inclusive eventuais menores — Art. 14 LGPD) sem consentimento prévio individual cria passivo regulatório grave perante a ANPD e ações civis.
  - *Face embeddings* continuam sendo dados biométricos identificáveis e irreversíveis; exigem **RIPD (Relatório de Impacto à Proteção de Dados)**, descarte imediato do vetor da selfie de busca e auditoria de segurança reforçada.
  - Custo elevado em APIs especializadas (ex.: AWS Rekognition pode somar US$ 40–790/mês entre 5 e 100 fotógrafos `[ESTIMATIVA baseada em preços AWS 08/12/2026]`).
- **Quando reavaliar:** **Fase 3+**, somente após PMF consolidado, parecer jurídico formal, contrato expresso com organizadores prevendo consentimento biométrico opt-in na inscrição do evento e arquitetura isolada com exclusão automática de vetores.

---

## 4. Matriz de Priorização e Gatilhos de Investimento em IA

| Capacidade de IA | Paradigma | Fase Alvo | Gatilho Objetivo para Construir | Complexidade | Risco LGPD | ROI Esperado |
| :--- | :--- | :---: | :--- | :---: | :---: | :---: |
| **OCR Número de Peito** | Visão (não-biométrica) | **Fase 2** | ≥ 3 corridas/provas com numeração no beta | Baixa–Média | Baixo | **Muito Alto** (conversão direta) |
| **Descrição de Evento / SEO** | LLM Texto/Visão | **Fase 2** | ≥ 10 fotógrafos ativos criando eventos | Baixa | Baixo | Médio (economia de tempo + SEO) |
| **Triagem de Fotos Borradas** | Visão (qualidade) | **Fase 2/3** | Feedback recorrente de galerias poluídas | Média | Baixo | Médio (qualidade de catálogo) |
| **Consultas de Vendas (Assistente)** | SQL Tool Calling | **Fase 2/3** | Fotógrafos pedindo relatórios além dos cards | Média | Baixo | Médio (retenção do fotógrafo) |
| **Busca Semântica Visual** | Embeddings + `pgvector` | **Fase 3** | Galerias > 2.000 fotos sem numeração + receita p/ RAM DB | Média–Alta | Baixo–Médio | Médio–Alto |
| **Suporte / Ajuda (RAG)** | RAG Documental | **Fase 3** | > 50 tickets repetitivos/mês sobre regras/uso | Média | Baixo | Baixo–Médio (eficiência ops) |
| **Reconhecimento Facial** | Biometria | **Fase 3+ (condicional)** | PMF + receita p/ jurídico/RIPD + opt-in no ingresso | Alta | **Crítico** | Alto (em grandes maratonas) |

---

## 5. Preparação Arquitetural (Sem Custo no MVP)

Para que a entrada da IA na Fase 2 seja limpa e sem reescritas, o MVP já adota 3 decisões estruturais a custo zero:
1. **PostgreSQL como banco único:** Pronto para `CREATE EXTENSION vector;` (`pgvector`) e tabela `photo_bib_numbers` sem migrar de SGBD.
2. **Worker assíncrono desacoplado (`pg-boss` + Node.js):** Novos jobs de IA (`ai.extract_bib`, `ai.embed_photo`) entram como filas secundárias com baixa prioridade, nunca bloqueando a geração de prévias/marca d'água.
3. **Prévias redimensionadas disponíveis no R2:** Futuros pipelines de visão consumirão a imagem já redimensionada (~1200px WebP, ou versão limpa temporária em memória durante o processamento), evitando trafegar originais de 6–15 MB para APIs de IA.
