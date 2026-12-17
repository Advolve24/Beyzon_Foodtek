import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import AdminPortal from '@/components/admin-portal';
async function PageContent({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!['dashboard', 'enquiries', 'projects', 'services', 'product-portfolio', 'clientele', 'our-team', 'career', 'blog', 'settings'].includes(section)) notFound();
  return <AdminPortal key={section} section={section} />;
}
export default function Page({ params }: { params: Promise<{ section: string }> }) { return <Suspense fallback={<div className="loading">Opening dashboard…</div>}><PageContent params={params} /></Suspense>; }
