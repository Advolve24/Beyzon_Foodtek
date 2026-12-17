import HomeFooter from './home-footer';
import SiteHeader from './site-header';
import ScrollReveal from './scroll-reveal';

export default function ProjectShell({ children }: { children: React.ReactNode }) {
  return <div className="project-site" id="project-top">
    <a href="#project-main" className="project-skip-link">Skip to content</a>
    <SiteHeader />
    <main id="project-main" data-scroll-reveal><ScrollReveal />{children}</main>
    <HomeFooter />
  </div>;
}
