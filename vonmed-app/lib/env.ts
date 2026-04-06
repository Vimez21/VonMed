type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

type OpenAIEnv = {
  apiKey: string;
  visionModel: string;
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

export function getOpenAIEnv(): OpenAIEnv | null {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    visionModel: process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4.1-mini",
  };
}
