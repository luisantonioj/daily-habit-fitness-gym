import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OpsLoginForm } from "@/components/ops/ops-login-form";

export const metadata: Metadata = { title: "Owner sign in | Daily Habit", robots: { index: false, follow: false } };

export default function OpsLoginPage() {
  return <main className="ops-login-page">
    <section className="ops-login-card" aria-labelledby="ops-login-title">
      <Image src="/brand/daily-habit-logo.png" alt="Daily Habit Fitness Gym" width={320} height={90} priority />
      <span className="ops-eyebrow">OWNER OPERATIONS</span>
      <h1 id="ops-login-title">Sign in to your workspace</h1>
      <p>Manage your website and follow up with new inquiries.</p>
      <OpsLoginForm />
      <Link className="ops-login-back" href="/">← Back to website</Link>
    </section>
  </main>;
}
