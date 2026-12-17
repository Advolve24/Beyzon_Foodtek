'use client';

import { useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { JourneyMilestone } from '@/lib/about-journey';
import './about-journey.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function AboutJourney({ milestones }: { milestones: JourneyMilestone[] }) {
  const section = useRef<HTMLElement>(null);

  useGSAP(() => {
    const root = section.current;
    if (!root || !milestones.length) return;
    const media = gsap.matchMedia();

    media.add({ all: 'all', motion: '(prefers-reduced-motion: no-preference)' }, context => {
      const rows = Array.from(root.querySelectorAll<HTMLElement>('.about-journey-row'));
      const cards = rows.map(row => row.querySelector<HTMLElement>('.about-journey-card')!);
      const intro = root.querySelector<HTMLElement>('.about-journey-intro')!;
      let positions: number[] = [];
      if (context.conditions?.motion) root.setAttribute('data-journey-motion', '');

      function measure() {
        root!.setAttribute('data-journey-measuring', '');
        // Keep the entire card below the heading, including the deepest stack offset.
        // When the content cannot fit, let the heading scroll away instead of covering it.
        const headingFits = intro.offsetHeight + 48 + (rows.length - 1) * 8 + Math.max(...cards.map(card => card.offsetHeight)) <= window.innerHeight;
        root!.toggleAttribute('data-journey-scrolling-heading', !headingFits);
        rows.forEach((row, index) => {
          // Tall mobile cards scroll through in full before their bottom edge sticks.
          const inset = Math.min((headingFits ? intro.offsetHeight : 0) + 24 + index * 8, window.innerHeight - cards[index].offsetHeight - 24);
          row.style.setProperty('--journey-top', `${inset}px`);
        });
        positions = rows.map(row => row.getBoundingClientRect().top + window.scrollY);
        root!.removeAttribute('data-journey-measuring');
      }

      measure();
      ScrollTrigger.addEventListener('refreshInit', measure);
      if (context.conditions?.motion) cards.slice(0, -1).forEach((card, index) => {
        const depth = (cards.length - index - 1) / cards.length;
        const transition = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: () => positions[index + 1] - window.innerHeight * .85,
            end: () => positions[rows.length - 1] - parseFloat(rows[rows.length - 1].style.getPropertyValue('--journey-top')),
            scrub: .6,
            invalidateOnRefresh: true,
          },
        });
        transition.to(card, { scale: 1 - depth * .1, ease: 'none', duration: 1 }, 0);
        transition.to(card.querySelector('.about-journey-depth'), { opacity: .45 * depth, ease: 'none', duration: 1 }, 0);
      });

      let refreshFrame = 0;
      const dimensions = () => [window.innerHeight, intro.offsetHeight, ...cards.map(card => card.offsetHeight)].join(',');
      let geometry = dimensions();
      const observer = new ResizeObserver(() => {
        const next = dimensions();
        if (next === geometry) return;
        geometry = next;
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
      });
      observer.observe(intro);
      cards.forEach(card => observer.observe(card));
      const refresh = () => {
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
      };
      window.addEventListener('resize', refresh);
      ScrollTrigger.refresh();

      return () => {
        observer.disconnect();
        cancelAnimationFrame(refreshFrame);
        window.removeEventListener('resize', refresh);
        ScrollTrigger.removeEventListener('refreshInit', measure);
        root.removeAttribute('data-journey-motion');
        root.removeAttribute('data-journey-measuring');
        root.removeAttribute('data-journey-scrolling-heading');
        rows.forEach(row => row.style.removeProperty('--journey-top'));
      };
    });

    return () => media.revert();
  }, { scope: section, dependencies: [milestones], revertOnUpdate: true });

  if (!milestones.length) return null;

  return <section className="public-section about-journey" aria-labelledby="about-journey-title" ref={section}>
    <div className="about-journey-scene">
    <header className="about-journey-intro">
      <p className="eyebrow">Our Journey</p>
      <h2 className="heading-section" id="about-journey-title">From Individual Expertise to a Shared Vision</h2>
    </header>
    <ol className="about-journey-stack m-0 list-none p-0">
      {milestones.map((milestone, index) => <li className="about-journey-row" key={milestone.id} style={{ zIndex: index + 1 } as CSSProperties}>
        <article className="about-journey-card" aria-labelledby={`journey-${milestone.id}`}>
          <div className="about-journey-card-top flex items-start justify-between gap-6">
            <span className="about-journey-number heading-hero" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            {milestone.year && <p className="about-journey-year text-eyebrow m-0">{milestone.year}</p>}
          </div>
          <div className="about-journey-card-copy grid gap-6 min-[901px]:grid-cols-[1fr_1.4fr] min-[901px]:gap-16">
            <h3 className="heading-subsection m-0" id={`journey-${milestone.id}`}>{milestone.title}</h3>
            <div className="about-journey-description flex flex-col gap-6">
              {milestone.description.map((paragraph, paragraphIndex) => <p className="text-body m-0" key={paragraphIndex}>{index === milestones.length - 1
                ? paragraph.split(/(128\.5 years|9 professionals)/g).map((part, partIndex) => /^(128\.5 years|9 professionals)$/.test(part) ? <strong className="font-semibold" key={partIndex}>{part}</strong> : part)
                : paragraph}</p>)}
            </div>
          </div>
          <span className="about-journey-depth" aria-hidden="true" />
        </article>
      </li>)}
    </ol>
    </div>
  </section>;
}
