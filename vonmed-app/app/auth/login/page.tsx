import Link from "next/link";
import { redirect } from "next/navigation";

import { SubmitButton } from "@/components/auth/submit-button";
import { getAuthState } from "@/lib/auth/session";
import { resolveAuthNotice } from "@/utils/auth";
import { signInAction } from "../actions";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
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
            Entrar na plataforma
          </h1>
          <p className="mt-2 text-sm leading-7 text-muted">
            Use seu e-mail profissional para acessar o dashboard.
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
          <form action={signInAction} className="space-y-4">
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
                placeholder="medico@vonmed.com"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">
                Senha
              </span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                minLength={8}
                className="w-full rounded-2xl border border-border bg-surface-strong px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                placeholder="Minimo de 8 caracteres"
              />
            </label>
            <SubmitButton pendingText="Validando acesso...">
              Entrar com e-mail
            </SubmitButton>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Ainda nao tem conta?{" "}
          <Link
            href="/auth/criar-conta"
            className="font-semibold text-primary transition hover:text-primary-strong"
          >
            Criar conta
          </Link>
        </p>
      </section>
    </main>
  );
}
