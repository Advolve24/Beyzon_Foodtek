import GlassButton from './glass-button';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Brand from './brand';
import './home-closing.css';

export default function HomeFooter() {
  return <footer className="home-end-footer">
    <div className="home-end-footer-grid">
      <nav aria-label="Explore Beyzon"><h2>Explore</h2><Link href="/services">Services</Link><Link href="/product-portfolio">Product Portfolio</Link><Link href="/projects">Projects</Link><Link href="/blog">Blog & Insights</Link></nav>
      <nav aria-label="About Beyzon"><h2>Company</h2><Link href="/about">About us</Link><Link href="/our-team">Our team</Link></nav>
      <div className="home-end-footer-brand">
        <Link href="/" aria-label="Beyzon Foodtek home"><Brand /></Link>
        <h2>Have a project in mind?</h2>
        <p className="home-end-footer-invitation">Let’s make the next step a practical one.</p>
        <GlassButton className="home-end-footer-action" href="/contact">Get in touch<ArrowRight size={18} aria-hidden="true" /></GlassButton>
      </div>
      <nav aria-label="Important links"><h2>Important links</h2><Link href="/clientele">Clientele</Link><Link href="/career">Careers</Link><Link href="/contact">Contact us</Link></nav>
      <div className="home-end-footer-connect"><h2>Connect with us</h2><a href="https://www.linkedin.com/company/beyzon-foodtek-pvt-ltd/" target="_blank" rel="noreferrer"><span className="home-end-footer-linkedin" aria-hidden="true">in</span><span>LinkedIn</span><ArrowUpRight size={15} aria-hidden="true" /></a></div>
    </div>
    <div className="home-end-footer-bottom"><span>© Beyzon Foodtek. All rights reserved.</span><span>Engineering food excellence.</span></div>
  </footer>;
}
