import { Suspense } from 'react';
import type { Metadata } from 'next';
import ProjectsListing, { type ProjectSearchParams } from '@/components/projects-listing';
import ProjectLoading from '@/components/project-loading';

export const metadata: Metadata = { title: 'Projects | Beyzon Foodtek', description: 'Real-world food and beverage projects. Explore Beyzon Foodtek’s food processing and manufacturing expertise.' };
export default function ProjectsPage({ searchParams }: { searchParams: ProjectSearchParams }) {
  return <Suspense fallback={<ProjectLoading />}><ProjectsListing searchParams={searchParams} /></Suspense>;
}
