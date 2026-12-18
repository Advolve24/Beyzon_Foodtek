'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import GlassButton from './glass-button';
import { useRevealHydrated } from './reveal-hydration';
import './home-portfolio-grid.css';
import { mediaWithPreviews, portfolioPreviews } from '@/lib/home-media-previews';

type PortfolioItem = { id: string; title: string; image: string; href: string };

export default function HomePortfolioGrid({ items: publishedItems, error }: { items: PortfolioItem[]; error?: string }) {
  const items = mediaWithPreviews(publishedItems, portfolioPreviews, error);
  const scene = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const geometry = useRef({ step: 0, distance: 0 });
  const [active, setActive] = useState(0);
  useRevealHydrated(section);
  const current = items[active] || items[0];

  useEffect(() => {
    const wrapper = scene.current;
    const stage = section.current;
    const viewport = rail.current;
    const track = viewport?.querySelector<HTMLElement>('.home-portfolio-film-track');
    if (!wrapper || !stage || !viewport || !track || !items.length) return;
    const desktop = window.matchMedia('(min-width: 1024px) and (min-height: 650px) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animation = 0;
    let target = 0;
    let position = viewport.scrollTop;
    let previousTime = 0;

    function animate(time: number) {
      animation = 0;
      if (!track || !geometry.current.distance) return;
      const elapsed = previousTime ? Math.min(64, time - previousTime) : 1000 / 60;
      previousTime = time;
      const difference = target - position;
      position = Math.abs(difference) < .1 ? target : position + difference * (1 - Math.exp(-elapsed / 130));
      track.style.transform = `translate3d(0, ${-position}px, 0)`;
      updateActive(position);
      if (Math.abs(target - position) > .1) animation = requestAnimationFrame(animate);
    }
    function syncScroll() {
      if (!wrapper || !geometry.current.distance) return;
      const top = wrapper.getBoundingClientRect().top + window.scrollY;
      const progress = Math.min(1, Math.max(0, (window.scrollY - top) / geometry.current.distance));
      target = progress * geometry.current.step * (items.length - 1);
      if (!animation) { previousTime = 0; animation = requestAnimationFrame(animate); }
    }
    function measure() {
      if (!wrapper || !viewport || !stage) return;
      const card = viewport.querySelector<HTMLElement>('.home-portfolio-film-card');
      if (!card) return;
      const gap = 12;
      viewport.style.setProperty('--portfolio-rail-padding', `${Math.max(0, (viewport.clientHeight - card.offsetHeight) / 2)}px`);
      const sticky = desktop.matches && !reduced.matches && items.length > 1;
      const wasSticky = geometry.current.distance > 0;
      if (sticky && !wasSticky) { position = viewport.scrollTop; viewport.scrollTop = 0; }
      geometry.current = { step: card.offsetHeight + gap, distance: sticky ? Math.max(300, window.innerHeight * .5) * (items.length - 1) : 0 };
      wrapper.toggleAttribute('data-portfolio-sticky', sticky);
      if (sticky) wrapper.style.height = `${stage.offsetHeight + geometry.current.distance}px`;
      else {
        wrapper.style.removeProperty('height');
        track?.style.removeProperty('transform');
        if (wasSticky) viewport.scrollTop = position;
      }
      syncScroll();
    }
    function updateActive(offset: number) {
      if (!viewport || !geometry.current.step) return;
      setActive(Math.min(items.length - 1, Math.max(0, Math.round(offset / geometry.current.step))));
    }
    function onRailScroll() {
      if (viewport && !geometry.current.distance) updateActive(viewport.scrollTop);
    }
    function skipOutsideFrame(event: WheelEvent) {
      if (!wrapper || !frame.current || !geometry.current.distance || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const bounds = wrapper.getBoundingClientRect();
      if (bounds.top > 1 || bounds.bottom < window.innerHeight - 1) return;
      const box = frame.current.getBoundingClientRect();
      if (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom) {
        event.preventDefault();
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
        window.scrollBy({ top: delta, behavior: 'instant' });
        return;
      }
      event.preventDefault();
      const top = bounds.top + window.scrollY;
      window.scrollTo({ top: event.deltaY > 0 ? top + wrapper.offsetHeight : Math.max(0, top - window.innerHeight), behavior: 'instant' });
    }

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(stage);
    viewport.addEventListener('scroll', onRailScroll, { passive: true });
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', measure);
    stage.addEventListener('wheel', skipOutsideFrame, { passive: false });
    desktop.addEventListener('change', measure);
    reduced.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(animation);
      sizes.disconnect();
      viewport.removeEventListener('scroll', onRailScroll);
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', measure);
      stage.removeEventListener('wheel', skipOutsideFrame);
      desktop.removeEventListener('change', measure);
      reduced.removeEventListener('change', measure);
      geometry.current = { step: 0, distance: 0 };
      wrapper.removeAttribute('data-portfolio-sticky');
      wrapper.style.removeProperty('height');
      track.style.removeProperty('transform');
    };
  }, [items.length, error]);

  useEffect(() => {
    const menu = list.current;
    const selected = menu?.querySelector<HTMLElement>('[aria-current="true"]');
    if (menu && selected) menu.scrollTop = Math.max(0, selected.offsetTop - menu.offsetTop - menu.clientHeight / 2 + selected.offsetHeight / 2);
  }, [active]);

  function choose(index: number) {
    const top = scene.current ? scene.current.getBoundingClientRect().top + window.scrollY : 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (geometry.current.distance) {
      window.scrollTo({ top: top + index / (items.length - 1) * geometry.current.distance, behavior: 'smooth' });
    } else rail.current?.scrollTo({ top: index * geometry.current.step, behavior: reduced ? 'instant' : 'smooth' });
  }

  return <div ref={scene} className="home-portfolio-scene"><section ref={section} data-reveal-scope className="home-portfolio-showcase" aria-labelledby="home-product-portfolio-title">
    <header className="home-portfolio-introduction">
      <p>Product Portfolio<span aria-hidden="true" /></p>
      <h2 id="home-product-portfolio-title">Made possible. Made with Beyzon.</h2>
      <p className="home-portfolio-description">Thoughtful engineering, brought to life across the food we make every day.</p>
    </header>
    <>
      <div ref={rail} className="home-portfolio-film" tabIndex={0} role="region" aria-label="Product Portfolio images. Scroll to explore categories.">
        <div className="home-portfolio-film-track">
          {items.map((item, index) => <Link key={item.id} href={item.href} className="home-portfolio-film-card" data-active={active === index ? 'true' : undefined} tabIndex={active === index ? 0 : -1} aria-label={`Explore ${item.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image || '/images/project-processing-hd.jpg'} alt={item.title} width={1000} height={650} loading="lazy" decoding="async" onError={event => {
              if (!event.currentTarget.src.endsWith('/images/project-processing-hd.jpg')) event.currentTarget.src = '/images/project-processing-hd.jpg';
            }} />
          </Link>)}
        </div>
      </div>
      <div ref={frame} className="home-portfolio-window">
        <div className="home-portfolio-selection">
          <nav ref={list} className="home-portfolio-category-list" aria-label="Choose a Product Portfolio category">
            {items.map((item, index) => <button key={item.id} type="button" aria-current={active === index ? 'true' : undefined} onClick={() => choose(index)}>{item.title}{active === index && <span>{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>}</button>)}
          </nav>
          {current && <GlassButton className="home-portfolio-category-link" href={current.href}>Explore category<ArrowUpRight size={18} aria-hidden="true" /></GlassButton>}
        </div>
        <span className="home-portfolio-frame-caption" aria-hidden="true">Scroll to discover</span>
      </div>
      <span className="home-portfolio-frame-label">Food. Possibilities. Progress.</span>
      <p className="sr-only" role="status" aria-live="polite">{current?.title}</p>
      {items === portfolioPreviews && <p className="sr-only" role="status">Showing portfolio preview images until published categories are available.</p>}
    </>
  </section></div>;
}
