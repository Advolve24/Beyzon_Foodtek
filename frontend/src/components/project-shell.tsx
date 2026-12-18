import HomeFooter from './home-footer';
import SiteHeader from './site-header';
import ScrollReveal from './scroll-reveal';
import HomeCTA from './home-cta';

export default function ProjectShell({ children }: { children: React.ReactNode }) {
  return <div className="project-site" id="project-top">
    <a href="#project-main" className="project-skip-link">Skip to content</a>
    <SiteHeader />
    <main id="project-main" data-scroll-reveal><ScrollReveal />{children}<HomeCTA page="projects" /></main>
    <HomeFooter />
  </div>;
}
