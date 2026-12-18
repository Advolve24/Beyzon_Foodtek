'use client';

import { useRef, useState } from 'react';
import Image from './content-image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import GlassButton from './glass-button';
import { useRevealHydrated } from './reveal-hydration';
import type { ServiceListingItem } from '@/lib/service-catalogue';
import './services-listing.css';

export default function ServicesListing({ services }: { services: ServiceListingItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  useRevealHydrated(root);
  const [category, setCategory] = useState('All services');
  const [search, setSearch] = useState('');
  const categories = ['All services', ...new Set(services.map(service => service.category))];
  const query = search.trim().toLowerCase();
  const visible = services.filter(service => (category === 'All services' || service.category === category) && `${service.title} ${service.summary} ${service.category}`.toLowerCase().includes(query));
  function reset() { setCategory('All services'); setSearch(''); }

  return <div ref={root} data-reveal-scope className="services-listing-page">
    <section className="services-listing-banner" aria-labelledby="services-listing-title">
      <Image unoptimized src="/images/projects-plant.png" alt="Food processing plant with stainless steel manufacturing equipment" fill sizes="100vw" preload />
      <div className="services-listing-banner-copy">
        <p className="eyebrow">Our Services</p>
        <h1 className="heading-page" id="services-listing-title">Expertise for every<br />stage of your plant.</h1>
        <p className="text-intro">Planning, engineering and operational solutions for better food manufacturing.</p>
        <GlassButton tone="light" href="#services-explore" className="services-listing-banner-link">Explore our services<ArrowDown size={18} aria-hidden="true" /></GlassButton>
      </div>
    </section>
    <section className="services-listing-introduction" aria-labelledby="services-introduction-title">
      <div><p className="eyebrow">From concept to performance</p><h2 className="heading-section" id="services-introduction-title">Built around your<br />manufacturing goals.</h2></div>
      <p className="text-intro">From planning a new facility to improving an existing operation, our services connect engineering, technology and practical industry knowledge. Explore the expertise that fits your next step.</p>
    </section>
    <section className="services-listing-explore" id="services-explore" aria-labelledby="services-explore-title">
      <div className="services-listing-toolbar"><div><p className="eyebrow">Find your solution</p><h2 className="heading-section" id="services-explore-title">Explore our services.</h2></div>
        <label className="services-listing-search"><Search size={18} aria-hidden="true" /><span className="sr-only">Search services</span><input type="search" placeholder="Search services" value={search} onChange={event => setSearch(event.target.value)} />{search && <button type="button" aria-label="Clear service search" onClick={() => setSearch('')}><X size={16} aria-hidden="true" /></button>}</label>
      </div>
      <div className="services-listing-filters" role="group" aria-label="Filter services by category">{categories.map(item => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <p className="services-listing-count" role="status" aria-live="polite">{visible.length} {visible.length === 1 ? 'service' : 'services'}{category !== 'All services' ? ` in ${category}` : ''}</p>
      {visible.length ? <div className="services-listing-grid">{visible.map(service => <article className="services-listing-card" key={service.slug}>
        <Image unoptimized src={service.image} alt={service.title} fill sizes="(max-width: 650px) 90vw, (max-width: 1000px) 44vw, 22vw" style={{ objectPosition: service.position }} />
        <span className="services-listing-category">{service.category}</span>
        <Link href={`/services/${encodeURIComponent(service.slug)}`} className="services-listing-card-arrow" aria-label={`View ${service.title}`}><ArrowUpRight size={20} aria-hidden="true" /></Link>
        <div className="services-listing-card-copy"><h3 className="heading-subsection">{service.title}</h3><p>{service.summary}</p></div>
      </article>)}</div> : <div className="services-listing-empty"><h3 className="heading-subsection">No services match your search.</h3><p>Try another category or a different search term.</p><GlassButton type="button" onClick={reset}>Clear filters<ArrowRight size={18} aria-hidden="true" /></GlassButton></div>}
    </section>
  </div>;
}
