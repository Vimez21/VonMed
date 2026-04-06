import Link from "next/link";
import { redirect } from "next/navigation";

import { getAuthState } from "@/lib/auth/session";
import { getSupabaseEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const featureCards = [
  {
    title: "Chat clinico em tempo real",
    description:
      "Atenda pacientes com historico persistido, troca de imagens e resposta instantanea para medico e paciente.",
  },
  {
    title: "Fluxo seguro de imagens",
    description:
      "Prepare o upload seguro para camera, galeria e PDF com metadados e trilha de acesso pronta para LGPD.",
  },
  {
    title: "IA como suporte",
    description:
      "Estruture hipoteses, achados e red flags com protecao de rota e sessao confiavel desde a primeira entrega.",
  },
];

export default async function Home() {
  const authState = await getAuthState();
  const env = getSupabaseEnv();

  if (authState.user) {
    redirect("/dashboard");
  }

  return (
    <main className="app-shell flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-10">
      <section className="glass-panel mx-auto flex w-full max-w-6xl flex-1 flex-col overflow-hidden rounded-[2rem] border border-border">
        <div className="flex items-center justify-between border-b border-border px-6 py-5 sm:px-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-primary">
              VonMed
            </p>
            <h1 className="mt-1 text-lg font-semibold text-foreground">
              Plataforma de telemedicina pronta para producao
            </h1>
          </div>
          <Link
            href="/auth"
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
          >
            Entrar
          </Link>
        </div>

        <div className="grid flex-1 gap-10 px-6 py-10 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:px-10">
          <div className="flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <span className="inline-flex w-fit rounded-full bg-accent px-3 py-1 font-mono text-xs uppercase tracking-[0.22em] text-primary">
                Autenticacao segura com Supabase SSR
              </span>
              <div className="space-y-4">
                <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                  Controle de sessao para medicos e pacientes, sem improviso.
                </h2>
                <p className="max-w-2xl text-base leading-8 text-muted sm:text-lg">
                  A fundacao de autenticacao da VonMed foi preparada para
                  login, cadastro, refresh de sessao, confirmacao por e-mail e
                  protecao de rotas no App Router.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {featureCards.map((card) => (
                <article
                  key={card.title}
                  className="rounded-[1.5rem] border border-border bg-surface p-5"
                >
                  <h3 className="text-base font-semibold text-foreground">
                    {card.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted">
                    {card.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <aside className="rounded-[1.75rem] bg-[#11261d] p-6 text-white shadow-[0_24px_90px_rgba(17,38,29,0.28)] sm:p-7">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-emerald-200">
                Status da base
              </p>
              <dl className="mt-6 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <dt className="text-white/70">App Router</dt>
                  <dd className="font-semibold">Ativo</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <dt className="text-white/70">Sessao server-side</dt>
                  <dd className="font-semibold">Configurada</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/70">Credenciais Supabase</dt>
                  <dd className="font-semibold">
                    {env ? "Prontas" : "Pendentes"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 space-y-4">
              <p className="text-sm leading-7 text-white/78">
                {env
                  ? "As chaves publicas do Supabase estao disponiveis. O proximo passo e entrar com e-mail e senha."
                  : "Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para ativar o fluxo completo de autenticacao."}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/auth"
                  className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#11261d] transition hover:bg-emerald-50"
                >
                  Abrir autenticacao
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40"
                >
                  Testar rota protegida
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
