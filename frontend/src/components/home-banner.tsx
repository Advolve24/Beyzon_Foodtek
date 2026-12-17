import GlassButton from './glass-button';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import './home-banner.css';

export default function HomeBanner() {
  return <div className="home-banner-scroll-scene"><section className="home-banner-stage" aria-labelledby="home-banner-title">
    <video className="home-banner-video" poster="/videos/food-manufacturing-poster.jpg" preload="metadata" autoPlay muted loop playsInline aria-label="Factory workers in protective gear inspecting a food production line">
      <source src="/videos/food-manufacturing.mp4" type="video/mp4" />
    </video>
    <svg className="home-banner-lines" viewBox="0 0 1184 540" preserveAspectRatio="none" aria-hidden="true"><path d="M470 -20 C515 10 550 65 564 126" /><path d="M1190 388 C1130 452 1075 505 1025 550" /></svg>
    <div className="home-banner">
      <div className="home-banner-video-space" aria-hidden="true" />
      <div className="home-banner-copy">
        <p className="home-banner-eyebrow"><span aria-hidden="true" />Food Manufacturing Consultancy</p>
        <h1 id="home-banner-title"><span>Engineering</span><span>food excellence.</span></h1>
        <p className="home-banner-description">Improving capacity, efficiency and quality through practical management and technology solutions for food manufacturers.</p>
        <GlassButton href="/contact" className="home-banner-cta">Discuss Your Project<ArrowRight aria-hidden="true" /></GlassButton>
      </div>
    </div>
  </section>
    <section className="home-banner-about" aria-labelledby="home-banner-about-title">
      <div className="home-banner-about-left">
        <Image unoptimized className="home-banner-about-main-image" src="/images/about-banner.webp" alt="Modern food manufacturing facility with landscaped grounds" width={2172} height={724} sizes="(max-width: 700px) 50vw, 25vw" />
      </div>
      <div className="home-banner-about-copy">
        <header className="home-banner-about-heading">
          <p className="home-banner-about-eyebrow">About Beyzon Foodtek</p>
          <h2 id="home-banner-about-title">Built for <span>better.</span></h2>
        </header>
        <p className="home-banner-about-description">We help food manufacturers design performance, productivity, and long-term value across global operations.</p>
        <GlassButton href="/about" className="site-button home-banner-about-link">About Beyzon<ArrowRight aria-hidden="true" /></GlassButton>
      </div>
      <div className="home-banner-about-right">
        <Image unoptimized className="home-banner-about-detail-image" src="/images/projects-plant.png" alt="Stainless steel equipment in a modern food manufacturing plant" width={1024} height={1024} sizes="(max-width: 700px) 50vw, 25vw" />
      </div>
    </section>
  </div>;
}
