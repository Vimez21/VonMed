# VonMed

Plataforma de telemedicina em Next.js com:

- autenticacao Supabase SSR
- dashboards medico e paciente
- chat em tempo real estilo WhatsApp
- upload de imagens clinicas e PDF
- score real de qualidade de imagem com TensorFlow.js
- suporte diagnostico por imagem com Claude Haiku
- base SQL para consultas, mensagens, imagens e planos

## Estrutura

- `app/`: rotas App Router, API routes e server actions
- `components/`: UI de dashboards, chat, auth e intake de imagem
- `lib/`: clientes Supabase, sessao e ambiente
- `services/`: regras de dominio, dados demo e score de imagem
- `types/`: tipos de auth, banco e plataforma
- `utils/`: formatadores e utilitarios de auth
- `supabase/migrations/`: schema SQL inicial da healthtech

## Setup

1. Instale dependencias:

```bash
npm install
```

2. Crie `.env.local` a partir de [`.env.example`](/C:/Users/vinic/Documents/VonMed/vonmed-app/.env.example):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
ANTHROPIC_API_KEY=your-anthropic-api-key
ANTHROPIC_MODEL=claude-haiku-4-5
```

3. Aplique a migration do Supabase:

- arquivo: [202604050001_create_telemedicine_platform.sql](/C:/Users/vinic/Documents/VonMed/vonmed-app/supabase/migrations/202604050001_create_telemedicine_platform.sql)
- ela cria:
  `users`
  `doctors`
  `consultations`
  `messages`
  `images`
  `plans`
  bucket `consultation-images`
  trigger para sincronizar `auth.users -> public.users`
  policies RLS

4. Rode o projeto:

```bash
npm run dev
```

## Fluxos implementados

### Auth

- signup/login com Supabase
- confirmacao por e-mail
- refresh de sessao no `proxy.ts`
- redirecionamento por sessao

### Dashboards

- [dashboard medico](/C:/Users/vinic/Documents/VonMed/vonmed-app/app/dashboard/doctor/page.tsx)
- [dashboard do paciente](/C:/Users/vinic/Documents/VonMed/vonmed-app/app/dashboard/patient/page.tsx)
- botao para inserir resumo no prontuario via server action

### Chat

- feed estilo mensageria
- envio via API route
- assinatura realtime em `public.messages`

### Imagens

- selecao por tipo: pele, garganta, olho, edema, exame, outro
- guia visual dinamico por tipo
- upload de imagem, camera, galeria e PDF
- armazenamento no Supabase Storage
- historico de anexos

### Score de qualidade

Arquivo principal: [image-quality.ts](/C:/Users/vinic/Documents/VonMed/vonmed-app/services/platform/image-quality.ts)

- nitidez por variancia do Laplaciano
- iluminacao por media de luminancia
- contraste por desvio padrao
- resolucao minima por tipo
- enquadramento por energia central
- regra especifica por tipo
- decisao:
  `>=85 excelente`
  `70-84 boa`
  `50-69 aceitavel`
  `<50 refazer`

### IA

Arquivo principal: [image-analysis route](/C:/Users/vinic/Documents/VonMed/vonmed-app/app/api/ai/image-analysis/route.ts)

Retorna:

- achados
- hipoteses
- red flags
- perguntas sugeridas
- disclaimer de suporte medico

## Validacao

Executados com sucesso:

```bash
npm run typecheck
npm run lint
npm run build
```

