import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import LoginForm from "@/components/login-form";
async function Login() { if (await isAuthenticated()) redirect("/dashboard"); return <LoginForm />; }
export default function LoginPage() { return <Suspense fallback={<div className="loading">Opening admin portal…</div>}><Login /></Suspense>; }
