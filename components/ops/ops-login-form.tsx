"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

async function postAuth(path: string, body: Record<string, string | boolean>) {
  const response = await fetch(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({})) as { message?: string; error?: string };
  if (!response.ok) throw new Error(result.message ?? result.error ?? "Please check your details and try again.");
}

export function OpsLoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (mode === "reset") {
        await postAuth("request-password-reset", { email, redirectTo: `${window.location.origin}/ops/login` });
        setMessage("If that email belongs to the owner, a reset link has been sent.");
      } else {
        await postAuth("sign-in/email", { email, password, rememberMe: true });
        router.replace("/ops");
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="ops-login-form" onSubmit={submit}>
    <label htmlFor="owner-email">Email</label>
    <input id="owner-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
    {mode === "login" ? <>
      <label htmlFor="owner-password">Password</label>
      <input id="owner-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
    </> : null}
    {error ? <p className="ops-form-error" role="alert">{error}</p> : null}
    {message ? <p className="ops-form-success" role="status">{message}</p> : null}
    <button className="ops-button ops-button-primary" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Send reset link"}</button>
    <button className="ops-link-button" type="button" onClick={() => { setError(""); setMessage(""); setMode(mode === "login" ? "reset" : "login"); }}>
      {mode === "login" ? "Forgot your password?" : "Back to sign in"}
    </button>
  </form>;
}
