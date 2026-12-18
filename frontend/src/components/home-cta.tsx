import GlassButton from './glass-button';
import { ArrowRight } from 'lucide-react';

const copy: Record<string, { lead: string; title: string; lines: [string, string] }> = {
  home: {
    lead: 'Build', title: 'better food operations.',
    lines: ['Practical engineering and technology solutions', 'for efficient, future-ready food manufacturing.'],
  },
  about: {
    lead: 'Partner with', title: 'food industry experts.',
    lines: ['Work with experienced food industry specialists', 'to turn your manufacturing plans into lasting value.'],
  },
  services: { lead: 'Find', title: 'the right solution.', lines: ['Practical expertise across your food processing journey,', 'from process design to successful implementation.'] },
  projects: { lead: 'Bring', title: 'your next project to life.', lines: ['From initial planning to successful commissioning,', 'let’s shape your next food processing project.'] },
  'product-portfolio': { lead: 'Explore', title: 'your product’s potential.', lines: ['Turn your food and beverage ideas into practical processes', 'with engineering and technology built around your products.'] },
  'our-team': { lead: 'Work with', title: 'our experienced team.', lines: ['Bring your manufacturing challenges to our specialists', 'and take the next step with practical industry expertise.'] },
  clientele: { lead: 'Build', title: 'a lasting partnership.', lines: ['Join the food manufacturers working alongside Beyzon', 'to improve processes, performance and long-term value.'] },
  career: { lead: 'Shape', title: 'your future with Beyzon.', lines: ['Bring your skills and curiosity to food manufacturing', 'and grow with a team focused on practical progress.'] },
  blog: { lead: 'Turn', title: 'industry insight into action.', lines: ['Explore fresh ideas for better food manufacturing', 'and discuss what they could mean for your operations.'] },
  contact: { lead: 'Start', title: 'a conversation with us.', lines: ['Tell us about your food processing plans and challenges.', 'Our team is ready to help you take the next step.'] },
};

export default function HomeCTA({ page = 'home' }: { page?: string }) {
  const content = copy[page] || copy.home;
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
