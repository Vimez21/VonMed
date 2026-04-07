"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";

import {
  analyzeMedicalFile,
  imageGuides,
  imageTypeOptions,
} from "@/services/platform/image-quality";
import type {
  AIInsight,
  ImageType,
  MedicalImageAsset,
  QualityAnalysis,
} from "@/types/platform";
import { formatImageType } from "@/utils/format";

type DraftAsset = {
  analysis: QualityAnalysis | null;
  file: File;
  previewUrl: string;
};

type ImageIntakeWorkbenchProps = {
  consultationId: string;
  consultationSummary: string;
  initialImages: MedicalImageAsset[];
};

function toDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Nao foi possivel ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

function qualityBadge(classification: QualityAnalysis["classification"]) {
  switch (classification) {
    case "excellent":
      return "Excelente";
    case "good":
      return "Boa";
    case "acceptable":
      return "Aceitavel";
    default:
      return "Refazer";
  }
}

export function ImageIntakeWorkbench({
  consultationId,
  consultationSummary,
  initialImages,
}: ImageIntakeWorkbenchProps) {
  const [selectedType, setSelectedType] = useState<ImageType>("eye");
  const [draftAssets, setDraftAssets] = useState<DraftAsset[]>([]);
  const [storedImages, setStoredImages] = useState(initialImages);
  const [insight, setInsight] = useState<AIInsight | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isUploading, startUploadTransition] = useTransition();
  const [isAnalyzingAI, startAITransition] = useTransition();

  useEffect(() => {
    setStoredImages(initialImages);
  }, [initialImages]);

  useEffect(() => {
    return () => {
      draftAssets.forEach((asset) => URL.revokeObjectURL(asset.previewUrl));
    };
  }, [draftAssets]);

  const guide = imageGuides[selectedType];
  const primaryAsset = draftAssets[0];
  const canRequestAI = Boolean(primaryAsset?.analysis && primaryAsset.file);

  async function handleFilesChange(event: React.ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(event.target.files || []);

    if (!fileList.length) {
      return;
    }

    setFeedback(null);
    const nextDrafts = await Promise.all(
      fileList.map(async (file) => ({
        analysis: await analyzeMedicalFile({
          file,
          fileCount: fileList.length,
          type: selectedType,
        }),
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    );

    setDraftAssets(nextDrafts);
  }

  function handleUpload() {
    if (!draftAssets.length) {
      return;
    }

    setFeedback(null);

    startUploadTransition(async () => {
      const uploadedImages: MedicalImageAsset[] = [];

      for (const draft of draftAssets) {
        const formData = new FormData();
        formData.append("file", draft.file);
        formData.append("type", selectedType);
        formData.append("qualityScore", String(draft.analysis?.score || 0));
        formData.append(
          "metadata",
          JSON.stringify({
            breakdown: draft.analysis?.breakdown,
            classification: draft.analysis?.classification,
            source:
              draft.file.type === "application/pdf" ? "pdf" : "camera-gallery",
          }),
        );

        const response = await fetch(
          `/api/consultations/${consultationId}/images`,
          {
            body: formData,
            method: "POST",
          },
        );

        const payload = (await response.json()) as {
          error?: string;
          image?: MedicalImageAsset;
        };

        if (!response.ok || !payload.image) {
          setFeedback(payload.error || "Nao foi possivel enviar a imagem.");
          return;
        }

        uploadedImages.push(payload.image);
      }

      setStoredImages((current) => [...uploadedImages, ...current]);
      setDraftAssets([]);
      setFeedback("Upload realizado com sucesso.");
    });
  }

  function handleAIRequest() {
    if (!primaryAsset?.analysis) {
      return;
    }

    setFeedback(null);

    startAITransition(async () => {
      const imageDataUrl = await toDataUrl(primaryAsset.file);
      const response = await fetch("/api/ai/image-analysis", {
        body: JSON.stringify({
          consultationSummary,
          imageDataUrl,
          imageType: selectedType,
          quality: primaryAsset.analysis,
        }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      const payload = (await response.json()) as {
        error?: string;
        insight?: AIInsight;
      };

      if (!response.ok || !payload.insight) {
        setFeedback(payload.error || "Nao foi possivel gerar o suporte de IA.");
        return;
      }

      setInsight(payload.insight);
    });
  }

  const scoreCards = useMemo(() => {
    if (!primaryAsset?.analysis) {
      return [];
    }

    return [
      ["Nitidez", primaryAsset.analysis.breakdown.sharpness],
      ["Luz", primaryAsset.analysis.breakdown.lighting],
      ["Contraste", primaryAsset.analysis.breakdown.contrast],
      ["Enquadramento", primaryAsset.analysis.breakdown.framing],
      ["Resolucao", primaryAsset.analysis.breakdown.resolution],
      ["Regra", primaryAsset.analysis.breakdown.typeSpecific],
    ] as const;
  }, [primaryAsset]);

  return (
    <section className="rounded-[1.75rem] border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
            Envio de imagem
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">
            Qual tipo de imagem voce vai enviar?
          </h3>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
          {storedImages.length} item(ns) no historico
        </span>
      </div>

      <div className="grid gap-5 px-5 py-5 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="space-y-5">
          <div className="rounded-[1.5rem] border border-border bg-surface-strong p-4">
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-foreground">
                Tipo de imagem
              </span>
              <select
                value={selectedType}
                onChange={(event) =>
                  setSelectedType(event.target.value as ImageType)
                }
                className="w-full rounded-2xl border border-border bg-[#001b2b] px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
              >
                {imageTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-4 text-sm leading-7 text-muted">{guide.headline}</p>
            <ul className="mt-4 space-y-2 text-sm text-foreground">
              {guide.checklist.map((item) => (
                <li
                  key={item}
                  className="rounded-2xl border border-border bg-[#001b2b] px-4 py-3"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-6 text-muted">
              {guide.rulesHint}
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-dashed border-border bg-surface-strong p-4">
            <label className="flex cursor-pointer flex-col gap-3">
              <span className="text-sm font-semibold text-foreground">
                Upload por camera, galeria ou PDF
              </span>
              <input
                type="file"
                accept={guide.acceptsPdf ? "image/*,application/pdf" : "image/*"}
                capture="environment"
                multiple
                onChange={handleFilesChange}
                className="block text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
              <span className="text-xs leading-6 text-muted">
                Use multiplas imagens para pele quando quiser melhorar contexto e score.
              </span>
            </label>
          </div>
        </aside>

        <div className="space-y-5">
          {primaryAsset ? (
            <div className="rounded-[1.5rem] border border-border bg-surface-strong p-4">
              <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
                <div className="overflow-hidden rounded-[1.25rem] border border-border bg-black/5">
                  {primaryAsset.file.type === "application/pdf" ? (
                    <iframe
                      src={primaryAsset.previewUrl}
                      className="h-72 w-full bg-[#f8fbfd]"
                      title="Pre-visualizacao do PDF"
                    />
                  ) : (
                    <Image
                      src={primaryAsset.previewUrl}
                      alt="Preview clinico"
                      className="h-72 w-full object-cover"
                      height={288}
                      unoptimized
                      width={480}
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="rounded-[1.25rem] bg-[#001b2b] p-4 text-white">
                    <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                      Score real
                    </p>
                    <p className="mt-3 text-3xl font-semibold">
                      Qualidade da imagem: {primaryAsset.analysis?.score || 0}/100
                    </p>
                    <p className="mt-2 text-sm text-white/78">
                      Classificacao:{" "}
                      {primaryAsset.analysis
                        ? qualityBadge(primaryAsset.analysis.classification)
                        : "Aguardando"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {scoreCards.map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-border bg-[#001b2b] px-4 py-3"
                      >
                        <p className="text-xs uppercase tracking-[0.18em] text-muted">
                          {label}
                        </p>
                        <p className="mt-2 text-xl font-semibold text-foreground">
                          {value}/100
                        </p>
                      </div>
                    ))}
                  </div>

                  <ul className="space-y-2 text-sm leading-7 text-muted">
                    {(primaryAsset.analysis?.details || []).map((detail) => (
                      <li key={detail} className="rounded-2xl bg-[#001b2b] px-4 py-3">
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-[#00273d] transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isUploading ? "Enviando..." : "Enviar para o prontuario visual"}
                </button>
                <button
                  type="button"
                  onClick={handleAIRequest}
                  disabled={!canRequestAI || isAnalyzingAI}
                  className="rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isAnalyzingAI ? "Analisando..." : "Gerar apoio diagnostico com IA"}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-border bg-surface-strong px-5 py-10 text-center">
              <p className="text-lg font-semibold text-foreground">
                Selecione uma imagem para iniciar o score.
              </p>
              <p className="mt-3 text-sm leading-7 text-muted">
                O sistema calcula nitidez, iluminacao, contraste,
                enquadramento, resolucao e a regra especifica do tipo.
              </p>
            </div>
          )}

          {insight ? (
            <div className="rounded-[1.5rem] border border-border bg-surface p-5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                IA de suporte
              </p>
              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Achados</h4>
                  {insight.findings.map((item) => (
                    <p key={item} className="rounded-2xl bg-surface-strong px-4 py-3 text-sm leading-7 text-muted">
                      {item}
                    </p>
                  ))}
                </div>
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Hipoteses</h4>
                  {insight.hypotheses.map((item) => (
                    <p key={item} className="rounded-2xl bg-surface-strong px-4 py-3 text-sm leading-7 text-muted">
                      {item}
                    </p>
                  ))}
                </div>
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Red flags</h4>
                  {insight.redFlags.map((item) => (
                    <p key={item} className="rounded-2xl bg-surface-strong px-4 py-3 text-sm leading-7 text-muted">
                      {item}
                    </p>
                  ))}
                </div>
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Perguntas sugeridas</h4>
                  {insight.suggestedQuestions.map((item) => (
                    <p key={item} className="rounded-2xl bg-surface-strong px-4 py-3 text-sm leading-7 text-muted">
                      {item}
                    </p>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-xs leading-6 text-muted">
                {insight.disclaimer}
              </p>
            </div>
          ) : null}

          {feedback ? <p className="text-sm text-primary">{feedback}</p> : null}

          {storedImages.length ? (
            <div className="rounded-[1.5rem] border border-border bg-surface-strong p-4">
              <p className="text-sm font-semibold text-foreground">
                Historico de imagens anexadas
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {storedImages.map((image) => (
                  <article
                    key={image.id}
                    className="rounded-2xl border border-border bg-[#001b2b] p-4"
                  >
                    <p className="text-xs uppercase tracking-[0.18em] text-muted">
                      {formatImageType(image.type)}
                    </p>
                    <p className="mt-2 text-lg font-semibold text-foreground">
                      {image.qualityScore}/100
                    </p>
                    <p className="mt-2 text-sm text-muted">
                      {image.url ? "Arquivo seguro armazenado" : "Item em modo demo"}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
