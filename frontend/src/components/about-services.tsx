import Image from './content-image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { publishedServices } from '@/lib/published-services';
import { serviceListingItems } from '@/lib/service-catalogue';
import GlassButton from './glass-button';
import './about-services.css';

export default async function AboutServices() {
  const result = await publishedServices();
  const services = serviceListingItems(result.data).slice(0, 3);
  return <section className="public-section about-services" aria-labelledby="about-services-title">
    <header className="about-services-heading">
      <div>
        <p className="eyebrow">Our Services</p>
        <h2 className="heading-section" id="about-services-title">Expertise that moves you forward.</h2>
      </div>
      <GlassButton className="site-button" href="/services">Explore all services<ArrowRight size={18} aria-hidden="true" /></GlassButton>
    </header>
    <div className="about-services-grid">
      {services.map(service => <Link className="about-service-card" href={`/services/${encodeURIComponent(service.slug)}`} key={service.slug}>
        <Image unoptimized fill src={service.image} alt="" sizes="(max-width: 700px) 80vw, 50vw" style={{ objectPosition: service.position }} />
        <span className="about-service-shade" aria-hidden="true" />
        <div className="about-service-caption">
          <h3 className="heading-subsection">{service.title}</h3>
          <span className="about-service-arrow" aria-hidden="true"><ArrowUpRight size={19} /></span>
        </div>
      </Link>)}
    </div>
  </section>;
}
