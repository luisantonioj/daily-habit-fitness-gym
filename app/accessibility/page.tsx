import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { accessibilityStatement } from "@/content/legal";

export const metadata: Metadata = {
  title: `${accessibilityStatement.title} | Daily Habit Fitness Gym`,
  description: accessibilityStatement.metaDescription,
};

export default function Page() {
  return <LegalPage document={accessibilityStatement} />;
}
