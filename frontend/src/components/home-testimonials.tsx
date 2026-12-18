'use client';

import { useEffect, useRef } from 'react';
import { useRevealHydrated } from './reveal-hydration';
import './home-testimonials.css';

const testimonials = [
  { quote: 'A practical perspective on our manufacturing challenges, with a clear path from the first conversation to the factory floor.', role: 'Operations team', sector: 'Food manufacturing', initials: 'OP' },
  { quote: 'The real value is in connecting the details — process, equipment, people and the way the whole facility works together.', role: 'Project team', sector: 'Plant development', initials: 'PM' },
  { quote: 'An approach that keeps productivity and product quality in the same conversation, with improvements built around everyday operations.', role: 'Quality team', sector: 'Manufacturing performance', initials: 'QA' },
];

export default function HomeTestimonials() {
  const section = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  useRevealHydrated(section);

  useEffect(() => {
    const slider = rail.current;
    if (!slider) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const originals = Array.from(slider.children);
    let copies: HTMLElement[] = [];
    let frame = 0;
    let lastTime = 0;
    let position = slider.scrollLeft;
    let written = position;
    let hovered = false;
    let focused = false;
    let touching = false;
    let visible = false;

    function clear() {
      cancelAnimationFrame(frame);
      copies.forEach(copy => copy.remove());
      copies = [];
      slider!.removeAttribute('data-auto-slide');
      lastTime = 0;
    }

    function tick(time: number) {
      if (!slider || !copies.length) return;
      const distance = copies[0].getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
      const elapsed = lastTime ? Math.min(time - lastTime, 64) : 0;
      lastTime = time;
      if (hovered || focused || touching || !visible || document.hidden) position = slider.scrollLeft;
      else if (distance > 0) {
        if (Math.abs(slider.scrollLeft - written) > 2) position = slider.scrollLeft;
        position = (position + elapsed * .02) % distance;
        slider.scrollLeft = position;
      }
      written = slider.scrollLeft;
      frame = requestAnimationFrame(tick);
    }

    function build() {
      clear();
      if (preference.matches) return;
      copies = originals.map(original => {
        const copy = original.cloneNode(true) as HTMLElement;
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('data-reveal-scope', '');
        copy.setAttribute('data-testimonial-copy', '');
        copy.removeAttribute('data-reveal-state');
        copy.removeAttribute('data-reveal-step');
        copy.inert = true;
        slider!.append(copy);
        return copy;
      });
      slider!.setAttribute('data-auto-slide', '');
      position = slider!.scrollLeft;
      written = position;
      frame = requestAnimationFrame(tick);
    }

    const onEnter = () => { hovered = true; };
    const onLeave = () => { hovered = false; touching = false; };
    const onFocus = () => { focused = true; };
    const onBlur = (event: FocusEvent) => { focused = event.relatedTarget instanceof Node && slider.contains(event.relatedTarget); };
    const onDown = () => { touching = true; };
    const onUp = () => { touching = false; };
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; });
    observer.observe(slider);
    slider.addEventListener('mouseenter', onEnter);
    slider.addEventListener('mouseleave', onLeave);
    slider.addEventListener('focusin', onFocus);
    slider.addEventListener('focusout', onBlur);
    slider.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    preference.addEventListener('change', build);
    build();
    return () => {
      clear();
      observer.disconnect();
      slider.removeEventListener('mouseenter', onEnter);
      slider.removeEventListener('mouseleave', onLeave);
      slider.removeEventListener('focusin', onFocus);
      slider.removeEventListener('focusout', onBlur);
      slider.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      preference.removeEventListener('change', build);
    };
  }, []);

  return <section ref={section} data-reveal-scope className="home-end-section home-end-testimonials" aria-labelledby="home-testimonials-title">
    <div className="home-end-section-top">
      <div><p className="home-end-eyebrow">Testimonials<span aria-hidden="true" /></p><h2 className="home-end-title" id="home-testimonials-title">Good partnerships.<br />Lasting impact.</h2></div>
      <p className="home-end-intro">Better manufacturing starts with understanding the people behind it.<span className="home-end-sample-note">Illustrative testimonials</span></p>
    </div>
    <div className="home-end-testimonial-viewport">
    <div ref={rail} className="home-end-testimonial-grid" role="list" tabIndex={0} aria-label="Testimonials, hover or focus to pause automatic scrolling">
      {testimonials.map(item => <figure className="home-end-testimonial" key={item.role} role="listitem">
        <span className="home-end-quote-mark" aria-hidden="true">“</span>
        <blockquote><p>{item.quote}</p></blockquote>
        <figcaption><span className="home-end-avatar" aria-hidden="true">{item.initials}</span><div><span className="home-end-person">{item.role}</span><span className="home-end-sector">{item.sector}</span></div></figcaption>
      </figure>)}
    </div>
    </div>
  </section>;
}
