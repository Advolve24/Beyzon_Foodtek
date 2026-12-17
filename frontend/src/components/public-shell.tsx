import HomeFooter from './home-footer';
import ScrollReveal from './scroll-reveal';
import SiteHeader from './site-header';
export default function PublicShell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return <><SiteHeader /><main className="site-main" data-scroll-reveal><ScrollReveal />{children}</main>{footer ?? <HomeFooter />}</>;
}
