import Image from './content-image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { asset, titleOf, type Content } from '@/lib/content';
import { projectCategoryTitle } from '@/lib/project-view';

export default function ProjectCard({ project }: { project: Content }) {
  return <Link className="project-card" href={`/projects/${encodeURIComponent(String(project.slug))}`}>
    <Image unoptimized src={asset(project.thumbnailImage || project.bannerImage)} fallback="/images/project-production-hd.jpg" width={1200} height={900} alt="" sizes="(max-width: 650px) 100vw, 60vw" />
    <div className="project-card-caption"><div><p>{projectCategoryTitle(project)}</p><h3 className="heading-card">{titleOf(project)}</h3></div><span className="project-card-arrow"><ArrowUpRight aria-hidden size={26} /></span></div>
  </Link>;
}
