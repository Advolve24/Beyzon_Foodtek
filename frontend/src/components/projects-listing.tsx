import GlassButton from './glass-button';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '@/lib/content';
import ProjectShell from './project-shell';
import ProjectCard from './project-card';
import ProjectCTA from './project-cta';

export type ProjectSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProjectsListing({ searchParams }: { searchParams?: ProjectSearchParams }) {
  const query = await searchParams || {};
  const category = typeof query.category === 'string' && /^[a-f0-9]{24}$/i.test(query.category) ? query.category : '';
  const requestedPage = Number(typeof query.page === 'string' ? query.page : 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1000000 ? requestedPage : 1;
  const params = new URLSearchParams({ page: String(page), ...(category ? { category } : {}) });
  const [projects, firstCategories] = await Promise.all([content('projects', params.toString(), 12), content('productCategories')]);
  const remainingCategories = await Promise.all(Array.from({ length: Math.max(0, (firstCategories.pagination?.pages || 1) - 1) }, (_, index) => content('productCategories', `page=${index + 2}`)));
  const categories = [...firstCategories.data, ...remainingCategories.flatMap(result => result.data)];
  const categoriesError = firstCategories.error || remainingCategories.find(result => result.error)?.error;
  function href(nextCategory: string, nextPage = 1) {
    const next = new URLSearchParams();
    if (nextCategory) next.set('category', nextCategory);
    if (nextPage > 1) next.set('page', String(nextPage));
    return `/projects${next.size ? `?${next}` : ''}#project-explore`;
  }
  return <ProjectShell>
    <section className="projects-listing-hero" aria-labelledby="projects-heading">
      <Image unoptimized src="/images/projects-plant.png" width={1800} height={650} alt="Stainless steel food manufacturing plant" priority />
      <h1 className="heading-page" id="projects-heading">Impact in action.</h1>
    </section>
    <section className="projects-introduction">
      <h2 className="heading-section">Engineering<br />real impact.</h2>
      <p>Real-world food and beverage projects that turn operational goals into lasting results through practical, end-to-end engineering.</p>
    </section>
    <section className="projects-explore" id="project-explore" aria-labelledby="projects-explore-title">
      <h2 className="heading-section" id="projects-explore-title">Explore our projects.</h2>
      <nav className="project-filters" aria-label="Filter projects by category">
        <Link href={href('')} className={!category ? 'is-active' : ''} aria-current={!category ? 'true' : undefined}>All projects</Link>
        {categories.map(item => <Link key={String(item._id)} href={href(String(item._id))} className={category === item._id ? 'is-active' : ''} aria-current={category === item._id ? 'true' : undefined}>{String(item.name)}</Link>)}
      </nav>
      {categoriesError && <p className="project-feedback" role="alert">Category filters are temporarily unavailable. <Link href="/projects">Try again</Link></p>}
      {projects.error ? <div className="project-empty" role="alert"><h3 className="heading-subsection">Projects are temporarily unavailable.</h3><p>{projects.error}</p><GlassButton href={href(category, page)} className="project-pill">Try again</GlassButton></div> : !projects.data.length ? <div className="project-empty"><h3 className="heading-subsection">{category ? 'No projects in this category yet.' : 'New projects are on their way.'}</h3><p>{category ? 'Explore another category to see more of our work.' : 'Published projects will appear here as our portfolio grows.'}</p>{category && <GlassButton href={href('')} className="project-pill">View all projects</GlassButton>}</div> : <div className="projects-masonry">{projects.data.map(project => <ProjectCard key={String(project._id)} project={project} />)}</div>}
      {projects.pagination && projects.pagination.pages > 1 && <nav className="project-pagination" aria-label="Project pages">
        {page > 1 && <Link href={href(category, page - 1)} aria-label="Previous project page"><ChevronLeft size={18} />Previous</Link>}
        <span>Page {page} of {projects.pagination.pages}</span>
        {page < projects.pagination.pages && <Link href={href(category, page + 1)} aria-label="Next project page">Next<ChevronRight size={18} /></Link>}
      </nav>}
    </section>
    <ProjectCTA />
  </ProjectShell>;
}
