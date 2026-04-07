type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

type AnthropicEnv = {
  apiKey: string;
  model: string;
};

export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    return null;
  }

  return {
    url,
    publishableKey,
  };
}

export function hasSupabaseEnv() {
  return Boolean(getSupabaseEnv());
}

export function getAnthropicEnv(): AnthropicEnv | null {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    model: process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5",
  };
}
