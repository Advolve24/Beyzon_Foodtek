import GlassButton from './glass-button';
import { ArrowUpRight } from 'lucide-react';

const testimonials = [
  { quote: 'A practical perspective on our manufacturing challenges, with a clear path from the first conversation to the factory floor.', role: 'Operations team', sector: 'Food manufacturing', initials: 'OP' },
  { quote: 'The real value is in connecting the details — process, equipment, people and the way the whole facility works together.', role: 'Project team', sector: 'Plant development', initials: 'PM' },
  { quote: 'An approach that keeps productivity and product quality in the same conversation, with improvements built around everyday operations.', role: 'Quality team', sector: 'Manufacturing performance', initials: 'QA' },
];

export default function HomeTestimonials() {
  return <section className="home-end-section home-end-testimonials" aria-labelledby="home-testimonials-title">
    <div className="home-end-section-top">
      <div><p className="home-end-eyebrow">Testimonials<span aria-hidden="true" /></p><h2 className="home-end-title" id="home-testimonials-title">Good partnerships.<br />Lasting impact.</h2></div>
      <p className="home-end-intro">Better manufacturing starts with understanding the people behind it.<span className="home-end-sample-note">Illustrative testimonials</span></p>
    </div>
    <div className="home-end-testimonial-grid" role="list">
      {testimonials.map((item, index) => <figure className="home-end-testimonial" key={item.role} role="listitem">
        {index < 2 && <p className="home-end-testimonial-highlight">{item.sector}</p>}
        <span className="home-end-quote-mark" aria-hidden="true">“</span>
        <blockquote><p>{item.quote}</p></blockquote>
        <figcaption><span className="home-end-avatar" aria-hidden="true">{item.initials}</span><div><span className="home-end-person">{item.role}</span><span className="home-end-sector">{item.sector}</span></div><span className="home-end-sample">Sample</span></figcaption>
      </figure>)}
      <div className="home-end-testimonial home-end-testimonial-contact" role="listitem">
        <p className="home-end-testimonial-contact-label">Your next project</p>
        <p className="home-end-testimonial-contact-title">Good partnerships.<br />Lasting impact.</p>
        <GlassButton href="/contact" className="home-end-testimonial-contact-link">Talk to our team<ArrowUpRight size={18} aria-hidden="true" /></GlassButton>
      </div>
    </div>
  </section>;
}
