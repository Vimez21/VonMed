import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "@/types/auth";

export const getAuthState = cache(async (): Promise<AuthState> => {
  const supabase = await createClient();

  if (!supabase) {
    return {
      isConfigured: false,
      user: null,
    };
  }

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    return {
      isConfigured: true,
      user: null,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      isConfigured: true,
      user: null,
    };
  }

  return {
    isConfigured: true,
    user,
  };
});

export async function requireUser() {
  const authState = await getAuthState();

  if (!authState.isConfigured) {
    redirect("/auth/login?error=configure-supabase");
  }

  if (!authState.user) {
    redirect("/auth/login?error=auth-required");
  }

  return authState.user;
}
