import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import AdminPortal from './admin-portal';
import { resourceForSection } from '@/lib/admin-routes';

export type EditorRouteProps = {
  params: Promise<{ section: string; recordId?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
async function Content({ params, searchParams, edit, readOnly }: EditorRouteProps & { edit: boolean; readOnly?: boolean }) {
  const { section, recordId } = await params;
  const query = await searchParams;
  if (query.tab && typeof query.tab !== 'string') notFound();
  const resource = resourceForSection(section, typeof query.tab === 'string' ? query.tab : '');
  if (!resource || (edit && (!recordId || !/^[a-f0-9]{24}$/i.test(recordId)))) notFound();
  return <AdminPortal key={`${resource}-${edit ? recordId : 'new'}-${readOnly ? 'view' : 'edit'}`} section={section} editing={{ resource, id: edit ? recordId : undefined, readOnly }} />;
}
export default function EditorRoute(props: EditorRouteProps & { edit: boolean; readOnly?: boolean }) {
  return <Suspense fallback={<div className="loading">Opening form...</div>}><Content {...props} /></Suspense>;
}
