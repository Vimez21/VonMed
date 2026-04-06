import { DashboardView } from "@/components/dashboard/dashboard-view";
import { requireUser } from "@/lib/auth/session";
import { getViewerExperience } from "@/services/platform/server";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  await requireUser();
  const snapshot = await getViewerExperience();

  return <DashboardView snapshot={{ ...snapshot, role: "patient" }} variant="patient" />;
}
