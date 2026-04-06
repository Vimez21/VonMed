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
