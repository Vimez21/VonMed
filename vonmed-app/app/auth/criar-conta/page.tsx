import Link from "next/link";
import { redirect } from "next/navigation";

import { SubmitButton } from "@/components/auth/submit-button";
import { getAuthState } from "@/lib/auth/session";
import { resolveAuthNotice } from "@/utils/auth";
import { signUpAction } from "../actions";

export const dynamic = "force-dynamic";

type CriarContaPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CriarContaPage({
  searchParams,
}: CriarContaPageProps) {
  const params = await searchParams;
  const authState = await getAuthState();
  const notice = resolveAuthNotice(params);

  if (authState.user) {
    redirect("/dashboard");
  }

  return (
    <main className="app-shell flex min-h-screen items-center justify-center px-5 py-6 sm:px-8">
      <section className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
            VonMed
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
            Criar conta
          </h1>
          <p className="mt-2 text-sm leading-7 text-muted">
            O cadastro envia confirmacao por e-mail antes do acesso.
          </p>
        </div>

        {notice ? (
          <div
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm leading-7 ${
              notice.tone === "error"
                ? "border-danger/20 bg-danger/5 text-danger"
                : notice.tone === "warning"
                  ? "border-primary/20 bg-primary/8 text-primary-strong"
                  : "border-success/20 bg-success/5 text-success"
            }`}
          >
            {notice.message}
          </div>
        ) : null}

        <div className="rounded-[1.75rem] border border-border bg-surface p-6 sm:p-8">
          <form action={signUpAction} className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                Perfil
              </span>
              <select
                name="role"
                defaultValue="patient"
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
              >
                <option value="patient">Paciente</option>
                <option value="doctor">Medico</option>
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                Nome completo
              </span>
              <input
                type="text"
                name="fullName"
                autoComplete="name"
                required
                minLength={3}
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                placeholder="Nome do profissional ou paciente"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                E-mail
              </span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                placeholder="voce@vonmed.com"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                WhatsApp
              </span>
              <input
                type="tel"
                name="whatsapp"
                autoComplete="tel"
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                placeholder="+55 11 99999-0000"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-sm font-medium text-foreground">
                  Especialidade
                </span>
                <input
                  type="text"
                  name="specialty"
                  className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                  placeholder="Dermatologia"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-medium text-foreground">
                  CRM
                </span>
                <input
                  type="text"
                  name="crm"
                  className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                  placeholder="Preencher se medico"
                />
              </label>
            </div>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                Senha
              </span>
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={8}
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                placeholder="Crie uma senha forte"
              />
            </label>
            <SubmitButton pendingText="Criando conta...">
              Criar conta segura
            </SubmitButton>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Ja tem conta?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-primary transition hover:text-primary-strong"
          >
            Entrar
          </Link>
        </p>
      </section>
    </main>
  );
}
