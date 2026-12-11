# MYFRAME — Design System

> **Produto:** Marketplace brasileiro de fotografia esportiva e de eventos (*"Cada momento merece ser encontrado."*)  
> **Stack:** Tailwind CSS v4 (`src/app/globals.css`), Next.js App Router, React 19  
> **Referência Única:** Este arquivo (`DESIGN.md` na raiz) é a fonte da verdade visual do projeto para todas as fases de implementação.

---

## 1. Princípios de Design

1. **A Fotografia é o Centro:** Superfícies neutras, limpas e editoriais recuam atrás das imagens. Nunca competir com as fotografias usando sombras pesadas, gradientes chamativos ou bordas grossas.
2. **Acento Primário Contido:** O roxo da marca (`#5844ED` / `#7C3AED`) é reservado para CTAs de alto impacto, estados ativos de seleção, links principais e indicadores de marca.
3. **Sem Ruído Visual:** Bordas hairline (`1px`), degraus tonais sutis entre superfícies e micro-interações rápidas (`150ms–200ms ease-out`). Zero glassmorphism exagerado ou brilhos neon.
4. **Precisão Financeira e Métrica:** Todos os valores monetários (R$), contadores, quantidades e horários devem usar `tabular-nums` (e `font-mono` quando aplicável, como códigos Pix e timestamps).
5. **Mobile-First e Acessibilidade AA:** Contraste mínimo WCAG AA (4.5:1 para texto normal, 3:1 para texto grande/UI), áreas de toque mínimas de `44px` (`h-11` / `min-h-[44px]`) no mobile, `focus-visible` nítido e zero overflow horizontal.

---

## 2. Identidade Visual e Paleta Oficial (Marca MF)

### 2.1 Cores da Marca

| Token | Light | Dark | Uso Principal |
|---|---|---|---|
| `--color-primary` | `#5844ED` | `#6D5BF5` | CTAs primários, seleção ativa, foco, marca MF |
| `--color-primary-foreground` | `#FFFFFF` | `#FFFFFF` | Texto/ícone sobre fundo `primary` |
| `--color-brand-accent` | `#7C3AED` | `#8B5CF6` | Acento violeta secundário e detalhes sutis da marca |

### 2.2 Superfícies e Neutros

| Token | Light | Dark | Uso Principal |
|---|---|---|---|
| `--color-background` | `#F8F9FA` | `#09090B` | Fundo principal da página (Off-White / Deep Zinc) |
| `--color-foreground` | `#09090B` | `#FAFAFA` | Texto principal |
| `--color-card` / `--color-popover` | `#FFFFFF` | `#111114` | Cards, modais, headers e containers elevados |
| `--color-secondary` / `--color-muted` | `#F4F4F5` | `#18181B` | Superfícies secundárias, chips inativos, skeletons |
| `--color-muted-foreground` | `#52525B` | `#A1A1AA` | Metadados, legendas, placeholders (contraste AA ≥ 4.5:1) |
| `--color-accent` | `#E4E4E7` | `#27272A` | Hover sutil em superfícies neutras |
| `--color-border` | `#E4E4E7` | `#27272A` | Bordas hairline de `1px` |
| `--color-input` | `#D4D4D8` | `#3F3F46` | Borda padrão de campos de formulário |

### 2.3 Estados Semânticos (Light & Dark AA)

| Estado | Token Texto/Ícone | Fundo Sutil (`*-subtle`) | Borda (`*-border`) | Uso |
|---|---|---|---|---|
| **Success** | `#15803D` / `#4ADE80` | `#ECFDF5` / `#052E16` | `#A7F3D0` / `#166534` | Pix pago, upload concluído, evento publicado |
| **Warning** | `#B45309` / `#FBBF24` | `#FFFBEB` / `#451A03` | `#FDE68A` / `#92400E` | Aguardando Pix, processando, galeria privada |
| **Error / Destructive** | `#DC2626` / `#F87171` | `#FEF2F2` / `#450A0A` | `#FECACA` / `#991B1B` | Falha de upload, erro de formulário, MED/revogação |

> **Regra Crítica do QR Code Pix:** Em qualquer tema (Light ou Dark), a imagem do QR Code Pix deve ser renderizada dentro de um container branco sólido (`bg-white p-4 rounded-xl border border-border`) para garantir leitura imediata pelas câmeras de aplicativos bancários.

---

## 3. Tipografia

Sistema tipográfico dual carregado via `next/font/google`:

- **Interface, Marca e Títulos (`--font-sans` — `Inter`):** Wordmark geométrico `myframe` (`font-bold lowercase tracking-[-0.04em]`), títulos Hero e de página (`font-bold tracking-[-0.03em]`), controles, navegação, formulários, cards, tabelas, preços e métricas (usando `tabular-nums` nativo da `Inter`).
- **Técnica / Monoespaçada (`--font-mono` — `Source Code Pro`):** Reservada exclusivamente para códigos copiáveis e dados literais — código Pix Copia e Cola, IDs/códigos de pedido (`#MF-...`), nomes de arquivo e blocos técnicos (`<code>`/`<pre>`).

### Escala Tipográfica

| Nível | Classes Tailwind Recomendadas | Uso |
|---|---|---|
| **Hero Display** | `font-sans text-[32px] leading-[1.12] sm:text-[52px] tracking-[-0.03em] font-bold` | Título principal da Home |
| **Page Title** | `font-sans text-2xl sm:text-4xl font-bold tracking-[-0.025em]` | Cabeçalho de eventos e páginas públicas |
| **Section Title** | `text-xl sm:text-2xl font-semibold tracking-tight` | Títulos de seção e cards principais |
| **Card Title** | `text-base sm:text-lg font-semibold leading-snug` | Títulos de cards e modais |
| **Body** | `text-sm leading-relaxed text-muted-foreground` | Textos corridos e descrições |
| **Caption / Meta** | `text-xs text-muted-foreground` | Metadados, contadores, labels secundárias |
| **Metric / Price** | `tabular-nums font-semibold` | Preços, totais, contagens e horários (em `Inter`) |
| **Technical / Code** | `font-mono` | Código Pix Copia e Cola, IDs de pedido e `<code>`/`<pre>` |

---

## 4. Raios de Borda, Espaçamento e Movimento

### 4.1 Raios de Borda
- `rounded-xs` (`2px`) / `rounded-sm` (`4px`): Frames internos de miniaturas e fotos em grid denso.
- `rounded-md` (`6px`–`8px`): Chips, badges retangulares, skeletons e itens internos.
- `rounded-lg` (`8px`–`10px`): Botões, inputs e thumbnails de galeria.
- `rounded-xl` (`12px`–`16px`): Cards, modais, drawers e containers principais.
- `rounded-full`: Badges de status, contadores numéricos e filtros em pílula.

### 4.2 Espaçamento (Base 4px / 8px)
- Container máximo padrão: `max-w-[1360px] mx-auto px-4 sm:px-6`.
- Gutters de galeria de fotos: `gap-2.5` (`10px`) a `gap-3` (`12px`) para maximizar área útil das imagens.
- Padding de cards padrão: `p-5 sm:p-6`.

### 4.3 Movimento e Micro-interações
- **Hover / Seleção / Foco:** `transition-colors duration-150 ease-out` (ou `transition-transform duration-200 ease-out` sutil em thumbnails).
- **Modais / Drawers:** Entrada e saída suaves entre `150ms` e `200ms ease-out`.

---

## 5. Padrões de Estados (`loading`, `empty`, `error`, `focus`)

- **Loading (`Skeleton`):** Usar `<Skeleton />` proporcional ao layout final (ex.: grade `aspect-[4/3]` na galeria, blocos de resumo no checkout). Evitar telas vazias apenas com texto `"Carregando..."`.
- **Empty (`EmptyState`):** Usar `<EmptyState />` com ícone sutil em container neutro, título objetivo, descrição orientativa e botão de ação quando houver recuperação (ex.: limpar filtros).
- **Error:** Alertas com `border-error-border bg-error-subtle text-error` (`rounded-lg p-3.5 text-sm`), mensagem clara em português e ação de retry quando aplicável.
- **Focus-visible:** Anel padronizado `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background` em todos os elementos interativos.
- **Áreas de Toque Mobile:** Controles primários, ícones de ação sobre fotos e botões de fechamento devem garantir área mínima confortável (`h-11` / `min-h-[44px]` no mobile).
