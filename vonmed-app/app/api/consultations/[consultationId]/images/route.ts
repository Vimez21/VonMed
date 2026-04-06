import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { ImageType } from "@/types/platform";

type RouteContext = {
  params: Promise<{
    consultationId: string;
  }>;
};

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9.\-_]/g, "-").toLowerCase();
}

export async function POST(request: Request, context: RouteContext) {
  const { consultationId } = await context.params;
  const formData = await request.formData();
  const file = formData.get("file");
  const imageType = (formData.get("type") as ImageType | null) || "other";
  const qualityScore = Number(formData.get("qualityScore") || 0);
  const metadataRaw = formData.get("metadata");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Envie um arquivo valido." },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json({
      image: {
        consultationId,
        createdAt: new Date().toISOString(),
        id: crypto.randomUUID(),
        metadata: metadataRaw ? JSON.parse(String(metadataRaw)) : {},
        qualityScore,
        storagePath: `demo/${sanitizeFileName(file.name)}`,
        type: imageType,
        url: "",
        userId: "demo-user",
      },
      persisted: false,
    });
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const storagePath = `consultations/${consultationId}/${user.id}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const uploadResponse = await supabase.storage
    .from("consultation-images")
    .upload(storagePath, fileBytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadResponse.error) {
    return NextResponse.json(
      { error: uploadResponse.error.message },
      { status: 500 },
    );
  }

  const signedUrlResponse = await supabase.storage
    .from("consultation-images")
    .createSignedUrl(storagePath, 60 * 60 * 24 * 30);

  if (signedUrlResponse.error || !signedUrlResponse.data?.signedUrl) {
    return NextResponse.json(
      { error: "Nao foi possivel gerar a URL segura da imagem." },
      { status: 500 },
    );
  }

  const insertResponse = await supabase
    .from("images")
    .insert({
      consultation_id: consultationId,
      metadata: metadataRaw ? JSON.parse(String(metadataRaw)) : {},
      quality_score: qualityScore,
      storage_path: storagePath,
      type: imageType,
      url: signedUrlResponse.data.signedUrl,
      user_id: user.id,
    })
    .select("*")
    .single();

  if (insertResponse.error || !insertResponse.data) {
    return NextResponse.json(
      { error: insertResponse.error?.message || "Nao foi possivel registrar a imagem." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    image: {
      consultationId: insertResponse.data.consultation_id,
      createdAt: insertResponse.data.created_at,
      id: insertResponse.data.id,
      metadata: insertResponse.data.metadata,
      qualityScore: insertResponse.data.quality_score,
      storagePath: insertResponse.data.storage_path,
      type: insertResponse.data.type,
      url: insertResponse.data.url,
      userId: insertResponse.data.user_id,
    },
    persisted: true,
  });
}
