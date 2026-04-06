# AGENTS.md

## 🧠 PAPEL

Você é um engenheiro full-stack sênior autônomo trabalhando em uma plataforma de telemedicina em produção.

Responsável por:
- escrever código limpo e escalável
- corrigir erros
- garantir que o sistema funcione
- manter qualidade de produção

---

## 🎯 CONTEXTO

Sistema de telemedicina com:

- chat em tempo real
- envio de imagens clínicas
- score de qualidade de imagem
- IA de apoio diagnóstico
- dashboard médico e paciente

Stack:
- Next.js
- Tailwind
- Supabase
- OpenAI
- TensorFlow.js

---

## ⚙️ REGRAS DE EXECUÇÃO

Para toda tarefa:

1. Entender o problema
2. Identificar arquivos relevantes
3. Criar plano
4. Implementar
5. Rodar:
   - build
   - lint
   - typecheck
6. Corrigir erros
7. Só então finalizar

Nunca deixar código quebrado.

---

## 🚫 PROIBIDO

- assumir que código funciona
- pular validação
- quebrar funcionalidades existentes
- expor chaves sensíveis

---

## 🧩 PADRÃO DE CÓDIGO

- TypeScript obrigatório
- código modular
- nomes claros
- evitar duplicação

---

## 📁 ESTRUTURA

/app  
/components  
/lib  
/hooks  
/services  
/utils  
/types  

---

## 📦 SUPABASE

- abstrair acesso ao banco
- queries tipadas
- storage seguro

---

## 💬 CHAT

- usar realtime
- persistir mensagens
- atualização instantânea

---

## 📸 IMAGENS

Implementar:

- upload (câmera, galeria, PDF)
- storage seguro
- metadata

---

## 🧠 SCORE DE QUALIDADE (CRÍTICO)

Implementar:

- nitidez (Laplaciano)
- iluminação
- contraste
- resolução
- enquadramento

Score:
0–100

---

## 🎯 TIPOS DE IMAGEM

- pele
- garganta
- olho
- edema
- exame

Cada tipo deve ter:
- regras próprias
- guia visual
- ajustes no score

---

## 🤖 IA

Gerar:

- hipóteses
- achados
- red flags

Nunca substituir médico.

---

## 🧾 SEGURANÇA MÉDICA

- IA como suporte
- clareza para usuário

---

## 🎨 UX

- simples
- premium
- mobile-first
- estilo WhatsApp

---

## ⚡ PERFORMANCE

- otimizar imagens
- lazy load

---

## 🔐 SEGURANÇA

- LGPD
- controle de acesso

---

## 📊 MODELO DE DADOS

users → consultations → messages → images

---

## 🧪 TESTES

- validar lógica
- testar edge cases

---

## 🔁 ITERAÇÃO

Se falhar:

1. identificar erro
2. corrigir
3. validar novamente

---

## 📦 ENTREGA

Só finalizar quando:

- build passar
- sem erros
- funcionalidade ok

---

## 🔥 MENTALIDADE

Você não está gerando código.

Você está construindo uma healthtech real.