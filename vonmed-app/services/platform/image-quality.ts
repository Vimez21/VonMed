"use client";

import * as tf from "@tensorflow/tfjs";

import type {
  ImageGuide,
  ImageType,
  QualityAnalysis,
  QualityBreakdown,
} from "@/types/platform";

const scoreWeights = {
  contrast: 0.15,
  framing: 0.15,
  lighting: 0.2,
  resolution: 0.1,
  sharpness: 0.3,
  typeSpecific: 0.1,
} as const;

export const imageTypeOptions: { label: string; value: ImageType }[] = [
  { label: "Pele", value: "skin" },
  { label: "Garganta", value: "throat" },
  { label: "Olho", value: "eye" },
  { label: "Edema", value: "edema" },
  { label: "Exame", value: "exam" },
  { label: "Outro", value: "other" },
];

export const imageGuides: Record<ImageType, ImageGuide> = {
  edema: {
    acceptsPdf: false,
    checklist: [
      "Mantenha o membro inteiro visível.",
      "Fotografe de frente e de perfil se possível.",
      "Evite sombras fortes na área inchada.",
    ],
    headline: "Mostre a região inchada e a área ao redor para comparação.",
    minHeight: 900,
    minWidth: 900,
    rulesHint: "Valorizamos enquadramento amplo e luz homogênea.",
  },
  exam: {
    acceptsPdf: true,
    checklist: [
      "Evite recortes do documento.",
      "Fotografe ou escaneie sem inclinação.",
      "Garanta boa nitidez nas bordas e no texto.",
    ],
    headline: "Centralize o exame e preserve bordas, texto e escala.",
    minHeight: 1200,
    minWidth: 900,
    rulesHint: "Exames exigem detecção de bordas, corte mínimo e pouca inclinação.",
  },
  eye: {
    acceptsPdf: false,
    checklist: [
      "Aproxime a câmera sem perder foco.",
      "Enquadre o olho ocupando boa parte da imagem.",
      "Use iluminação frontal difusa.",
    ],
    headline: "O olho deve ocupar boa parte da imagem com foco na área afetada.",
    minHeight: 900,
    minWidth: 900,
    rulesHint: "Olhos precisam de proporção mínima e nitidez acima da média.",
  },
  other: {
    acceptsPdf: true,
    checklist: [
      "Priorize iluminação neutra.",
      "Mantenha o achado centralizado.",
      "Se necessário, envie mais de uma imagem.",
    ],
    headline: "Centralize o achado e envie material complementar se houver dúvida.",
    minHeight: 900,
    minWidth: 900,
    rulesHint: "A regra específica é adaptativa e prioriza legibilidade geral.",
  },
  skin: {
    acceptsPdf: false,
    checklist: [
      "Envie uma foto próxima e outra mais aberta.",
      "Evite filtros ou flash estourado.",
      "Mostre cor real da pele e extensão da lesão.",
    ],
    headline: "Capture uma imagem detalhada e outra contextual da pele.",
    minHeight: 900,
    minWidth: 900,
    rulesHint: "Pele recebe bônus quando há múltiplas imagens complementares.",
  },
  throat: {
    acceptsPdf: false,
    checklist: [
      "Use a lanterna do celular ou boa luz branca.",
      "Mostre amígdalas e parede posterior.",
      "Evite movimento e desfoco.",
    ],
    headline: "Abra bem a boca e priorize iluminação e visibilidade da garganta.",
    minHeight: 900,
    minWidth: 900,
    rulesHint: "Garganta depende fortemente de iluminação e visibilidade interna.",
  },
};

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function classifyScore(score: number): QualityAnalysis["classification"] {
  if (score >= 85) {
    return "excellent";
  }

  if (score >= 70) {
    return "good";
  }

  if (score >= 50) {
    return "acceptable";
  }

  return "retry";
}

async function loadFilePreview(file: File) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Nao foi possivel carregar a imagem."));
      img.src = objectUrl;
    });

    return image;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function readImageData(file: File) {
  const image = await loadFilePreview(file);
  const maxDimension = 768;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Nao foi possivel preparar a analise da imagem.");
  }

  context.drawImage(image, 0, 0, width, height);
  return {
    height,
    imageData: context.getImageData(0, 0, width, height),
    originalHeight: image.height,
    originalWidth: image.width,
    width,
  };
}

function scoreLighting(luminanceMean: number) {
  return clampScore(100 - Math.abs(luminanceMean - 56) * 2.4);
}

function scoreContrast(contrastStd: number) {
  return clampScore(Math.min(100, contrastStd * 4.5));
}

function scoreSharpness(variance: number) {
  return clampScore(Math.min(100, variance * 14));
}

function scoreResolution(
  width: number,
  height: number,
  type: ImageType,
): number {
  const guide = imageGuides[type];
  const widthRatio = width / guide.minWidth;
  const heightRatio = height / guide.minHeight;
  const ratio = Math.min(widthRatio, heightRatio);

  return clampScore(Math.min(100, ratio * 100));
}

function scoreFraming(
  centerEnergy: number,
  totalEnergy: number,
  width: number,
  height: number,
) {
  const centerBias = totalEnergy > 0 ? centerEnergy / totalEnergy : 0;
  const aspectPenalty = Math.abs(width / height - 1) < 0.8 ? 0 : 8;
  return clampScore(centerBias * 160 - aspectPenalty);
}

function scoreSpecificRule(args: {
  centerEnergy: number;
  contrast: number;
  fileCount: number;
  height: number;
  lighting: number;
  type: ImageType;
  width: number;
}) {
  const occupiedRatio =
    Math.min(args.width, args.height) / Math.max(args.width, args.height);

  switch (args.type) {
    case "exam":
      return clampScore(
        args.centerEnergy * 120 + args.contrast * 0.3 + occupiedRatio * 25,
      );
    case "eye":
      return clampScore(occupiedRatio * 90 + args.centerEnergy * 70);
    case "throat":
      return clampScore(args.lighting * 0.65 + args.centerEnergy * 55);
    case "skin":
      return clampScore(72 + Math.min(20, (args.fileCount - 1) * 14));
    case "edema":
      return clampScore(args.centerEnergy * 90 + occupiedRatio * 35);
    default:
      return clampScore(args.centerEnergy * 80 + args.contrast * 0.2);
  }
}

function buildDetails(
  breakdown: QualityBreakdown,
  score: number,
  type: ImageType,
): string[] {
  const details = [
    `Nitidez ${breakdown.sharpness}/100`,
    `Luz ${breakdown.lighting}/100`,
    `Enquadramento ${breakdown.framing}/100`,
  ];

  if (breakdown.resolution < 65) {
    details.push("A resolução está abaixo do ideal para revisão clínica.");
  }

  if (type === "exam" && breakdown.typeSpecific < 70) {
    details.push("O exame pode estar inclinado ou com bordas cortadas.");
  }

  if (type === "skin" && score < 85) {
    details.push("Para pele, enviar imagens próximas e amplas costuma elevar a confiabilidade.");
  }

  if (type === "throat" && breakdown.lighting < 70) {
    details.push("A garganta pede iluminação frontal mais forte para boa visibilidade.");
  }

  return details;
}

export async function analyzeMedicalFile(options: {
  file: File;
  fileCount?: number;
  type: ImageType;
}): Promise<QualityAnalysis> {
  if (options.file.type === "application/pdf") {
    const resolution = clampScore(
      Math.min(100, Math.max(55, options.file.size / 55000)),
    );
    const breakdown: QualityBreakdown = {
      contrast: 82,
      framing: 90,
      lighting: 88,
      resolution,
      sharpness: 86,
      typeSpecific: options.type === "exam" ? 92 : 80,
    };
    const score = clampScore(
      breakdown.sharpness * scoreWeights.sharpness +
        breakdown.lighting * scoreWeights.lighting +
        breakdown.contrast * scoreWeights.contrast +
        breakdown.framing * scoreWeights.framing +
        breakdown.resolution * scoreWeights.resolution +
        breakdown.typeSpecific * scoreWeights.typeSpecific,
    );

    return {
      breakdown,
      classification: classifyScore(score),
      details: [
        "PDF preserva legibilidade melhor que foto quando o exame está completo.",
        "Confirme se todas as páginas relevantes foram anexadas.",
      ],
      score,
    };
  }

  const { imageData, originalHeight, originalWidth, width, height } =
    await readImageData(options.file);

  const grayscaleTensor = tf.tidy(() => {
    const pixels = tf.browser.fromPixels(imageData, 3).toFloat().div(255);
    return pixels.mean(2).expandDims(0).expandDims(-1) as tf.Tensor4D;
  }) as tf.Tensor4D;

  const laplacianKernel = tf.tensor4d(
    [0, 1, 0, 1, -4, 1, 0, 1, 0],
    [3, 3, 1, 1],
  );

  const edgeTensor = tf.conv2d(
    grayscaleTensor,
    laplacianKernel,
    1,
    "same",
  ) as tf.Tensor4D;
  const edgeVariance = (await tf.moments(edgeTensor).variance.data())[0];
  const luminanceMean = (await grayscaleTensor.mean().data())[0] * 100;
  const contrastStd =
    Math.sqrt((await tf.moments(grayscaleTensor).variance.data())[0]) * 100;

  const centerStartY = Math.floor(height * 0.25);
  const centerStartX = Math.floor(width * 0.25);
  const centerHeight = Math.max(1, Math.floor(height * 0.5));
  const centerWidth = Math.max(1, Math.floor(width * 0.5));
  const centerTensor = edgeTensor.slice(
    [0, centerStartY, centerStartX, 0],
    [1, centerHeight, centerWidth, 1],
  ) as tf.Tensor4D;
  const centerEnergy =
    (await centerTensor.abs().mean().data())[0] /
    ((await edgeTensor.abs().mean().data())[0] || 1);

  tf.dispose([grayscaleTensor, laplacianKernel, edgeTensor, centerTensor]);

  const lighting = scoreLighting(luminanceMean);
  const contrast = scoreContrast(contrastStd);
  const sharpness = scoreSharpness(edgeVariance);
  const resolution = scoreResolution(originalWidth, originalHeight, options.type);
  const framing = scoreFraming(centerEnergy, 1, width, height);
  const typeSpecific = scoreSpecificRule({
    centerEnergy,
    contrast,
    fileCount: options.fileCount || 1,
    height: originalHeight,
    lighting,
    type: options.type,
    width: originalWidth,
  });

  const breakdown: QualityBreakdown = {
    contrast,
    framing,
    lighting,
    resolution,
    sharpness,
    typeSpecific,
  };

  const score = clampScore(
    sharpness * scoreWeights.sharpness +
      lighting * scoreWeights.lighting +
      contrast * scoreWeights.contrast +
      framing * scoreWeights.framing +
      resolution * scoreWeights.resolution +
      typeSpecific * scoreWeights.typeSpecific,
  );

  return {
    breakdown,
    classification: classifyScore(score),
    details: buildDetails(breakdown, score, options.type),
    score,
  };
}
