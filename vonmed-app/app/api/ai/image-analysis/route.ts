import OpenAI from "openai";
import { NextResponse } from "next/server";

import { getOpenAIEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AIInsight, QualityAnalysis } from "@/types/platform";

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

  const env = getOpenAIEnv();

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

  const client = new OpenAI({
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
    const response = await client.responses.create({
      model: env.visionModel,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: prompt,
            },
            {
              type: "input_image",
              detail: "auto",
              image_url: payload.imageDataUrl,
            },
          ],
        },
      ],
    });

    const insight = parseInsightPayload(response.output_text || "");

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
