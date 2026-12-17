"use client";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, X } from "lucide-react";
import { Brand } from "./brand";
export default function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [help, setHelp] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      window.location.assign(new URL("/dashboard", window.location.origin).href);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in. Please try again."); setBusy(false); }
  }
  return <main className="login-page">
    <svg className="login-clip-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><clipPath id="login-photo-clip" clipPathUnits="objectBoundingBox"><path d="M0,0 H0.922 C0.986,0 1.014,0.04 0.995,0.105 L0.711,0.93 C0.695,0.984 0.665,1 0.621,1 H0 Z" /></clipPath></defs></svg>
    <div className="login-sweep sweep-one" /><div className="login-sweep sweep-two" />
    <section className="login-visual" aria-label="Stainless steel food processing facility"><div className="login-photo" /><div className="login-caption"><h2>Admin Portal</h2><p>Manage enquiries, projects, services,<br />product portfolio, careers and blogs<br />in one place.</p></div></section>
    <section className="login-content"><Brand large /><div className="login-heading"><h1>Welcome back</h1><p>Sign in to access the admin dashboard.</p></div>
      <form onSubmit={submit} className="login-form"><label htmlFor="email">Email address</label><div className="login-input"><Mail size={25} /><input id="email" name="email" type="text" placeholder="Enter your email" autoComplete="username" required maxLength={200} autoCapitalize="none" spellCheck={false} /></div>
        <label htmlFor="password">Password</label><div className="login-input"><LockKeyhole size={25} /><input id="password" name="password" type={visible ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" required maxLength={200} /><button type="button" className="icon-button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff /> : <Eye />}</button></div>
        <button type="button" className="forgot" onClick={() => setHelp(true)}>Forgot password?</button>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="login-submit" disabled={busy}>{busy ? "Signing in…" : "Log in"}<ArrowRight size={25} /></button>
      </form>
    </section>
    {help && <div className="modal-backdrop"><section className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title"><button onClick={() => setHelp(false)} className="modal-close icon-button" aria-label="Close"><X /></button><h2 id="help-title">Reset admin password</h2><p>Contact your site administrator to reset your admin account password.</p><button className="primary" onClick={() => setHelp(false)}>Back to login</button></section></div>}
  </main>;
}
