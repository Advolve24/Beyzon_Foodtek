import HomeFooter from './home-footer';
import ScrollReveal from './scroll-reveal';
import SiteHeader from './site-header';
import HomeCTA from './home-cta';
export default function PublicShell({ children, footer, ctaPage = 'home' }: { children: React.ReactNode; footer?: React.ReactNode; ctaPage?: string }) {
  return <><SiteHeader /><main className="site-main" data-scroll-reveal><ScrollReveal />{children}<HomeCTA page={ctaPage} /></main>{footer ?? <HomeFooter />}</>;
}
