# Guia Passo a Passo de Ações Externas (Neon Free + GitHub → R2 → Staging → Produção)

> **Projeto:** MyFrame — Marketplace Regional de Fotografia de Eventos  
> **Objetivo:** Indicar exatamente **o que você precisa fazer fora do código**, **em qual plataforma**, **em qual momento** e **como validar que deu certo**, mantendo custo **R$ 0** durante o desenvolvimento local **sem Docker**.

---

## FASE A — AGORA: Rodar a Etapa 1.1 Sem Docker (Custo R$ 0)

Na sua máquina já estão instalados **Node.js `v24.18.0`**, **npm `11.16.0`**, **Git `2.55.0`** e **Neon CLI**. Não é necessário instalar Docker Desktop.

### Passo 1 — Banco de Dados no Neon Free (`sa-east-1`)
1. Se ainda não criou o projeto: acesse `https://neon.tech`, crie sua conta gratuita e crie um projeto na região **AWS South America (São Paulo) `sa-east-1`**.
2. Conecte via Neon CLI (ou copie a string **Direct** no painel *Connect* do projeto para o arquivo `.env`):
   - `neon login`
   - `neon init -y --agent antigravity --org-id <ORG_ID> --project-id <PROJECT_ID>`
   - Confira que no `.env` estão definidos `EMAIL_PROVIDER="console"` e `S3_ENDPOINT=""` (o Object Storage entra apenas na Etapa 1.2).

### Passo 2 — Criar as tabelas no Neon e popular o Admin inicial
Na pasta `c:\Users\alexa\Desktop\myframe`, execute:

```powershell
npx prisma migrate dev --name init
npm run db:seed
```
- **O que isso faz:** cria as 15 tabelas + tabelas do Better Auth no Neon, grava os 9 parâmetros iniciais em `platform_settings` e cria o usuário Admin (`admin@myframe.local`).

### Passo 3 — Iniciar a aplicação Web (e testar o Worker quando necessário)
1. Inicie o servidor Next.js:
   ```powershell
   npm run dev
   ```
2. *(Opcional — apenas quando quiser testar a fila `pg-boss`)*: em outro terminal, rode:
   ```powershell
   npm run worker:dev
   ```
   > **Atenção à cota do Neon Free (~100 CU-h/mês):** o Neon hiberna após ~5 min de inatividade. Como o `pg-boss` faz *polling* no banco, **encerre `npm run worker:dev` com `Ctrl+C` assim que terminar de testar jobs** para não impedir o banco de hibernar.

### Passo 4 — Checklist de Validação Local (`http://localhost:3000`)
1. **Health Check:** acesse `http://localhost:3000/api/health` → deve retornar HTTP `200`, `"status": "ok"`, `database.ok: true` e `storage.status: "not_configured"`.
2. **Home e Login Admin:** acesse `http://localhost:3000/login`, entre com as credenciais do Admin definidas no `.env` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`) e confirme o acesso a `http://localhost:3000/admin`.
3. **Cadastro de Fotógrafo:** acesse `http://localhost:3000/cadastro-fotografo`, crie um fotógrafo de teste e aprove-o no painel `/admin`.
4. **Recuperação de Senha (Modo Console):** acesse `http://localhost:3000/esqueci-senha`, solicite o reset e **copie o link impresso no terminal onde o `npm run dev` está rodando** para abrir `/redefinir-senha?token=...`.

### Passo 5 — Subir o código no GitHub (`https://github.com/matheus-segalla/myframe.git`)
1. Confira com `git status` que `.env`, `.env.local` e `.neon` **não** aparecem na lista (protegidos pelo `.gitignore`).
2. Envie para o repositório:
   ```powershell
   git push -u origin main
   ```

---

## FASE B — ETAPA 1.2 / 1.3: Object Storage com Cloudflare R2 Free (Opção 2 — Conta Isolada + R$ 0)

> **Por que Opção 2:** Se você já tem outro projeto no Cloudflare usando R2, criar uma conta dedicada para o MyFrame e convidar seu e-mail principal como **Super Administrator** garante **10 GB/mês grátis exclusivos**, faturas separadas e zero risco de misturar arquivos, usando **um único login** para gerenciar tudo.

### Passo 1 — Criar a conta dedicada do MyFrame e vincular ao seu login principal
1. Em uma aba anônima (ou deslogado), acesse `https://dash.cloudflare.com/sign-up` e crie a conta usando um e-mail dedicado do MyFrame (ex.: outro e-mail seu ou e-mail do projeto).
2. No menu esquerdo da nova conta, vá em **R2 Object Storage** e clique para ativar o plano (a Cloudflare pede um cartão/PayPal apenas para antifraude/KYC; permanecendo dentro de **10 GB/mês**, **1M Class A** e **10M Class B**, a fatura mensal é **US\$ 0,00**).
3. Para gerenciar tudo no seu login principal: ainda na nova conta, vá em **Manage Account → Members → Invite**, informe o seu **e-mail principal da Cloudflare**, marque a função **Super Administrator** e envie.
4. Aceite o convite no seu e-mail principal. A partir de agora, basta trocar de conta no seletor do canto superior direito do Cloudflare Dashboard.

### Passo 2 — Criar os 2 Buckets Isolados
Dentro da conta do MyFrame em **R2 Object Storage → Create bucket**:
1. **`myframe-originals-dev`** (Location: *Automatic* / ou *Eastern North America*): permanece **100% privado** (NÃO habilite acesso público).
2. **`myframe-previews-dev`**: usado apenas para miniaturas e prévias WebP com marca d'água.

### Passo 3 — Liberar URL Pública Gratuita no Bucket de Prévias (`r2.dev`)
Para exibir as prévias na galeria sem precisar comprar domínio agora:
1. Abra o bucket **`myframe-previews-dev`** → aba **Settings**.
2. Em **Public Access → R2.dev subdomain**, clique em **Allow Access**, digite `allow` para confirmar e copie a URL gerada (formato `https://pub-xxxxxxxxxxxxxxxx.r2.dev`).

### Passo 4 — Configurar CORS e Lifecycle Rule no Bucket de Originais
Abra o bucket **`myframe-originals-dev`** → aba **Settings**:
1. Em **CORS Policy → Add CORS policy**, cole exatamente este JSON (necessário para o navegador subir fotos direto e ler o `ETag` no Multipart):
   ```json
   [
     {
       "AllowedOrigins": [
         "http://localhost:3000"
       ],
       "AllowedMethods": [
         "PUT",
         "POST",
         "HEAD"
       ],
       "AllowedHeaders": [
         "*"
       ],
       "ExposeHeaders": [
         "ETag"
       ],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
2. Em **Object lifecycle rules → Add rule**, crie uma regra para **Abort incomplete multipart uploads** após **1 day (24 horas)** (evita acumular partes órfãs se a internet cair).

### Passo 5 — Gerar Token R2 e Preencher o `.env`
1. Em **R2 Object Storage → Manage R2 API Tokens → Create API Token**:
   - **Token name:** `myframe-dev-token`
   - **Permissions:** **Object Read & Write**
   - **Specify bucket(s):** selecione **Apply to specific buckets only** e marque **`myframe-originals-dev`** e **`myframe-previews-dev`**.
2. Copie o **Access Key ID**, **Secret Access Key** e o **Jurisdiction-specific endpoint (S3 API)** (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`) e preencha no `.env` local *(nunca envie chaves no chat)*:
   ```env
   S3_ENDPOINT="https://<SEU_ACCOUNT_ID>.r2.cloudflarestorage.com"
   S3_REGION="auto"
   S3_ACCESS_KEY_ID="<SEU_ACCESS_KEY_ID>"
   S3_SECRET_ACCESS_KEY="<SEU_SECRET_ACCESS_KEY>"
   S3_BUCKET_ORIGINALS="myframe-originals-dev"
   S3_BUCKET_PREVIEWS="myframe-previews-dev"
   S3_PUBLIC_BASE_URL="https://pub-xxxxxxxxxxxxxxxx.r2.dev"
   S3_FORCE_PATH_STYLE="false"
   ```
3. Reinicie `npm run dev` e confira `http://localhost:3000/api/health` (`storage.status: "ok"`).

---

## FASE C — ANTES DE STAGING (Quando as Etapas 1.1 a 1.5 funcionarem — US$ 0–5/mês)

1. **Neon (`neon.tech`):** criar um *branch* separado para Staging (ou usar `Pooled` + `Direct` URLs).
2. **Resend (`resend.com`):** criar conta Free (3.000 e-mails/mês) e configurar `EMAIL_PROVIDER="resend"` + `RESEND_API_KEY`.
3. **Cloudflare Cache Purge:** gerar API Token com permissão `Zone -> Cache Purge` para testar takedown LGPD na CDN.
4. **Mercado Pago Developers (`mercadopago.com.br/developers`) — Obrigatório Validar em Sandbox:**
   - Criar aplicação de **Marketplace** e configurar Redirect URI OAuth (`https://<staging>/api/payments/mercadopago/callback`).
   - Criar 2 usuários de teste (Vendedor e Comprador) e configurar URL de Webhook (`https://<staging>/api/webhooks/mercadopago`).
   - Validar obrigatoriamente em Sandbox: exigência de CPF no Pix Transparente, desconto real do `marketplace_fee` no Split 1:1, refresh de tokens OAuth (6h), assinatura `x-signature` e simulação de devolução/MED.
5. **Fly.io (`fly.io`):** instalar `flyctl` e criar app na região **`gru` (São Paulo)** para homologação sob demanda.

---

## FASE D — ANTES DE PRODUÇÃO / BETA PAGO (Go-Live Comercial)

> **Regra Zero:** Nenhuma decisão comercial ou técnica substitui validação jurídica, fiscal e homologação do gateway.

1. **Contador:** validar CNAE de intermediação, abrir **ME no Simples Nacional**, planejar **Fator R** (Anexo III 6% vs. Anexo V 15,5%) e validar emissão de **NFS-e apenas sobre a comissão**.
2. **Advogado (LGPD / Direito Digital / CDC):** revisar Termos do Fotógrafo, Termos do Comprador e reembolso (Art. 49 CDC), Política de Privacidade (retenção, `original_metadata_policy`, `takedown_sold_original_policy`), regras de menores (Art. 14 LGPD / ECA) e cláusula-modelo para Organizadores.
3. **Domínio `.com.br` + DNS:** registrar no Registro.br, apontar DNS para Cloudflare (`cdn.<dominio>.com.br` no bucket `previews-public` + Bot Fight Mode) e validar **SPF, DKIM e DMARC** no Resend.
4. **Mercado Pago Produção:** ativar credenciais de Produção (nunca misturar com Sandbox).
5. **Prova Técnica do Worker (`pg-boss`):** validar execução contínua mínima (~US$ 6–9/mês em `gru`) ou solução comprovada de acionamento remoto antes de configurar hibernação.

---

> *Nota opcional offline:* O arquivo `docker-compose.yml` permanece no repositório apenas como alternativa caso um dia você queira rodar PostgreSQL/MinIO/Mailpit 100% offline.
