import type { User } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

export type AppRole = Database["public"]["Enums"]["app_role"];

export type AuthNotice = {
  tone: "error" | "success" | "warning";
  message: string;
};

export type AuthState = {
  isConfigured: boolean;
  user: User | null;
};
