import Image from 'next/image';
import Link from 'next/link';
import { Building2, CheckCircle2, Cog, Factory, Layers, MapPin } from 'lucide-react';
import { asset, titleOf, type Content } from '@/lib/content';
import { projectCategories, projectProducts } from '@/lib/project-view';
import ProjectShell from './project-shell';
import ProjectCarousel from './project-carousel';
import ProjectCTA from './project-cta';
import ProjectEnquiry from './project-enquiry';

function ProjectWaves() {
  return <svg className="project-hero-waves" viewBox="0 0 1440 460" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="project-wave-one" x1=".15" y1="1" x2=".85" y2="0"><stop stopColor="#020202" /><stop offset=".55" stopColor="#181818" /><stop offset=".74" stopColor="#333" /><stop offset="1" stopColor="#080808" /></linearGradient>
    <linearGradient id="project-wave-two" x1="0" y1="1" x2=".8" y2=".1"><stop stopColor="#000" /><stop offset=".65" stopColor="#171717" /><stop offset="1" stopColor="#343434" /></linearGradient>
    <linearGradient id="project-wave-fade"><stop stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
  </defs>
    <path d="M0 410C310 460 535 195 825 205S1175 35 1440 0V460H0Z" fill="url(#project-wave-one)" />
    <path d="M0 440C355 460 545 280 795 285S1170 160 1440 75V460H0Z" fill="url(#project-wave-two)" />
    <path d="M120 450C445 450 540 352 745 355S1050 230 1235 230S1370 195 1440 170V460H120Z" fill="#030303" />
    <path d="M0 0H800V460H0Z" fill="url(#project-wave-fade)" />
  </svg>;
}

export default function ProjectDetail({ project }: { project: Content }) {
  const title = titleOf(project);
  const products = projectProducts(project);
  const scope = ((project.projectScope || []) as string[]).filter(Boolean);
  const columns = [scope.slice(0, Math.ceil(scope.length / 2)), scope.slice(Math.ceil(scope.length / 2))];
  const information = (project.additionalInformation || []) as Content[];
  const gallery = (project.galleryImages || project.gallery || []) as string[];
  const categories = projectCategories(project);
  const subtitle = products.map(product => product.name).join('; ') || categories.map(category => category.name).join('; ');

  return <ProjectShell>
    <section className="project-detail-hero">
      <ProjectWaves />
      <nav className="project-breadcrumbs" aria-label="Breadcrumb"><Link href="/projects">Projects</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
      <div className="project-detail-hero-content"><div className="project-detail-intro"><h1 className="heading-detail">{title}</h1>{subtitle && <p className="project-detail-subtitle">{subtitle}</p>}
        <div className="project-client-meta"><span><Building2 size={21} /><span><span className="project-visually-hidden">Client: </span>{String(project.clientName)}</span></span>{project.location && <span><MapPin size={21} />{String(project.location)}</span>}</div>
      </div>
        {(project.clientLogo || project.brandName) && <div className="project-client-brand">{project.clientLogo ? <Image unoptimized src={asset(project.clientLogo)} width={260} height={140} alt={String(project.brandName || project.clientName)} /> : <span>{String(project.brandName)}</span>}</div>}
      </div>
    </section>

    {products.length > 0 && <ProjectCarousel title="Products handled." kind="products">{products.map((product, index) => <article className={`project-product ${product.image ? '' : 'project-product-text'}`} key={`${product.name}-${index}`}>
      {product.image ? <Image unoptimized src={asset(product.image)} width={250} height={280} alt="" /> : <Factory size={29} strokeWidth={1.2} aria-hidden />}
      <h3 className="heading-product">{product.name}</h3>
    </article>)}</ProjectCarousel>}

    {scope.length > 0 && <section className="project-section project-scope"><h2 className="project-section-title heading-section">Project scope.</h2><div className="project-scope-columns grid grid-cols-1 gap-11 min-[721px]:grid-cols-[1.25fr_1fr] max-[1050px]:gap-7 max-[720px]:gap-3">{columns.filter(column => column.length).map((column, index) => <ul key={index}>{column.map((item, itemIndex) => <li key={`${item}-${itemIndex}`}><CheckCircle2 size={23} strokeWidth={1.35} /><span>{item}</span></li>)}</ul>)}</div></section>}

    {information.length > 0 && <section className="project-section project-information"><h2 className="project-section-title heading-section">Additional information.</h2><dl className="grid grid-cols-1 gap-[26px] min-[721px]:grid-cols-2 max-[900px]:gap-[18px] max-[600px]:gap-[13px]">{information.map((item, index) => <div key={`${item.label}-${index}`}>{index % 2 === 0 ? <Layers size={39} strokeWidth={1.3} aria-hidden /> : <Cog size={39} strokeWidth={1.3} aria-hidden />}<div><dt>{String(item.label)}</dt><dd>{String(item.value)}</dd></div></div>)}</dl></section>}

    {gallery.length > 0 && <ProjectCarousel title="Project gallery." kind="gallery">{gallery.map((image, index) => <Image unoptimized src={asset(image)} width={800} height={440} alt={`${title} gallery ${index + 1}`} key={`${image}-${index}`} />)}</ProjectCarousel>}

    <ProjectEnquiry projectId={String(project._id)} />
    <ProjectCTA detail />
  </ProjectShell>;
}
