export function formatCurrencyBRL(valueInCents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valueInCents / 100);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Sem data definida";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatRelativeLabel(dateIso: string | null | undefined) {
  if (!dateIso) {
    return "Sem prazo";
  }

  const diffMs = new Date(dateIso).getTime() - Date.now();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));

  if (diffHours < 0) {
    return "Atrasado";
  }

  if (diffHours < 24) {
    return `Em ${diffHours}h`;
  }

  const diffDays = Math.round(diffHours / 24);
  return `Em ${diffDays} dia(s)`;
}

export function formatConsultationStatus(status: string) {
  const labels: Record<string, string> = {
    awaiting_images: "Aguardando imagens",
    closed: "Encerrada",
    follow_up: "Em acompanhamento",
    in_review: "Em revisao medica",
    new: "Nova",
    triage: "Triagem",
  };

  return labels[status] || "Status nao informado";
}

export function formatPriority(priority: string) {
  const labels: Record<string, string> = {
    high: "Alta",
    low: "Baixa",
    medium: "Media",
  };

  return labels[priority] || "Nao definida";
}

export function formatTaskStatus(status: string) {
  const labels: Record<string, string> = {
    done: "Concluido",
    pending: "Pendente",
    scheduled: "Agendado",
  };

  return labels[status] || "Nao informado";
}

export function formatSource(source: string) {
  const labels: Record<string, string> = {
    app: "Aplicativo",
    platform: "Plataforma",
    whatsapp: "WhatsApp",
  };

  return labels[source] || source;
}

export function formatBillingInterval(interval: string) {
  return interval === "monthly" ? "Mensal" : "Avulso";
}

export function formatImageType(type: string) {
  const labels: Record<string, string> = {
    edema: "Edema",
    exam: "Exame",
    eye: "Olho",
    other: "Outro",
    skin: "Pele",
    throat: "Garganta",
  };

  return labels[type] || "Imagem clinica";
}
