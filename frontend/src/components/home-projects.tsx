import { asset, titleOf } from '@/lib/content';
import { homepageProjects } from '@/lib/home-projects';
import HomeProjectsSlider from './home-projects-slider';

export default async function HomeProjects() {
  const result = await homepageProjects();
  const projects = result.data.slice(0, 4).map(project => {
    const scope = Array.isArray(project.projectScope) ? project.projectScope.filter((value): value is string => typeof value === 'string').join(' ') : '';
    const description = String(project.shortDescription || project.subtitle || scope || [project.clientName, project.location].filter(Boolean).join(' \u00b7 '));
    return {
      id: String(project._id),
      title: titleOf(project),
      description: description.length > 180 ? `${description.slice(0, 177).replace(/\s+\S*$/, '')}\u2026` : description,
      image: asset(project.bannerImage || project.thumbnailImage || project.projectImage),
      href: `/projects/${encodeURIComponent(String(project.slug || project._id))}`,
    };
  });
  return <HomeProjectsSlider projects={projects} error={result.error} />;
}
