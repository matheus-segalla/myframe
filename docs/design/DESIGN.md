# MYFRAME — Design System

> **Fonte:** Google Stitch — Projeto `MYFRAME Photography Marketplace System` (`projects/15513146788771930057`)  
> **Design System:** `MYFRAME — Design System` (`assets/canvas_node_node_11309648556561277964`)  
> **Descrição:** Editorial-grade sports and event photography marketplace design system combining deep dark galleries, crisp warm-white editorial contrast, and restrained lime accents.

---

## 1. Visão Geral e Princípios

O **MYFRAME** é um marketplace brasileiro de fotografia esportiva e de eventos (*"Cada momento merece ser encontrado."*). A linguagem visual combina a sobriedade editorial de plataformas de fotografia com a precisão e clareza de fluxos SaaS modernos:

- **Marketplace Público e Experiência do Comprador (Dark-First):** Superfícies escuras profundas (`#090B0F` e `#111318`) recuam atrás das fotos de ação, deixando o movimento e a luz natural dominarem a viewport. Tipografia em branco quente (`#F7F7F5`) garante leitura nítida sem ofuscamento.
- **Painel do Fotógrafo e Administração:** Interfaces estruturadas de alta clareza. Ferramentas do fotógrafo equilibram foco criativo escuro com dados tabulares limpos, enquanto visões administrativas utilizam superfícies claras em branco quente (`#F7F7F5` e `#FFFFFF`) para leitura de tabelas financeiras, auditoria e aprovações.
- **Acento Lima Contido (`#C7F36B`):** Reservado estritamente para ações primárias, estados ativos de seleção, indicadores de navegação ativa e destaques críticos. Nunca usar para preenchimentos decorativos grandes, gradientes ou efeitos neon.
- **Sem Ruído Visual (*No Slop*):** Zero glassmorphism, zero brilho neon (*neon glows*), zero cards super-arredondados e zero ornamentos desnecessários.

---

## 2. Paleta de Cores Completa

### 2.1 Cores de Marca e Acento

| Token | Hex | Uso Principal |
|---|---|---|
| `primary` / `lime-accent` | `#C7F36B` | Botões primários, seleção ativa, indicadores ativos |
| `on-primary` | `#141F00` | Texto/ícone sobre fundo `primary` (`#C7F36B`) |
| `almost-black` | `#090B0F` | Fundo principal do marketplace escuro |
| `deep-charcoal` | `#111318` | Superfície elevada escura / texto principal no modo claro |
| `warm-white` | `#F7F7F5` | Texto principal no escuro / fundo principal no modo claro |
| `neutral-gray` | `#8C9099` | Textos secundários e metadados neutros |
| `subtle-border` | `#252932` | Bordas sutis de 1px no modo escuro |

### 2.2 Estados Semânticos

| Token | Hex | Foreground (`on-*`) | Uso |
|---|---|---|---|
| `success` | `#22C55E` | `#052E16` | Galeria publicada, Pix pago, upload concluído |
| `warning` | `#F59E0B` | `#271500` | Processando, aguardando pagamento, pendente |
| `error` | `#FF5449` | `#070707` | Falha no envio, CPF inválido, disputa/revogação |

### 2.3 Superfícies — Modo Escuro (`dark`, padrão do Marketplace e Galerias)

| Token | Hex | Uso |
|---|---|---|
| `dark.surface` | `#090B0F` | Background principal (`almost-black`) |
| `dark.surface-container-low` | `#111318` | Cards, inputs e containers base (`deep-charcoal`) |
| `dark.surface-container` | `#1A1B21` | Botões secundários, superfícies intermediárias |
| `dark.surface-container-high` | `#252932` | Hover de superfícies, estados desabilitados |
| `dark.on-surface` | `#F7F7F5` | Texto principal (`warm-white`) |
| `dark.on-surface-variant` | `#AAABB2` | Texto secundário, legendas, placeholders |
| `dark.outline` | `#252932` | Borda padrão (`1px`) |
| `dark.outline-variant` | `#2E3036` | Divisores internos sutis |

### 2.4 Superfícies — Modo Claro (`light`, Painel Administrativo e Tabelas Densas)

| Token | Hex | Uso |
|---|---|---|
| `light.surface` | `#F7F7F5` | Background principal claro (`warm-white`) |
| `light.surface-container-low` | `#FFFFFF` | Cards, tabelas e formulários claros |
| `light.surface-container` | `#F0F0F7` | Cabeçalhos de tabela e superfícies secundárias |
| `light.surface-container-high` | `#E2E2E9` | Hover/destaques sutis |
| `light.on-surface` | `#111318` | Texto principal (`deep-charcoal`) |
| `light.on-surface-variant` | `#45474C` | Texto secundário e cabeçalhos de coluna |
| `light.outline` | `#D4D5DC` | Borda padrão (`1px`) |
| `light.outline-variant` | `#E2E2E9` | Divisores de linha de tabela |

---

## 3. Tipografia

Sistema tipográfico triplo:
- **Display / Editorial (`Gelasio`):** Títulos hero e chamadas editoriais de impacto.
- **Interface / UI (`Inter`):** Controles, navegação, formulários, cards e tabelas.
- **Técnica / Monoespaçada (`Source Code Pro`):** Códigos Pix Copia e Cola, IDs de foto, timestamps e valores financeiros tabulares (`tabular-nums`).

| Token | Família | Tamanho | Peso | Line Height | Letter Spacing |
|---|---|---|---|---|---|
| `display-lg` | `Gelasio` | `56px` | `600` | `62px` | `-1px` |
| `display-lg-mobile` | `Gelasio` | `32px` | `600` | `38px` | `-0.5px` |
| `display-md` | `Gelasio` | `40px` | `600` | `46px` | `-0.75px` |
| `display-md-mobile` | `Gelasio` | `28px` | `600` | `34px` | `-0.25px` |
| `headline-lg` | `Inter` | `32px` | `600` | `38px` | `-0.5px` |
| `headline-lg-mobile` | `Inter` | `24px` | `600` | `30px` | `-0.25px` |
| `headline-md` | `Inter` | `24px` | `600` | `30px` | `-0.25px` |
| `headline-sm` | `Inter` | `20px` | `600` | `26px` | `-0.15px` |
| `title-lg` | `Inter` | `18px` | `600` | `24px` | `0` |
| `title-md` | `Inter` | `16px` | `500` | `22px` | `0` |
| `body-lg` | `Inter` | `16px` | `400` | `24px` | `0` |
| `body-md` | `Inter` | `14px` | `400` | `21px` | `0` |
| `body-sm` | `Inter` | `12px` | `400` | `18px` | `0` |
| `label-lg` | `Inter` | `14px` | `500` | `20px` | `0` |
| `label-md` | `Inter` | `12px` | `500` | `16px` | `0` |
| `label-sm` | `Inter` | `11px` | `500` | `14px` | `0.25px` |
| `mono-md` | `Source Code Pro` | `13px` | `400` | `18px` | `0` |
| `mono-sm` | `Source Code Pro` | `11px` | `400` | `16px` | `0` |

---

## 4. Layout, Espaçamento, Elevação e Raios de Borda

### 4.1 Grid e Espaçamento (Base 4px / 8px)
- **Grid:** 12 colunas no desktop (`1280px` / `1440px`, container máximo `1360px`), 8 colunas no tablet (`768px`) e 4 colunas no mobile (`390px`).
- **Galerias:** Gutters de `8px`–`12px` para maximizar a área das fotografias.

| Token | Valor |
|---|---|
| `gutter-xs` | `4px` |
| `gutter-sm` | `8px` |
| `gutter-md` | `16px` |
| `gutter-lg` | `24px` |
| `gutter-xl` | `32px` |
| `page-margin` | `24px` |
| `section` | `64px` |

### 4.2 Elevação e Profundidade
- Hierarquia construída por **degraus tonais de superfície** (`surface` → `surface-container-low` → `surface-container` → `surface-container-high`) e **bordas hairline de `1px`** (`#252932` no escuro, `#D4D5DC` no claro).
- Evitar sombras pesadas, brilhos difusos (*ambient glows*) ou *frosted glass*. Overlays/modais usam containers sólidos de alto contraste com scrim escuro (`#090B0F` a 80%).

### 4.3 Raios de Borda (`rounded`)

| Token | Valor | Aplicação |
|---|---|---|
| `none` | `0px` | Imagens full-bleed |
| `xs` | `2px` | Frames de fotografia em grid |
| `sm` | `4px` | Frames de fotografia e thumbnails |
| `DEFAULT` | `6px` | Botões e inputs |
| `md` | `8px` | Cards e tabelas |
| `lg` | `12px` | Modais e painéis |
| `full` | `9999px` | Badges de status, contadores e chips |

### 4.4 Movimento e Micro-interações
- **State change (hover/seleção):** `100ms ease-out`
- **Surface enter (modais/lightbox):** `200ms cubic-bezier(0.2, 0, 0, 1)`
- **Surface exit:** `150ms cubic-bezier(0.3, 0, 1, 1)`

---

## 5. Estilo dos Componentes Canônicos

- **Button:**
  - *Primary:* `bg-primary (#C7F36B)` + `text-on-primary (#141F00)`, `rounded (6px)`, `px-6 py-3`, hover `90%` opacidade, focus ring `2px` `#C7F36B`.
  - *Secondary:* `bg-[#1A1B21]` + `text-[#F7F7F5]` + `border-[#252932]`, hover `bg-[#252932]`.
  - *Icon:* `40x40px` (`w-10 h-10`), `rounded (6px)`, `bg-[#1A1B21]`, `border-[#252932]`.
- **Badge:**
  - *Numeric:* pill `rounded-full`, `min-w-[22px] h-[22px]`, `bg-[#C7F36B]` + `text-[#141F00]`, `tabular-nums`.
  - *Status (`success` / `warning` / `error`):* pill `rounded-full`, fundo `15%` da cor semântica + borda `30%` + ponto indicador `6px` (`w-1.5 h-1.5`).
- **Card:**
  - *Elevated / Action / Interactive:* `bg-[#111318]` + `border-[#252932]`, `rounded-md (8px)`, `p-6`, borda hover `border-primary/60` em cards clicáveis com capa `16:10`.
- **Input Field:**
  - `bg-[#111318]` + `border-[#252932]`, `rounded (6px)`, `px-4 py-2.5`, placeholder `#AAABB2`, focus `border-[#C7F36B] ring-1 ring-[#C7F36B]`. Estado de erro usa `border-[#FF5449]` + `ring-[#FF5449]`.
- **Table (Admin / Dados Densos):**
  - Container claro `bg-[#FFFFFF]` + `border-[#D4D5DC]`, `rounded-md (8px)`, cabeçalho `bg-[#F0F0F7]` com `text-[#45474C]`, divisores `border-[#E2E2E9]`, números com `tabular-nums`.

---

## 6. Telas Mapeadas no Stitch (`MYFRAME Photography Marketplace System`)

1. `01. Homepage — Marketplace Público` (`1280×2325`, Desktop)
2. `02. Descoberta de Eventos` (`1280×1290`, Desktop)
3. `03. Galeria do Evento` (`1280×1426`, Desktop)
4. `04. Visualizador de Foto` (`1280×1024`, Desktop)
5. `05. Checkout Pix (Mobile)` (`390×1371`, Mobile)
6. `06. Painel do Fotógrafo` (`1280×1024`, Desktop)
7. `07. Upload em Lote` (`1280×1024`, Desktop)
8. `08. Gerenciamento de Eventos` (`1280×1024`, Desktop)
9. `09. Painel Administrativo` (`1280×1024`, Desktop)
