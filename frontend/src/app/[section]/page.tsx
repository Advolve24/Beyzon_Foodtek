import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PublicShell from '@/components/public-shell';
import PublicForm from '@/components/public-form';
import AboutBanner from '@/components/about-banner';
import AboutPurpose from '@/components/about-purpose';
import AboutFounders from '@/components/about-founders';
import AboutServices from '@/components/about-services';
import { aboutFounders } from '@/lib/about-founders';
import HomeStats from '@/components/home-stats';
import HomeClients from '@/components/home-clients';
import HomeCTA from '@/components/home-cta';
import HomeFooter from '@/components/home-footer';
import '@/components/home-closing.css';
import '@/components/about-page.css';
import AboutJourney from '@/components/about-journey';
import { aboutJourneyMilestones } from '@/lib/about-journey';
import { ClientSlider, ContentGrid } from '@/components/content-grid';
import { content, routes, serviceKeywords } from '@/lib/content';
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  if (section !== 'services') return {};
  const { data } = await content('services');
  return { keywords: [...new Set(data.flatMap(serviceKeywords))] };
}
async function PageContent({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'contact') return <PublicShell><section className="public-hero"><span className="eyebrow">LET’S TALK</span><h1 className="heading-page">Start a conversation.</h1><p>Tell us about your food processing requirements.</p></section><section className="public-section narrow"><PublicForm successHeadingLevel={2} /></section></PublicShell>;
  if (section === 'about') {
    const team = await content('teamMembers', 'memberType=founding_member');
    return <PublicShell footer={<HomeFooter />}>
      <AboutBanner />
      <AboutPurpose />
      <AboutJourney milestones={aboutJourneyMilestones} />
      <HomeStats />
      <AboutFounders members={aboutFounders(team.data)} />
      <AboutServices />
      <Suspense fallback={null}><HomeClients /></Suspense>
      <HomeCTA page="about" />
    </PublicShell>;
  }
  const config = routes[section]; if (!config) notFound();
  const result = await content(config.resource);
  const founders = result.data.filter(row => row.memberType === 'founding_member'); const members = result.data.filter(row => row.memberType !== 'founding_member');
  return <PublicShell><section className="public-hero"><span className="eyebrow">BEYZON FOODTEK</span><h1 className="heading-page">{config.title}</h1><p>{config.description}</p></section><section className="public-section">{result.error ? <p role="alert">{result.error}</p> : !result.data.length ? <p>{section === 'career' ? 'There are no open positions at the moment. Please check back soon.' : 'New updates will appear here soon.'}</p> : section === 'clientele' ? <ClientSlider clients={result.data} /> : section === 'our-team' ? <><h2 className="heading-section">Leadership</h2><ContentGrid items={founders} section={section} /><h2 className="heading-section">Our people</h2><ContentGrid items={members} section={section} /></> : <ContentGrid items={result.data} section={section} headingLevel={2} />}</section></PublicShell>;
}
export default function Page({ params }: { params: Promise<{ section: string }> }) { return <Suspense fallback={<p className="public-loading">Loading…</p>}><PageContent params={params} /></Suspense>; }
