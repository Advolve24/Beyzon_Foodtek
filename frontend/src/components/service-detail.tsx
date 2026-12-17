'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { visibleServiceSections, validItems, type Service, type ServiceSection } from '@/lib/service-view';
import CircularRevealButton from './circular-reveal-button';
import PublicForm from './public-form';
import { BottomCTA, ContentList, FullscreenCardReveal, HorizontalStackingCards, IntegratedApproach, InteractiveIndex, ServiceMedia, ServicePortfolio, ServiceRich, StickyLayeredCards, StickyNumberJourney, SupportingServices, useServiceMotion } from './service-layouts';
import './service-detail.css';

function SectionBody({ section }: { section: ServiceSection }) {
  switch (section.type) {
    case 'serviceScope': return <>{section.scopeHeading && <h3 className="svc-scope-heading">{section.scopeHeading}</h3>}{section.image && <ServiceMedia image={section.image} title={section.heading} />}{section.layout === 'interactiveIndex' ? <InteractiveIndex items={validItems(section.items)} /> : <HorizontalStackingCards items={validItems(section.items)} />}</>;
    case 'contentList': return <ContentList section={section} />;
    case 'integratedApproach': return <IntegratedApproach section={section} />;
    case 'categorisedContent': return section.layout === 'sideNavigationStack' ? <InteractiveIndex items={validItems(section.categories)} categories /> : section.layout === 'fullscreenCardReveal' ? <FullscreenCardReveal items={validItems(section.categories)} /> : <StickyLayeredCards items={validItems(section.categories)} />;
    case 'productPortfolio': return <ServicePortfolio section={section} />;
    case 'processJourney': return <StickyNumberJourney steps={validItems(section.steps)} />;
    case 'supportingServices': return <SupportingServices section={section} />;
    case 'bottomCTA': return <BottomCTA section={section} />;
  }
}
export default function ServiceDetail({ service }: { service: Service }) {
  const root = useRef<HTMLDivElement>(null);
  useServiceMotion(root, service);
  const sections = visibleServiceSections(service.sections);
  return <div ref={root} className="svc-page" data-service-page>
    <section className="svc-hero" aria-labelledby="service-title"><Link href="/services" className="svc-back">← Our Services</Link><p className="svc-eyebrow">{service.serviceName}</p><h1 id="service-title" data-svc-lines>{service.bannerHeading || service.serviceName}</h1><div className="svc-hero-bottom">{service.subtitle && <p>{service.subtitle}</p>}<CircularRevealButton href="#enquire" className="site-button">{service.ctaButtonText || 'Discuss your project'}<ArrowRight aria-hidden="true" /></CircularRevealButton></div>{service.bannerImage && <div data-svc-parallax><ServiceMedia image={service.bannerImage} title={service.serviceName} className="svc-banner" /></div>}</section>
    {service.introduction && <section className="svc-introduction"><ServiceRich value={service.introduction} /></section>}
    {sections.map(section => <section key={section.id} id={`service-section-${section.id}`} data-section-type={section.type} data-section-layout={section.layout} className={`svc-section svc-layout-${section.layout}`} aria-labelledby={section.heading ? `service-heading-${section.id}` : undefined}>
      {!['bottomCTA', 'productPortfolio'].includes(section.type) && (section.heading || (section.description && section.type !== 'integratedApproach')) && <header className="svc-section-header">{section.heading && <h2 id={`service-heading-${section.id}`} data-svc-lines>{section.heading}</h2>}{section.type !== 'integratedApproach' && <ServiceRich value={section.description} />}</header>}
      <SectionBody section={section} />
    </section>)}
    <section id="enquire" className="svc-section svc-enquiry"><h2>Let’s discuss your requirements.</h2><PublicForm enquiryType="Service" referenceId={service._id} /></section>
  </div>;
}
