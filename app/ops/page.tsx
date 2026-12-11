import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth/owner";
import { OpsConsole } from "@/components/ops/ops-console";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner operations | Daily Habit", robots: { index: false, follow: false } };

export default async function OpsPage() {
  const owner = await requireOwner();
  if (!owner) redirect("/ops/login");
  return <OpsConsole ownerEmail={owner.email} sheetsUrl={process.env.GOOGLE_SHEETS_URL ?? ""} />;
}
