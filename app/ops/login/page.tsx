import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OpsLoginForm } from "@/components/ops/ops-login-form";

export const metadata: Metadata = { title: "Owner sign in | Daily Habit", robots: { index: false, follow: false } };

export default function OpsLoginPage() {
  return <main className="ops-login-page">
    <div className="ops-login-visual" aria-hidden="true">
      <Image src="/community/810246539_122145355755037327_895268919420147989_n.jpg" alt="" fill priority sizes="(max-width: 899px) 100vw, 55vw" />
      <div className="ops-login-visual-copy">
        <Image src="/brand/daily-habit-mark.png" alt="" width={72} height={72} />
        <strong>Daily Habit</strong>
      </div>
    </div>
    <section className="ops-login-card" aria-labelledby="ops-login-title">
      <span className="ops-eyebrow">Owner</span>
      <h1 id="ops-login-title">Sign in</h1>
      <p>Your website and inquiries, in one place.</p>
      <OpsLoginForm />
      <Link className="ops-login-back" href="/"><span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Back to website</Link>
    </section>
  </main>;
}
