import { Suspense } from 'react';
import PublicShell from '@/components/public-shell';
import HomeBanner from '@/components/home-banner';
import HomeServices from '@/components/home-services';
import HomeStats from '@/components/home-stats';
import HomeProductPortfolio from '@/components/home-product-portfolio';
import HomeProjects from '@/components/home-projects';
import HomeApproach from '@/components/home-approach';
import HomeClients from '@/components/home-clients';
import HomeTestimonials from '@/components/home-testimonials';
import HomeFAQ from '@/components/home-faq';
import HomeBlog from '@/components/home-blog';
import HomeCTA from '@/components/home-cta';
import HomeFooter from '@/components/home-footer';
import '@/components/home-closing.css';
import '@/components/home-spacing.css';
async function HomeContent() {
  return <PublicShell footer={<HomeFooter />}><HomeBanner /><HomeServices /><HomeStats /><Suspense fallback={<p className="public-loading">Loading Product Portfolio…</p>}><HomeProductPortfolio /></Suspense><Suspense fallback={<p className="public-loading">Loading projects…</p>}><HomeProjects /></Suspense><Suspense fallback={null}><HomeClients /></Suspense><HomeApproach /><HomeTestimonials /><HomeFAQ /><Suspense fallback={<p className="public-loading">Loading insights…</p>}><HomeBlog /></Suspense><HomeCTA /></PublicShell>;
}
export default function Home() { return <Suspense fallback={<p className="public-loading">Loading Beyzon Foodtek…</p>}><HomeContent /></Suspense>; }

