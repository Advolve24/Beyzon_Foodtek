import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import SessionKeeper from '@/components/session-keeper';
async function Protected({ children }: { children: React.ReactNode }) {
  // Authentication and time-dependent form defaults must run for a real request.
  await connection();
  if (!(await isAuthenticated())) redirect("/login");
  return <><SessionKeeper />{children}</>;
}
export default function PortalLayout({ children }: { children: React.ReactNode }) { return <Suspense fallback={<div className="loading">Opening admin dashboard…</div>}><Protected>{children}</Protected></Suspense>; }
