import Image from './content-image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import GlassButton from './glass-button';
import type { ServiceListingItem } from '@/lib/service-catalogue';
import './services-listing.css';

export default function ServiceCatalogueDetail({ service }: { service: ServiceListingItem }) {
  return <div className="services-listing-page">
    <section className="services-listing-banner" aria-labelledby="service-catalogue-title">
      <Image unoptimized src={service.image} alt={service.title} fill sizes="100vw" preload style={{ objectPosition: service.position }} />
      <div className="services-listing-banner-copy">
        <Link href="/services#services-explore" className="services-listing-banner-link"><ArrowLeft size={16} aria-hidden="true" />All services</Link>
        <p className="eyebrow">{service.category}</p>
        <h1 className="heading-page" id="service-catalogue-title">{service.title}</h1>
        <p className="text-intro">{service.summary}</p>
      </div>
    </section>
    <section className="service-catalogue-detail" aria-labelledby="service-catalogue-focus">
      <p className="eyebrow">Practical support for your operations</p>
      <h2 className="heading-section" id="service-catalogue-focus">How we can help.</h2>
      <p className="text-intro">Discuss your products, facility and operating requirements with our team to define the right scope for your project.</p>
      <ul>{service.focus.map(item => <li key={item}>{item}</li>)}</ul>
      <GlassButton href="/contact" className="site-button">Discuss {service.title.toLowerCase()}<ArrowRight size={18} aria-hidden="true" /></GlassButton>
    </section>
  </div>;
}
