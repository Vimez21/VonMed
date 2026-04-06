"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function insertRecordAction(formData: FormData) {
  const consultationId = String(formData.get("consultationId") || "").trim();

  if (!consultationId) {
    redirect("/dashboard/doctor");
  }

  const supabase = await createClient();

  if (!supabase) {
    redirect("/dashboard/doctor");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?error=auth-required");
  }

  await supabase.from("messages").insert({
    body: "Resumo clinico inserido no prontuario para continuidade do cuidado.",
    consultation_id: consultationId,
    message_type: "system",
    metadata: {
      origin: "dashboard",
      target: "medical-record",
    },
    sender_id: user.id,
  });

  redirect("/dashboard/doctor");
}
