import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

type RouteContext = {
  params: Promise<{
    consultationId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { consultationId } = await context.params;
  const payload = (await request.json()) as {
    body?: string;
    messageType?: "text" | "image" | "system" | "ai";
    metadata?: Json;
  };
  const body = payload.body?.trim();

  if (!body) {
    return NextResponse.json(
      { error: "A mensagem nao pode estar vazia." },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json({
      message: {
        body,
        consultationId,
        createdAt: new Date().toISOString(),
        id: crypto.randomUUID(),
        metadata: payload.metadata || {},
        messageType: payload.messageType || "text",
        senderId: "demo-user",
        senderName: "Modo demo",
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

  const [profileResponse, insertResponse] = await Promise.all([
    supabase.from("users").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("messages")
      .insert({
        body,
        consultation_id: consultationId,
        message_type: payload.messageType || "text",
        metadata: payload.metadata || {},
        sender_id: user.id,
      })
      .select("*")
      .single(),
  ]);

  if (insertResponse.error || !insertResponse.data) {
    return NextResponse.json(
      { error: insertResponse.error?.message || "Nao foi possivel salvar a mensagem." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    message: {
      body: insertResponse.data.body,
      consultationId: insertResponse.data.consultation_id,
      createdAt: insertResponse.data.created_at,
      id: insertResponse.data.id,
      metadata: insertResponse.data.metadata,
      messageType: insertResponse.data.message_type,
      senderId: insertResponse.data.sender_id,
      senderName:
        profileResponse.data?.full_name ||
        user.user_metadata.full_name ||
        user.email ||
        "Equipe VonMed",
    },
    persisted: true,
  });
}
