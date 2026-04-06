import Link from "next/link";

import { insertRecordAction } from "@/app/dashboard/actions";
import { signOutAction } from "@/app/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { RealtimeChat } from "@/components/chat/realtime-chat";
import { ImageIntakeWorkbench } from "@/components/upload/image-intake-workbench";
import type { ExperienceSnapshot } from "@/types/platform";
import {
  formatCurrencyBRL,
  formatDateTime,
  formatRelativeLabel,
} from "@/utils/format";

type DashboardViewProps = {
  snapshot: ExperienceSnapshot;
  variant: "doctor" | "patient";
};

function buildParticipantNames(snapshot: ExperienceSnapshot) {
  const entries: Record<string, string> = {
    [snapshot.viewer.id]: snapshot.viewer.fullName,
  };

  snapshot.consultations.forEach((consultation) => {
    entries[consultation.patient.id] = consultation.patient.fullName;

    if (consultation.doctor) {
      entries[consultation.doctor.userId] = consultation.doctor.userName;
    }
  });

  return entries;
}

export function DashboardView({ snapshot, variant }: DashboardViewProps) {
  const activeConsultation = snapshot.activeConsultation;
  const participantNames = buildParticipantNames(snapshot);
  const statusCards = [
    { label: "Consultas", value: String(snapshot.consultations.length) },
    { label: "Follow-ups", value: String(snapshot.followUpTasks.length) },
    {
      label: "Planos ativos",
      value: String(snapshot.plans.filter((plan) => plan.isActive).length),
    },
  ];

  return (
    <main className="app-shell min-h-screen px-5 py-6 sm:px-8 lg:px-10">
      <section className="glass-panel mx-auto flex w-full max-w-7xl flex-col overflow-hidden rounded-[2rem] border border-border">
        <header className="border-b border-border px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
                {variant === "doctor"
                  ? "Dashboard medico"
                  : "Dashboard do paciente"}
              </p>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {variant === "doctor"
                    ? `Ola, ${snapshot.viewer.fullName}`
                    : `Acompanhamento clinico de ${snapshot.viewer.fullName}`}
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-muted sm:text-base">
                  {variant === "doctor"
                    ? "Gerencie pacientes, chat, imagens, IA e follow-up a partir de uma unica central de operacoes."
                    : "Acompanhe sua consulta, envie imagens, converse com a equipe e visualize seus planos e proximos passos."}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={
                  variant === "doctor"
                    ? "/dashboard/patient"
                    : "/dashboard/doctor"
                }
                className="rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
              >
                {variant === "doctor"
                  ? "Ver visao do paciente"
                  : "Ver visao medica"}
              </Link>
              <form action={signOutAction}>
                <SubmitButton pendingText="Saindo...">
                  Encerrar sessao
                </SubmitButton>
              </form>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {statusCards.map((card) => (
              <article
                key={card.label}
                className="rounded-[1.5rem] border border-border bg-surface px-5 py-4"
              >
                <p className="text-sm font-medium text-muted">{card.label}</p>
                <p className="mt-3 text-3xl font-semibold text-foreground">
                  {card.value}
                </p>
              </article>
            ))}
          </div>
        </header>

        <div className="grid gap-5 px-6 py-6 sm:px-8 xl:grid-cols-[0.72fr_1.28fr]">
          <aside className="space-y-5">
            <section className="rounded-[1.75rem] bg-[#11261d] p-5 text-white shadow-[0_24px_90px_rgba(17,38,29,0.22)]">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-200">
                Consulta ativa
              </p>
              {activeConsultation ? (
                <>
                  <h2 className="mt-3 text-2xl font-semibold">
                    {activeConsultation.chiefComplaint}
                  </h2>
                  <div className="mt-5 space-y-3 text-sm text-white/78">
                    <p>Origem do funil: {activeConsultation.source}</p>
                    <p>Status: {activeConsultation.status}</p>
                    <p>
                      {variant === "doctor"
                        ? `Paciente: ${activeConsultation.patient.fullName}`
                        : `Medico: ${activeConsultation.doctor?.userName || "A definir"}`}
                    </p>
                    <p>
                      Proximo follow-up:{" "}
                      {formatDateTime(activeConsultation.followUpAt)}
                    </p>
                  </div>
                  {variant === "doctor" ? (
                    <form action={insertRecordAction} className="mt-5">
                      <input
                        type="hidden"
                        name="consultationId"
                        value={activeConsultation.id}
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#11261d] transition hover:bg-emerald-50"
                      >
                        Inserir no prontuario
                      </button>
                    </form>
                  ) : null}
                </>
              ) : (
                <p className="mt-3 text-sm text-white/78">
                  Nenhuma consulta ativa no momento.
                </p>
              )}
            </section>

            <section className="rounded-[1.5rem] border border-border bg-surface p-5">
              <p className="text-sm font-semibold text-foreground">
                Monetizacao e planos
              </p>
              <div className="mt-4 space-y-3">
                {snapshot.plans.map((plan) => (
                  <article
                    key={plan.id}
                    className="rounded-2xl border border-border bg-surface-strong px-4 py-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-foreground">{plan.name}</p>
                        <p className="mt-1 text-sm text-muted">
                          {plan.description}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        {formatCurrencyBRL(plan.priceCents)}
                      </span>
                    </div>
                    <p className="mt-3 text-xs uppercase tracking-[0.18em] text-muted">
                      {plan.billingInterval === "monthly" ? "Mensal" : "Avulso"}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-border bg-surface p-5">
              <p className="text-sm font-semibold text-foreground">
                Retencao e follow-up
              </p>
              <div className="mt-4 space-y-3">
                {snapshot.followUpTasks.map((task) => (
                  <article
                    key={task.id}
                    className="rounded-2xl border border-border bg-surface-strong px-4 py-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="font-medium text-foreground">{task.label}</p>
                      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                        {formatRelativeLabel(task.dueAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      Prioridade {task.priority} | {task.status}
                    </p>
                  </article>
                ))}
                {snapshot.retentionCampaigns.map((campaign) => (
                  <article
                    key={campaign.id}
                    className="rounded-2xl border border-border bg-white px-4 py-4"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {campaign.title}
                    </p>
                    <p className="mt-2 text-sm text-muted">{campaign.copy}</p>
                    <p className="mt-3 text-xs uppercase tracking-[0.18em] text-primary">
                      {campaign.channel} | {campaign.trigger}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </aside>

          <div className="space-y-5">
            {activeConsultation ? (
              <>
                <section className="rounded-[1.75rem] border border-border bg-surface p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                        Consulta selecionada
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold text-foreground">
                        {activeConsultation.chiefComplaint}
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-muted">
                        {activeConsultation.notes ||
                          "Sem notas adicionais ate o momento."}
                      </p>
                    </div>
                    <div className="rounded-[1.5rem] bg-surface-strong px-4 py-4 text-sm text-muted">
                      <p>
                        Agendada: {formatDateTime(activeConsultation.scheduledFor)}
                      </p>
                      <p className="mt-2">
                        Imagens anexadas: {activeConsultation.images.length}
                      </p>
                      <p className="mt-2">
                        Mensagens: {activeConsultation.messages.length}
                      </p>
                    </div>
                  </div>
                </section>

                <RealtimeChat
                  consultationId={activeConsultation.id}
                  initialMessages={activeConsultation.messages}
                  participantNames={participantNames}
                  viewerId={snapshot.viewer.id}
                />

                <ImageIntakeWorkbench
                  consultationId={activeConsultation.id}
                  consultationSummary={activeConsultation.chiefComplaint}
                  initialImages={activeConsultation.images}
                />
              </>
            ) : (
              <section className="rounded-[1.75rem] border border-dashed border-border bg-surface-strong px-5 py-14 text-center">
                <p className="text-2xl font-semibold text-foreground">
                  Sem consulta ativa
                </p>
                <p className="mt-3 text-sm leading-7 text-muted">
                  Assim que uma nova triagem for criada, o chat, o intake de
                  imagens, o score de qualidade e a IA ficam disponiveis aqui.
                </p>
              </section>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
