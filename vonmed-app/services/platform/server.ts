import type { User } from "@supabase/supabase-js";

import { getAuthState } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type {
  ChatMessage,
  ConsultationThread,
  DoctorSummary,
  ExperienceSnapshot,
  MedicalImageAsset,
  PlanSummary,
  ViewerProfile,
} from "@/types/platform";
import type { AppRole } from "@/types/auth";
import { createDemoSnapshot } from "@/services/platform/demo-data";

function inferRoleFromUser(user: User | null): AppRole {
  const metadataRole = user?.user_metadata.role;

  if (
    metadataRole === "doctor" ||
    metadataRole === "patient" ||
    metadataRole === "admin"
  ) {
    return metadataRole;
  }

  return user?.email?.includes("doctor") ? "doctor" : "patient";
}

function toPlanSummary(
  row: Database["public"]["Tables"]["plans"]["Row"],
): PlanSummary {
  return {
    billingInterval: row.billing_interval,
    code: row.code,
    description: row.description,
    features: Array.isArray(row.features)
      ? row.features.filter((item): item is string => typeof item === "string")
      : [],
    id: row.id,
    isActive: row.is_active,
    name: row.name,
    priceCents: row.price_cents,
  };
}

function toViewerProfile(
  row: Database["public"]["Tables"]["users"]["Row"],
): ViewerProfile {
  return {
    activePlanId: row.active_plan_id,
    avatarUrl: row.avatar_url,
    email: row.email,
    fullName: row.full_name,
    id: row.id,
    role: row.role,
    whatsapp: row.whatsapp,
  };
}

function toDoctorSummary(
  row: Database["public"]["Tables"]["doctors"]["Row"],
  user: Database["public"]["Tables"]["users"]["Row"] | undefined,
): DoctorSummary {
  return {
    bio: row.bio,
    crm: row.crm,
    id: row.id,
    specialty: row.specialty,
    userId: row.user_id,
    userName: user?.full_name || "Médico VonMed",
  };
}

function toChatMessage(
  row: Database["public"]["Tables"]["messages"]["Row"],
  usersMap: Map<string, ViewerProfile>,
): ChatMessage {
  return {
    body: row.body,
    consultationId: row.consultation_id,
    createdAt: row.created_at,
    id: row.id,
    metadata: row.metadata,
    messageType: row.message_type,
    senderId: row.sender_id,
    senderName: usersMap.get(row.sender_id)?.fullName || "Equipe VonMed",
  };
}

function toImageAsset(
  row: Database["public"]["Tables"]["images"]["Row"],
): MedicalImageAsset {
  return {
    consultationId: row.consultation_id,
    createdAt: row.created_at,
    id: row.id,
    metadata: row.metadata,
    qualityScore: row.quality_score,
    storagePath: row.storage_path,
    type: row.type,
    url: row.url,
    userId: row.user_id,
  };
}

export async function getViewerExperience(): Promise<ExperienceSnapshot> {
  const authState = await getAuthState();
  const inferredRole = inferRoleFromUser(authState.user);
  const fallback = createDemoSnapshot({
    email: authState.user?.email,
    fullName:
      typeof authState.user?.user_metadata.full_name === "string"
        ? authState.user.user_metadata.full_name
        : null,
    role: inferredRole,
    userId: authState.user?.id,
  });

  if (!authState.user) {
    return fallback;
  }

  const supabase = await createClient();

  if (!supabase) {
    return fallback;
  }

  const [
    profileResponse,
    plansResponse,
    doctorsResponse,
    consultationsResponse,
  ] = await Promise.all([
    supabase.from("users").select("*").eq("id", authState.user.id).maybeSingle(),
    supabase.from("plans").select("*").order("price_cents", { ascending: true }),
    supabase.from("doctors").select("*").order("created_at", { ascending: true }),
    inferredRole === "doctor"
      ? supabase
          .from("consultations")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(12)
      : supabase
          .from("consultations")
          .select("*")
          .eq("patient_id", authState.user.id)
          .order("created_at", { ascending: false })
          .limit(12),
  ]);

  const profile = profileResponse.data
    ? toViewerProfile(profileResponse.data)
    : fallback.viewer;
  const plans = (plansResponse.data || []).map(toPlanSummary);
  const consultationRows = consultationsResponse.data || [];
  const doctorRows = doctorsResponse.data || [];

  if (!consultationRows.length) {
    return {
      ...fallback,
      plans: plans.length ? plans : fallback.plans,
      role: profile.role,
      viewer: profile,
    };
  }

  const consultationIds = consultationRows.map((consultation) => consultation.id);
  const patientIds = Array.from(
    new Set(consultationRows.map((consultation) => consultation.patient_id)),
  );
  const doctorIds = Array.from(
    new Set(
      consultationRows
        .map((consultation) => consultation.doctor_id)
        .filter((value): value is string => Boolean(value)),
    ),
  );

  const relevantDoctorRows = doctorRows.filter((doctor) =>
    doctorIds.includes(doctor.id),
  );
  const relatedUserIds = Array.from(
    new Set([
      ...patientIds,
      ...relevantDoctorRows.map((doctor) => doctor.user_id),
      authState.user.id,
    ]),
  );

  const [usersResponse, messagesResponse, imagesResponse] = await Promise.all([
    supabase.from("users").select("*").in("id", relatedUserIds),
    supabase
      .from("messages")
      .select("*")
      .in("consultation_id", consultationIds)
      .order("created_at", { ascending: true }),
    supabase
      .from("images")
      .select("*")
      .in("consultation_id", consultationIds)
      .order("created_at", { ascending: false }),
  ]);

  const usersMap = new Map(
    (usersResponse.data || []).map((row) => [row.id, toViewerProfile(row)]),
  );
  const doctorsMap = new Map(
    relevantDoctorRows.map((row) => [
      row.id,
      toDoctorSummary(row, usersResponse.data?.find((user) => user.id === row.user_id)),
    ]),
  );
  const plansMap = new Map(plans.map((plan) => [plan.id, plan]));

  const messagesByConsultation = new Map<string, ChatMessage[]>();
  (messagesResponse.data || []).forEach((row) => {
    const list = messagesByConsultation.get(row.consultation_id) || [];
    list.push(toChatMessage(row, usersMap));
    messagesByConsultation.set(row.consultation_id, list);
  });

  const imagesByConsultation = new Map<string, MedicalImageAsset[]>();
  (imagesResponse.data || []).forEach((row) => {
    const list = imagesByConsultation.get(row.consultation_id) || [];
    list.push(toImageAsset(row));
    imagesByConsultation.set(row.consultation_id, list);
  });

  const consultations: ConsultationThread[] = consultationRows.map((row) => ({
    chiefComplaint: row.chief_complaint,
    createdAt: row.created_at,
    doctor: row.doctor_id ? doctorsMap.get(row.doctor_id) || null : null,
    followUpAt: row.follow_up_at,
    id: row.id,
    images: imagesByConsultation.get(row.id) || [],
    messages: messagesByConsultation.get(row.id) || [],
    notes: row.notes,
    patient: usersMap.get(row.patient_id) || fallback.consultations[0].patient,
    plan: row.plan_id ? plansMap.get(row.plan_id) || null : null,
    scheduledFor: row.scheduled_for,
    source: row.source,
    status: row.status,
  }));

  return {
    activeConsultation: consultations[0] || null,
    consultations,
    doctorRoster: doctorRows.map((row) =>
      toDoctorSummary(row, usersResponse.data?.find((user) => user.id === row.user_id)),
    ),
    followUpTasks: fallback.followUpTasks,
    plans: plans.length ? plans : fallback.plans,
    retentionCampaigns: fallback.retentionCampaigns,
    role: profile.role,
    viewer: profile,
  };
}
