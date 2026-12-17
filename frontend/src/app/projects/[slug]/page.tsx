import GlassButton from '@/components/glass-button';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { detail, titleOf } from '@/lib/content';
import ProjectDetail from '@/components/project-detail';
import ProjectLoading from '@/components/project-loading';
import ProjectShell from '@/components/project-shell';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await detail('projects', slug);
  return data ? { title: `${titleOf(data)} | Beyzon Foodtek`, description: `Explore ${titleOf(data)}, a food processing project for ${data.clientName}, delivered by Beyzon Foodtek.` } : { title: 'Project | Beyzon Foodtek' };
}
async function ProjectContent({ params }: Props) {
  const { slug } = await params;
  const result = await detail('projects', slug);
  if (result.missing) notFound();
  if (!result.data) return <ProjectShell><div className="project-loading" role="alert"><h1 className="heading-detail sr-only">Project</h1><p>{result.error}</p><GlassButton href={`/projects/${encodeURIComponent(slug)}`} className="project-pill">Try again</GlassButton></div></ProjectShell>;
  return <ProjectDetail project={result.data} />;
}
export default function SingleProjectPage(props: Props) { return <Suspense fallback={<ProjectLoading />}><ProjectContent {...props} /></Suspense>; }
