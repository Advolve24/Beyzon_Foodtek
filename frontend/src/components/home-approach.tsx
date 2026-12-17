'use client';

import { useLayoutEffect, useRef } from 'react';
import './home-approach.css';

const steps = [
  { title: 'Understand', description: 'Understand business objectives, product requirements and manufacturing challenges.' },
  { title: 'Assess', description: 'Evaluate existing processes, infrastructure, capacity and improvement opportunities.' },
  { title: 'Design', description: 'Develop practical engineering, technology and manufacturing solutions.' },
  { title: 'Implement', description: 'Support project execution, equipment integration and commissioning.' },
  { title: 'Optimize', description: 'Improve productivity, efficiency, quality and long-term manufacturing performance.' },
];

export default function HomeApproach() {
  const section = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = section.current;
    if (!root || !('IntersectionObserver' in window)) return;
    const items = root.querySelectorAll<HTMLElement>('[data-approach-reveal]');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-visible', '');
        observer.unobserve(entry.target);
      }
    }, { threshold: .15 });
    root.setAttribute('data-reveal-ready', '');
    items.forEach(item => observer.observe(item));
    return () => {
      observer.disconnect();
      root.removeAttribute('data-reveal-ready');
      items.forEach(item => item.removeAttribute('data-visible'));
    };
  }, []);

  return <section className="home-approach" ref={section} aria-labelledby="home-approach-title">
    <div className="home-approach-stage">
      <div className="home-approach-intro" data-approach-reveal>
        <div className="home-approach-heading">
          <p className="home-approach-eyebrow">Our Approach<span aria-hidden="true" /></p>
          <h2 id="home-approach-title">From vision to <span>value.</span></h2>
        </div>
        <p className="home-approach-description">A structured, practical and results-driven approach to transforming food manufacturing operations.</p>
      </div>
      <ol className="home-approach-timeline" aria-label="How we work">
        {steps.map((step, index) => <li className="home-approach-step" key={step.title} data-approach-reveal style={{ transitionDelay: `${index % 3 * 120}ms` }}>
          <span className="home-approach-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <div className="home-approach-card">
            <h3 className="home-approach-step-title">{step.title}</h3>
            <p className="home-approach-step-description">{step.description}</p>
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}
