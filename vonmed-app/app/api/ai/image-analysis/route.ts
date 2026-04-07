import Anthropic from "@anthropic-ai/sdk";
import type { Message } from "@anthropic-ai/sdk/resources/messages";
import { NextResponse } from "next/server";

import { getAnthropicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AIInsight, QualityAnalysis } from "@/types/platform";

type AnthropicImageMediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";

function parseInsightPayload(rawText: string): AIInsight | null {
  const trimmed = rawText.trim();

  if (!trimmed) {
    return null;
  }

  try {
    return JSON.parse(trimmed) as AIInsight;
  } catch {
    const jsonBlock = trimmed.match(/\{[\s\S]*\}/);
    if (!jsonBlock) {
      return null;
    }

    try {
      return JSON.parse(jsonBlock[0]) as AIInsight;
    } catch {
      return null;
    }
  }
}

function buildFallbackInsight(): AIInsight {
  return {
    disclaimer:
      "A IA da VonMed atua apenas como suporte e nao substitui avaliacao medica.",
    findings: [
      "Nao foi possivel obter uma leitura automatica completa com a configuracao atual.",
    ],
    hypotheses: [
      "Revisar a imagem manualmente e correlacionar com sintomas e evolucao clinica.",
    ],
    redFlags: [
      "Se houver piora importante, dor intensa, febre ou perda funcional, priorizar avaliacao medica imediata.",
    ],
    suggestedQuestions: [
      "Houve piora nas ultimas 24 horas?",
      "Existe secrecao, febre ou reducao funcional associada?",
    ],
  };
}

function parseDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (!match?.[1] || !match[2]) {
    return null;
  }

  const mediaType = match[1];

  if (
    mediaType !== "image/jpeg" &&
    mediaType !== "image/png" &&
    mediaType !== "image/gif" &&
    mediaType !== "image/webp"
  ) {
    return null;
  }

  return {
    data: match[2],
    mediaType: mediaType as AnthropicImageMediaType,
  };
}

function extractText(response: Message) {
  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

export async function POST(request: Request) {
  const supabase = await createClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }
  }

  const env = getAnthropicEnv();

  if (!env) {
    return NextResponse.json({
      insight: buildFallbackInsight(),
      configured: false,
    });
  }

  const payload = (await request.json()) as {
    consultationSummary?: string;
    imageDataUrl?: string;
    imageType?: string;
    quality?: QualityAnalysis;
  };

  if (!payload.imageDataUrl || !payload.imageType || !payload.quality) {
    return NextResponse.json(
      { error: "Dados insuficientes para analise." },
      { status: 400 },
    );
  }

  const image = parseDataUrl(payload.imageDataUrl);

  if (!image) {
    return NextResponse.json(
      { error: "Envie uma imagem JPEG, PNG, GIF ou WebP para analise com Claude." },
      { status: 400 },
    );
  }

  const client = new Anthropic({
    apiKey: env.apiKey,
  });

  const prompt = `
Voce e um assistente clinico de suporte para telemedicina.
Analise a imagem recebida e devolva exclusivamente JSON com as chaves:
findings, hypotheses, redFlags, suggestedQuestions, disclaimer.
Cada campo deve ser um array de strings, exceto disclaimer.
Seja conservador, destaque incerteza e nunca trate como diagnostico definitivo.
Tipo da imagem: ${payload.imageType}
Resumo da consulta: ${payload.consultationSummary || "Nao informado"}
Score de qualidade: ${payload.quality.score}/100
Detalhes: ${payload.quality.details.join(" | ")}
`;

  try {
    const response = await client.messages.create({
      max_tokens: 900,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: image.mediaType,
                data: image.data,
              },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
      model: env.model,
      stream: false,
    });

    const insight = parseInsightPayload(extractText(response));

    return NextResponse.json({
      configured: true,
      insight: insight || buildFallbackInsight(),
    });
  } catch {
    return NextResponse.json({
      configured: true,
      insight: buildFallbackInsight(),
    });
  }
}
