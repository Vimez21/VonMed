import type {
  ConsultationThread,
  DoctorSummary,
  ExperienceSnapshot,
  FollowUpTask,
  PlanSummary,
  RetentionCampaign,
  ViewerProfile,
} from "@/types/platform";
import type { AppRole } from "@/types/auth";

type DemoSnapshotOptions = {
  email?: string | null;
  fullName?: string | null;
  role?: AppRole;
  userId?: string | null;
};

const demoPlans: PlanSummary[] = [
  {
    billingInterval: "one_time",
    code: "single-consultation",
    description: "Consulta avulsa com revisão de imagem e chat por 7 dias.",
    features: [
      "1 consulta",
      "Análise de imagem",
      "Chat com equipe",
      "Resumo com IA",
    ],
    id: "plan-single-consultation",
    isActive: true,
    name: "Consulta Avulsa",
    priceCents: 14990,
  },
  {
    billingInterval: "monthly",
    code: "care-plus",
    description:
      "Plano mensal para acompanhamento longitudinal e follow-up ativo.",
    features: [
      "Consultas recorrentes",
      "Plano terapêutico",
      "Lembretes automáticos",
      "Prioridade de revisão",
    ],
    id: "plan-care-plus",
    isActive: true,
    name: "Care Plus",
    priceCents: 59990,
  },
];

const demoDoctors: DoctorSummary[] = [
  {
    bio: "Clínica geral com foco em teletriagem e qualidade de imagem clínica.",
    crm: "CRM-SP 123456",
    id: "doctor-record-1",
    specialty: "Clínica Geral",
    userId: "doctor-user-1",
    userName: "Dra. Helena Ramos",
  },
  {
    bio: "Atuação em dermatologia digital e acompanhamento crônico.",
    crm: "CRM-SP 654321",
    id: "doctor-record-2",
    specialty: "Dermatologia",
    userId: "doctor-user-2",
    userName: "Dr. Marcelo Nunes",
  },
];

function createViewer(options: DemoSnapshotOptions): ViewerProfile {
  return {
    activePlanId: "plan-care-plus",
    avatarUrl: null,
    email: options.email || "paciente@vonmed.com",
    fullName: options.fullName || "Paciente VonMed",
    id: options.userId || "viewer-demo-id",
    role: options.role || "patient",
    whatsapp: "+55 11 99999-0000",
  };
}

function createPatientRecord(viewer: ViewerProfile): ViewerProfile {
  if (viewer.role === "patient") {
    return viewer;
  }

  return {
    activePlanId: "plan-care-plus",
    avatarUrl: null,
    email: "paciente.demo@vonmed.com",
    fullName: "Larissa Costa",
    id: "patient-demo-id",
    role: "patient",
    whatsapp: "+55 11 98888-7777",
  };
}

function createConsultations(viewer: ViewerProfile): ConsultationThread[] {
  const patient = createPatientRecord(viewer);
  const doctor = demoDoctors[0];
  const consultationId = "consultation-demo-1";

  return [
    {
      chiefComplaint: "Vermelhidão ocular com ardor há 2 dias.",
      createdAt: "2026-04-04T12:10:00.000Z",
      doctor,
      followUpAt: "2026-04-07T15:00:00.000Z",
      id: consultationId,
      images: [
        {
          consultationId,
          createdAt: "2026-04-04T12:20:00.000Z",
          id: "image-demo-1",
          metadata: {
            framing: "central",
            source: "camera",
          },
          qualityScore: 82,
          storagePath: "consultations/consultation-demo-1/viewer-demo-id/eye-1.jpg",
          type: "eye",
          url: "https://images.unsplash.com/photo-1584036553518-36d23f7f31c4?auto=format&fit=crop&w=1200&q=80",
          userId: patient.id,
        },
      ],
      messages: [
        {
          body: "Olá! Consegue me contar se houve secreção ou sensibilidade à luz?",
          consultationId,
          createdAt: "2026-04-04T12:11:00.000Z",
          id: "message-demo-1",
          metadata: {},
          messageType: "text",
          senderId: doctor.userId,
          senderName: doctor.userName,
        },
        {
          body: "Sem secreção, mas está ardendo bastante desde ontem.",
          consultationId,
          createdAt: "2026-04-04T12:12:00.000Z",
          id: "message-demo-2",
          metadata: {},
          messageType: "text",
          senderId: patient.id,
          senderName: patient.fullName,
        },
        {
          body: "IA sinalizou boa nitidez da imagem e sugeriu investigação de conjuntivite irritativa.",
          consultationId,
          createdAt: "2026-04-04T12:21:00.000Z",
          id: "message-demo-3",
          metadata: {
            confidence: "support-only",
          },
          messageType: "ai",
          senderId: "vonmed-ai",
          senderName: "VonMed AI",
        },
      ],
      notes: "Paciente sem red flags sistêmicos. Orientado retorno se piora.",
      patient,
      plan: demoPlans[1],
      scheduledFor: "2026-04-04T12:00:00.000Z",
      source: "whatsapp",
      status: "in_review",
    },
  ];
}

function createFollowUpTasks(role: AppRole): FollowUpTask[] {
  if (role === "doctor") {
    return [
      {
        dueAt: "2026-04-05T18:00:00.000Z",
        id: "follow-up-doctor-1",
        label: "Revisar imagem ocular enviada há 24h",
        priority: "high",
        status: "pending",
      },
      {
        dueAt: "2026-04-06T13:00:00.000Z",
        id: "follow-up-doctor-2",
        label: "Publicar resumo no prontuário",
        priority: "medium",
        status: "scheduled",
      },
    ];
  }

  return [
    {
      dueAt: "2026-04-05T19:00:00.000Z",
      id: "follow-up-patient-1",
      label: "Responder checklist de evolução dos sintomas",
      priority: "medium",
      status: "scheduled",
    },
    {
      dueAt: "2026-04-07T15:00:00.000Z",
      id: "follow-up-patient-2",
      label: "Retorno de acompanhamento com a equipe médica",
      priority: "high",
      status: "pending",
    },
  ];
}

function createRetentionCampaigns(role: AppRole): RetentionCampaign[] {
  if (role === "doctor") {
    return [
      {
        channel: "whatsapp",
        copy: "Paciente sem resposta há 18h. Enviar lembrete de retorno com CTA para fotos atualizadas.",
        id: "campaign-doctor-1",
        title: "Reativação clínica",
        trigger: "Sem resposta após orientação inicial",
      },
    ];
  }

  return [
    {
      channel: "whatsapp",
      copy: "Queremos acompanhar sua evolução. Envie novas imagens se houver piora ou mudança de sintomas.",
      id: "campaign-patient-1",
      title: "Follow-up automatizado",
      trigger: "24 horas após a primeira avaliação",
    },
  ];
}

export function createDemoSnapshot(
  options: DemoSnapshotOptions = {},
): ExperienceSnapshot {
  const viewer = createViewer(options);
  const consultations = createConsultations(viewer);

  return {
    activeConsultation: consultations[0] || null,
    consultations,
    doctorRoster: demoDoctors,
    followUpTasks: createFollowUpTasks(viewer.role),
    plans: demoPlans,
    retentionCampaigns: createRetentionCampaigns(viewer.role),
    role: viewer.role,
    viewer,
  };
}
