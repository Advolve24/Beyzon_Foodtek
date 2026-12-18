import ServiceDetail from '@/components/service-detail';
import ServiceCatalogueDetail from '@/components/service-catalogue-detail';
import { catalogueService } from '@/lib/service-catalogue';
import type { Service } from '@/lib/service-view';
import GlassButton from '@/components/glass-button';
import { normalizeRichText } from '@/lib/rich-text';
import ContentIcon from '@/components/content-icon';
import Image from '@/components/content-image';
import { imagePlaceholder } from '@/lib/image-placeholders';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import PublicShell from '@/components/public-shell';
import PublicForm from '@/components/public-form';
import { ContentGrid } from '@/components/content-grid';
import { asset, detail, routes, serviceKeywords, titleOf, type Content } from '@/lib/content';
type Props = { params: Promise<{ section: string; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, slug } = await params;
  const config = routes[section];
  if (!config) return {};
  const { data } = await detail(config.resource, slug);
  if (data) return { title: `${data.metaTitle || titleOf(data)} | Beyzon Foodtek`, description: String(data.metaDescription || data.shortDescription || config.description), ...(section === 'services' ? { keywords: serviceKeywords(data) } : {}) };
  const fallback = section === 'services' ? catalogueService(slug) : undefined;
  return fallback ? { title: `${fallback.title} | Beyzon Foodtek`, description: fallback.summary } : {};
}

function Rich({ value, startLevel = 2 }: { value: unknown; startLevel?: 2 | 3 }) { return value ? <div className="public-rich" dangerouslySetInnerHTML={{ __html: normalizeRichText(value, startLevel) }} /> : null; }
async function PageContent({ params }: Props) {
  const { section, slug } = await params; const config = routes[section]; if (!config || ['clientele', 'our-team'].includes(section)) notFound();
  const result = await detail(config.resource, slug);
  if (section === 'services' && !result.data) {
    const service = catalogueService(slug);
    if (service) return <PublicShell ctaPage="services"><ServiceCatalogueDetail service={service} /></PublicShell>;
  }
  if (result.missing) notFound(); if (!result.data) return <PublicShell ctaPage={section}><section className="public-section"><h1 className="heading-detail sr-only">{config.title}</h1><p role="alert">{result.error}</p></section></PublicShell>;
  if (section === 'services') return <PublicShell ctaPage={section}><ServiceDetail key={`${result.data._id}-${result.data.updatedAt}`} service={result.data as unknown as Service} /></PublicShell>;
  const row = result.data; const banner = row.bannerImage || row.projectImage || row.categoryImage || row.featuredImage;
  const enquiryType = ({ services: 'Service', projects: 'Project', 'product-portfolio': 'Product Portfolio' } as Record<string, string>)[section];
  return <PublicShell ctaPage={section}><section className="public-hero"><Link href={`/${section}`} className="eyebrow">← {config.title}</Link><h1 className="heading-detail">{titleOf(row)}</h1><p>{String(row.subtitle || row.shortDescription || row.location || '')}</p>{section === 'blog' && <small>{String(row.authorName)} · {new Date(String(row.publishDate)).toLocaleDateString('en-IN')}</small>}{(banner || section !== 'career') && <Image unoptimized width={800} height={600} className="public-banner" src={asset(banner)} fallback={imagePlaceholder(section)} alt={titleOf(row)} />}</section><section className="public-section narrow"><Rich value={row.introduction || row.description || row.content || row.jobDescription} />{row.client && <p>Client: {String((row.client as Content).clientName)}</p>}{section === 'career' && <p>{[row.department, row.employmentType, row.experienceRequired, row.qualification].filter(Boolean).join(' · ')}</p>}</section>
    {(row.sections as Content[] || []).map((part, index) => <section key={index} className={`public-section service-section bg-cover section-${part.type}`} style={part.backgroundImage ? { backgroundImage: `linear-gradient(#000b,#000b),url(${asset(part.backgroundImage)})`,  } : undefined}><span className="eyebrow">{String(part.type).toUpperCase()}</span><h2 className="heading-section">{String(part.heading)}</h2><Rich value={part.description} startLevel={3} />{part.image && <Image unoptimized width={800} height={600} className="section-image" src={asset(part.image)} alt={String(part.heading)} />}{part.scopeHeading && <h3 className="heading-subsection">{String(part.scopeHeading)}</h3>}{part.items && <div className="content-grid grid grid-cols-1 gap-[26px] min-[601px]:grid-cols-2 min-[1101px]:grid-cols-3">{(part.items as Content[]).map((item, i) => <article key={i} className="scope-item border border-[#ddd] bg-white p-[25px]"><ContentIcon name={item.icon} />{part.scopeHeading ? <h4 className="heading-card">{String(item.title)}</h4> : <h3 className="heading-card">{String(item.title)}</h3>}<p>{String(item.description || '')}</p></article>)}</div>}{part.steps && (part.steps as Content[]).length > 0 && <ol className="journey">{(part.steps as Content[]).map((step, i) => <li key={i}><span>{String(i + 1).padStart(2, '0')}</span><ContentIcon name={step.icon} />{String(step.name)}</li>)}</ol>}{part.services && <ContentGrid items={part.services as Content[]} section="services" />}{part.type === 'cta' && <GlassButton tone="light" href="#enquire" className="site-button">{String(part.buttonText || 'Get in touch')} ↗</GlassButton>}</section>)}
    {row.productsHandled && <section className="public-section"><h2 className="heading-section">Products handled</h2><div className="content-grid grid grid-cols-1 gap-[26px] min-[601px]:grid-cols-2 min-[1101px]:grid-cols-3">{(row.productsHandled as Content[]).map((product, i) => <article className="content-card overflow-hidden rounded-[7px] border border-[#d8d8d8] bg-white" key={i}><Image unoptimized width={800} height={600} className="h-[235px] w-full object-cover max-[600px]:h-60" src={asset(product.productImage)} alt={String(product.productName)} /><div className="p-6"><h3 className="heading-product">{String(product.productName)}</h3></div></article>)}</div></section>}
    {row.gallery && (row.gallery as string[]).length > 0 && <section className="public-section"><h2 className="heading-section">Project gallery</h2><div className="content-grid grid grid-cols-1 gap-[26px] min-[601px]:grid-cols-2 min-[1101px]:grid-cols-3">{(row.gallery as string[]).map((image, i) => <Image unoptimized width={800} height={600} className="gallery-image" src={asset(image)} key={i} alt={`${titleOf(row)} gallery ${i + 1}`} />)}</div></section>}
    {row.services && (row.services as Content[]).length > 0 && <section className="public-section"><h2 className="heading-section">Related services</h2><ContentGrid items={row.services as Content[]} section="services" /></section>}
    {row.productCategories && (row.productCategories as Content[]).length > 0 && <section className="public-section"><h2 className="heading-section">Product Portfolio</h2><ContentGrid items={row.productCategories as Content[]} section="product-portfolio" /></section>}
    {(enquiryType || section === 'career') && <section className="public-section narrow" id="enquire"><h2 className="heading-section">{section === 'career' ? 'Apply for this role' : String(row.ctaButtonText || 'Let’s discuss your requirements')}</h2><PublicForm jobId={section === 'career' ? String(row._id) : undefined} enquiryType={enquiryType} referenceId={enquiryType ? String(row._id) : undefined} /></section>}
  </PublicShell>;
}
export default function Page({ params }: Props) { return <Suspense fallback={<p className="public-loading">Loading…</p>}><PageContent params={params} /></Suspense>; }
