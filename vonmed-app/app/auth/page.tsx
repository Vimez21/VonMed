import Link from "next/link";
import { redirect } from "next/navigation";

import { SubmitButton } from "@/components/auth/submit-button";
import { getAuthState } from "@/lib/auth/session";
import { getSupabaseEnv } from "@/lib/env";
import { resolveAuthNotice } from "@/utils/auth";
import { signInAction, signUpAction } from "./actions";

export const dynamic = "force-dynamic";

type AuthPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const benefits = [
  "Persistencia de sessao no servidor com refresh automatico.",
  "Protecao de rota para dashboard medico e paciente.",
  "Confirmacao por e-mail pronta para fluxo seguro.",
];

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const authState = await getAuthState();
  const notice = resolveAuthNotice(params);
  const env = getSupabaseEnv();

  if (authState.user) {
    redirect("/dashboard");
  }

  return (
    <main className="app-shell flex min-h-screen px-5 py-6 sm:px-8 lg:px-10">
      <section className="glass-panel mx-auto grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-border lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="flex flex-col justify-between gap-10 bg-[#11261d] px-6 py-8 text-white sm:px-8 sm:py-10">
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-200">
                VonMed Access
              </p>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Entre com seguranca para atender, acompanhar e registrar.
              </h1>
            </div>
            <p className="max-w-md text-sm leading-8 text-white/78 sm:text-base">
              A autenticacao foi preparada para o App Router com Supabase SSR,
              cookies seguros e redirecionamento de sessao no servidor.
            </p>
            <ul className="space-y-3 text-sm text-white/84">
              {benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="rounded-2xl border border-white/10 bg-white/6 px-4 py-3"
                >
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-emerald-200">
              Configuracao
            </p>
            <p className="mt-3 text-sm leading-7 text-white/78">
              {env
                ? "As variaveis publicas do Supabase estao disponiveis."
                : "Ainda faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para o fluxo ficar operacional."}
            </p>
          </div>
        </aside>

        <div className="flex flex-col justify-center px-6 py-8 sm:px-8 sm:py-10">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                  Autenticacao
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-foreground">
                  Login e cadastro por e-mail
                </h2>
              </div>
              <Link
                href="/"
                className="text-sm font-semibold text-muted transition hover:text-primary"
              >
                Voltar
              </Link>
            </div>

            {notice ? (
              <div
                className={`rounded-2xl border px-4 py-3 text-sm leading-7 ${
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

            <div className="grid gap-5 xl:grid-cols-2">
              <section className="rounded-[1.75rem] border border-border bg-surface p-5 sm:p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-foreground">
                    Entrar
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-muted">
                    Use seu e-mail profissional para acessar o dashboard.
                  </p>
                </div>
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
              </section>

              <section className="rounded-[1.75rem] border border-border bg-surface p-5 sm:p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-foreground">
                    Criar conta
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-muted">
                    O cadastro envia confirmacao por e-mail antes do acesso.
                  </p>
                </div>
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
              </section>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
