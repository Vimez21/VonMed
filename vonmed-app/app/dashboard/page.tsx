import { redirect } from "next/navigation";

import { getViewerExperience } from "@/services/platform/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const snapshot = await getViewerExperience();

  redirect(snapshot.role === "doctor" ? "/dashboard/doctor" : "/dashboard/patient");
}
