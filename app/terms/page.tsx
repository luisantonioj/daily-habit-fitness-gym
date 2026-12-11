import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { termsOfUse } from "@/content/legal";

export const metadata: Metadata = {
  title: `${termsOfUse.title} | Daily Habit Fitness Gym`,
  description: termsOfUse.metaDescription,
};

export default function Page() {
  return <LegalPage document={termsOfUse} />;
}
