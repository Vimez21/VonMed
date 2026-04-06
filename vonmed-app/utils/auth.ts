import type { AuthNotice } from "@/types/auth";

const errorMessages: Record<string, string> = {
  "auth-required": "Faca login para acessar o dashboard.",
  "configure-supabase":
    "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para ativar a autenticacao.",
  "invalid-confirmation":
    "O link de confirmacao esta invalido ou expirou. Solicite um novo cadastro.",
  "invalid-credentials": "E-mail ou senha invalidos.",
  "invalid-email": "Informe um e-mail valido.",
  "invalid-name": "Informe um nome completo com pelo menos 3 caracteres.",
  "invalid-password": "A senha precisa ter pelo menos 8 caracteres.",
  "invalid-role": "Escolha se a conta sera de paciente ou medico.",
  "unexpected-auth-error":
    "Nao foi possivel concluir a autenticacao agora. Tente novamente.",
  "user-already-exists":
    "Ja existe uma conta com este e-mail. Tente entrar em vez de cadastrar.",
};

const successMessages: Record<string, string> = {
  "check-email":
    "Conta criada. Verifique seu e-mail para confirmar o acesso antes de entrar.",
  "signed-out": "Sessao encerrada com sucesso.",
  "verified": "E-mail confirmado com sucesso. Sua conta ja pode acessar o dashboard.",
};

function firstValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export function sanitizeNextPath(
  nextPath: string | null | undefined,
  fallback = "/dashboard",
) {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return fallback;
  }

  return nextPath;
}

export function resolveAuthNotice(
  params: Record<string, string | string[] | undefined>,
): AuthNotice | null {
  const errorCode = firstValue(params.error);
  const successCode = firstValue(params.success);

  if (errorCode) {
    return {
      tone: errorCode === "configure-supabase" ? "warning" : "error",
      message: errorMessages[errorCode] ?? errorMessages["unexpected-auth-error"],
    };
  }

  if (successCode) {
    return {
      tone: "success",
      message:
        successMessages[successCode] ??
        "Operacao concluida com sucesso.",
    };
  }

  return null;
}

export function mapSupabaseErrorCode(message: string) {
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("invalid login credentials") ||
    normalizedMessage.includes("email not confirmed")
  ) {
    return "invalid-credentials";
  }

  if (
    normalizedMessage.includes("already registered") ||
    normalizedMessage.includes("user already registered")
  ) {
    return "user-already-exists";
  }

  return "unexpected-auth-error";
}
