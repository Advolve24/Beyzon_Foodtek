import GlassButton from './glass-button';
import { ArrowRight } from 'lucide-react';

const copy = {
  home: {
    lead: 'Build', title: 'better food operations.',
    lines: ['Practical engineering and technology solutions', 'for efficient, future-ready food manufacturing.'],
  },
  about: {
    lead: 'Partner with', title: 'food industry experts.',
    lines: ['Work with experienced food industry specialists', 'to turn your manufacturing plans into lasting value.'],
  },
};

export default function HomeCTA({ page = 'home' }: { page?: keyof typeof copy }) {
  const content = copy[page];
  return <section className="home-end-cta-wrap" aria-labelledby="home-cta-title">
    <div className="home-end-cta">
      <div className="home-end-cta-content">
        <p className="home-end-eyebrow">Let’s build together</p>
        <h2 id="home-cta-title"><span>{content.lead}</span> {content.title}</h2>
        <p className="home-end-cta-description"><span>{content.lines[0]}</span>{' '}<span>{content.lines[1]}</span></p>
        <GlassButton tone="light" className="home-end-pill" href="/contact"><span className="home-end-cta-button-icon" aria-hidden="true"><ArrowRight size={18} /></span>Let’s talk</GlassButton>
      </div>
    </div>
  </section>;
}
