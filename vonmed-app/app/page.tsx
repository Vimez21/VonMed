import { redirect } from "next/navigation";

import { getAuthState } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const authState = await getAuthState();

  if (authState.user) {
    redirect("/dashboard");
  }

  redirect("/auth/login");
}
