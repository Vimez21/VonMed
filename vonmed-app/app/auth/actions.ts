"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import {
  parseSignInCredentials,
  parseSignUpCredentials,
} from "@/services/auth/credentials";
import { mapSupabaseErrorCode } from "@/utils/auth";

async function getBaseUrl() {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  const forwardedHost = headerStore.get("x-forwarded-host");
  const forwardedProto = headerStore.get("x-forwarded-proto");

  if (origin) {
    return origin;
  }

  if (forwardedHost) {
    return `${forwardedProto ?? "https"}://${forwardedHost}`;
  }

  return "http://localhost:3000";
}

export async function signInAction(formData: FormData) {
  const parsed = parseSignInCredentials(formData);

  if (!parsed.success) {
    redirect(`/auth/login?error=${parsed.errorCode}`);
  }

  const supabase = await createClient();

  if (!supabase) {
    redirect("/auth/login?error=configure-supabase");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    redirect(`/auth/login?error=${mapSupabaseErrorCode(error.message)}`);
  }

  redirect("/dashboard");
}

export async function signUpAction(formData: FormData) {
  const parsed = parseSignUpCredentials(formData);

  if (!parsed.success) {
    redirect(`/auth/criar-conta?error=${parsed.errorCode}`);
  }

  const supabase = await createClient();

  if (!supabase) {
    redirect("/auth/criar-conta?error=configure-supabase");
  }

  const baseUrl = await getBaseUrl();
  const emailRedirectTo = `${baseUrl}/auth/confirm?next=/dashboard`;

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        crm: parsed.data.crm,
        full_name: parsed.data.fullName,
        role: parsed.data.role,
        specialty: parsed.data.specialty,
        whatsapp: parsed.data.whatsapp,
      },
      emailRedirectTo,
    },
  });

  if (error) {
    redirect(`/auth/criar-conta?error=${mapSupabaseErrorCode(error.message)}`);
  }

  redirect("/auth/login?success=check-email");
}

export async function signOutAction() {
  const supabase = await createClient();

  if (supabase) {
    await supabase.auth.signOut();
  }

  redirect("/auth/login?success=signed-out");
}
