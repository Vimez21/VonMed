"use client";

import { useState } from "react";

import { insertRecordAction } from "@/app/dashboard/actions";
import { signOutAction } from "@/app/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { RealtimeChat } from "@/components/chat/realtime-chat";
import { ImageIntakeWorkbench } from "@/components/upload/image-intake-workbench";
import type { ExperienceSnapshot } from "@/types/platform";
import {
  formatBillingInterval,
  formatConsultationStatus,
  formatCurrencyBRL,
  formatDateTime,
  formatPriority,
  formatRelativeLabel,
  formatSource,
  formatTaskStatus,
} from "@/utils/format";

type DashboardViewProps = {
  snapshot: ExperienceSnapshot;
  variant: "doctor" | "patient";
};

type DashboardTab = "overview" | "chat" | "images" | "care";

const tabLabels: Record<DashboardTab, string> = {
  care: "Plano e acompanhamento",
  chat: "Chat",
  images: "Imagens e IA",
  overview: "Resumo",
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

function roleLabel(variant: DashboardViewProps["variant"]) {
  return variant === "doctor" ? "Area medica" : "Area do paciente";
}

export function DashboardView({ snapshot, variant }: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const activeConsultation = snapshot.activeConsultation;
  const participantNames = buildParticipantNames(snapshot);
  const isDoctor = variant === "doctor";

  const statusCards = [
    { label: "Consultas", value: String(snapshot.consultations.length) },
    { label: "Acompanhamentos", value: String(snapshot.followUpTasks.length) },
    {
      label: "Imagens",
      value: String(activeConsultation?.images.length || 0),
    },
  ];

  return (
    <main className="app-shell min-h-screen px-4 py-5 text-foreground sm:px-6 lg:px-8">
      <section className="glass-panel mx-auto min-h-[calc(100vh-2.5rem)] w-full max-w-7xl overflow-hidden rounded-[2rem] border border-border">
        <header className="border-b border-border px-5 py-5 sm:px-8">
          <div className="grid gap-5 lg:grid-cols-[5fr_3fr] lg:items-end">
            <div className="max-w-4xl">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                {roleLabel(variant)}
              </p>
              <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.03em] text-foreground sm:text-4xl">
                {isDoctor
                  ? `Painel clinico de ${snapshot.viewer.fullName}`
                  : `Acompanhamento de ${snapshot.viewer.fullName}`}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                {isDoctor
                  ? "Pacientes, conversa, imagens e acoes clinicas ficam separados por abas para reduzir ruido operacional."
                  : "Sua consulta, mensagens, imagens e plano ficam organizados por etapas claras, sem misturar ferramentas medicas."}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <form action={signOutAction}>
                <SubmitButton pendingText="Saindo...">
                  Encerrar sessao
                </SubmitButton>
              </form>
            </div>
          </div>

          <nav
            aria-label="Secoes do painel"
            className="mt-6 grid gap-2 rounded-[1.5rem] border border-border bg-[#001b2b]/80 p-2 sm:grid-cols-4"
          >
            {(Object.keys(tabLabels) as DashboardTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-[1.1rem] px-4 py-3 text-left text-sm font-semibold leading-5 transition ${
                  activeTab === tab
                    ? "bg-primary text-[#00273d]"
                    : "text-muted hover:bg-surface-strong hover:text-foreground"
                }`}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </nav>
        </header>

        <div className="grid gap-6 px-5 py-6 sm:px-8 xl:grid-cols-[3fr_5fr]">
          <aside className="space-y-5">
            <section className="rounded-[1.75rem] border border-border bg-[#001b2b]/82 p-5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                Consulta ativa
              </p>
              {activeConsultation ? (
                <div className="mt-4 space-y-4">
                  <h2 className="text-2xl font-semibold leading-tight text-foreground">
                    {activeConsultation.chiefComplaint}
                  </h2>
                  <dl className="grid gap-3 text-sm text-muted">
                    <div className="flex justify-between gap-4">
                      <dt>Origem</dt>
                      <dd className="font-semibold text-foreground">
                        {formatSource(activeConsultation.source)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Status</dt>
                      <dd className="font-semibold text-foreground">
                        {formatConsultationStatus(activeConsultation.status)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>{isDoctor ? "Paciente" : "Medico"}</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {isDoctor
                          ? activeConsultation.patient.fullName
                          : activeConsultation.doctor?.userName || "A definir"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Proximo retorno</dt>
                      <dd className="text-right font-semibold text-foreground">
                        {formatDateTime(activeConsultation.followUpAt)}
                      </dd>
                    </div>
                  </dl>

                  {isDoctor ? (
                    <form action={insertRecordAction}>
                      <input
                        type="hidden"
                        name="consultationId"
                        value={activeConsultation.id}
                      />
                      <button
                        type="submit"
                        className="w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-[#00273d] transition hover:bg-primary-strong"
                      >
                        Inserir no prontuario
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-muted">
                  Nenhuma consulta ativa no momento.
                </p>
              )}
            </section>

            <section className="rounded-[1.75rem] border border-border bg-surface p-5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                Indicadores
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3 xl:grid-cols-1">
                {statusCards.map((card) => (
                  <div
                    key={card.label}
                    className="rounded-[1.25rem] bg-surface-strong px-4 py-4"
                  >
                    <p className="text-xs leading-5 text-muted">{card.label}</p>
                    <p className="mt-2 text-2xl font-semibold text-foreground">
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </aside>

          <section className="min-w-0">
            {activeConsultation ? (
              <>
                {activeTab === "overview" ? (
                  <div className="space-y-5">
                    <section className="rounded-[1.75rem] border border-border bg-surface p-5 sm:p-6">
                      <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                        Resumo clinico
                      </p>
                      <h2 className="mt-3 text-2xl font-semibold leading-tight text-foreground">
                        {activeConsultation.chiefComplaint}
                      </h2>
                      <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
                        {activeConsultation.notes ||
                          "Sem notas adicionais ate o momento."}
                      </p>
                      <div className="mt-5 grid gap-3 md:grid-cols-[3fr_5fr]">
                        <div className="rounded-[1.25rem] bg-surface-strong p-4">
                          <p className="text-sm text-muted">Agendamento</p>
                          <p className="mt-2 font-semibold text-foreground">
                            {formatDateTime(activeConsultation.scheduledFor)}
                          </p>
                        </div>
                        <div className="rounded-[1.25rem] bg-surface-strong p-4">
                          <p className="text-sm text-muted">Proxima acao</p>
                          <p className="mt-2 font-semibold text-foreground">
                            {formatDateTime(activeConsultation.followUpAt)}
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                ) : null}

                {activeTab === "chat" ? (
                  <RealtimeChat
                    consultationId={activeConsultation.id}
                    initialMessages={activeConsultation.messages}
                    participantNames={participantNames}
                    viewerId={snapshot.viewer.id}
                  />
                ) : null}

                {activeTab === "images" ? (
                  <ImageIntakeWorkbench
                    consultationId={activeConsultation.id}
                    consultationSummary={activeConsultation.chiefComplaint}
                    initialImages={activeConsultation.images}
                  />
                ) : null}

                {activeTab === "care" ? (
                  <div className="grid gap-5 lg:grid-cols-[3fr_5fr]">
                    <section className="rounded-[1.75rem] border border-border bg-surface p-5">
                      <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                        Plano
                      </p>
                      <div className="mt-4 space-y-3">
                        {snapshot.plans.map((plan) => (
                          <article
                            key={plan.id}
                            className="rounded-[1.25rem] bg-surface-strong p-4"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="font-semibold text-foreground">
                                  {plan.name}
                                </p>
                                <p className="mt-2 text-sm leading-6 text-muted">
                                  {plan.description}
                                </p>
                              </div>
                              <span className="shrink-0 text-sm font-semibold text-primary">
                                {formatCurrencyBRL(plan.priceCents)}
                              </span>
                            </div>
                            <p className="mt-3 text-xs uppercase tracking-[0.12em] text-muted">
                              {formatBillingInterval(plan.billingInterval)}
                            </p>
                          </article>
                        ))}
                      </div>
                    </section>

                    <section className="rounded-[1.75rem] border border-border bg-surface p-5">
                      <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-primary">
                        Acompanhamento
                      </p>
                      <div className="mt-4 space-y-3">
                        {snapshot.followUpTasks.map((task) => (
                          <article
                            key={task.id}
                            className="rounded-[1.25rem] bg-surface-strong p-4"
                          >
                            <div className="grid gap-3 md:grid-cols-[5fr_3fr] md:items-start">
                              <p className="font-medium leading-6 text-foreground">
                                {task.label}
                              </p>
                              <span className="rounded-full bg-accent px-3 py-1 text-center text-xs font-semibold text-primary">
                                {formatRelativeLabel(task.dueAt)}
                              </span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2 text-sm">
                              <span className="rounded-full bg-accent px-3 py-1 text-primary">
                                Prioridade {formatPriority(task.priority)}
                              </span>
                              <span className="rounded-full bg-[#001b2b] px-3 py-1 text-muted">
                                {formatTaskStatus(task.status)}
                              </span>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  </div>
                ) : null}
              </>
            ) : (
              <section className="rounded-[1.75rem] border border-dashed border-border bg-surface px-5 py-14 text-center">
                <p className="text-2xl font-semibold text-foreground">
                  Sem consulta ativa
                </p>
                <p className="mt-3 text-sm leading-6 text-muted">
                  Assim que uma nova triagem for criada, as abas de resumo, chat,
                  imagens e acompanhamento ficam disponiveis aqui.
                </p>
              </section>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
