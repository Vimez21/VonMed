import type { Database, Json } from "@/types/database";
import type { AppRole } from "@/types/auth";

export type BillingInterval = Database["public"]["Enums"]["billing_interval"];
export type ConsultationStatus =
  Database["public"]["Enums"]["consultation_status"];
export type ImageType = Database["public"]["Enums"]["image_type"];
export type MessageType = Database["public"]["Enums"]["message_type"];

export type ViewerProfile = {
  activePlanId: string | null;
  avatarUrl: string | null;
  email: string;
  fullName: string;
  id: string;
  role: AppRole;
  whatsapp: string | null;
};

export type DoctorSummary = {
  bio: string | null;
  crm: string;
  id: string;
  specialty: string;
  userId: string;
  userName: string;
};

export type PlanSummary = {
  billingInterval: BillingInterval;
  code: string;
  description: string;
  features: string[];
  id: string;
  isActive: boolean;
  name: string;
  priceCents: number;
};

export type ChatMessage = {
  body: string;
  consultationId: string;
  createdAt: string;
  id: string;
  metadata: Json;
  messageType: MessageType;
  senderId: string;
  senderName: string;
};

export type MedicalImageAsset = {
  consultationId: string;
  createdAt: string;
  id: string;
  metadata: Json;
  qualityScore: number;
  storagePath: string;
  type: ImageType;
  url: string;
  userId: string;
};

export type ConsultationThread = {
  chiefComplaint: string;
  createdAt: string;
  doctor: DoctorSummary | null;
  followUpAt: string | null;
  id: string;
  images: MedicalImageAsset[];
  messages: ChatMessage[];
  notes: string | null;
  patient: ViewerProfile;
  plan: PlanSummary | null;
  scheduledFor: string | null;
  source: string;
  status: ConsultationStatus;
};

export type FollowUpTask = {
  dueAt: string;
  id: string;
  label: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "scheduled" | "done";
};

export type RetentionCampaign = {
  channel: "whatsapp" | "email" | "push";
  copy: string;
  id: string;
  title: string;
  trigger: string;
};

export type QualityBreakdown = {
  contrast: number;
  framing: number;
  lighting: number;
  resolution: number;
  sharpness: number;
  typeSpecific: number;
};

export type QualityAnalysis = {
  breakdown: QualityBreakdown;
  classification: "excellent" | "good" | "acceptable" | "retry";
  details: string[];
  score: number;
};

export type ImageGuide = {
  acceptsPdf: boolean;
  checklist: string[];
  headline: string;
  minHeight: number;
  minWidth: number;
  rulesHint: string;
};

export type AIInsight = {
  findings: string[];
  hypotheses: string[];
  redFlags: string[];
  suggestedQuestions: string[];
  disclaimer: string;
};

export type ExperienceSnapshot = {
  activeConsultation: ConsultationThread | null;
  consultations: ConsultationThread[];
  doctorRoster: DoctorSummary[];
  plans: PlanSummary[];
  retentionCampaigns: RetentionCampaign[];
  role: AppRole;
  viewer: ViewerProfile;
  followUpTasks: FollowUpTask[];
};
