import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { privacyNotice } from "@/content/legal";

export const metadata: Metadata = {
  title: `${privacyNotice.title} | Daily Habit Fitness Gym`,
  description: privacyNotice.metaDescription,
};

export default function Page() {
  return <LegalPage document={privacyNotice} />;
}
