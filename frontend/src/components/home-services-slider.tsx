'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import GlassButton from './glass-button';
import { useRevealHydrated } from './reveal-hydration';
import './home-services.css';
import type { ServiceListingItem } from '@/lib/service-catalogue';

type PreviewPosition = { index: number; left: number; top: number; width: number; height: number };
type ServiceMotion = { previous: number; next: number; left: number; top: number; width: number; height: number; radius: number; previews: PreviewPosition[] };

export default function HomeServicesSlider({ services }: { services: ServiceListingItem[] }) {
  const section = useRef<HTMLElement>(null);
  const featured = useRef<HTMLAnchorElement>(null);
  useRevealHydrated(section);
  const held = useRef({ hovered: false, focused: false, visible: false, manualUntil: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const [motion, setMotion] = useState<ServiceMotion | null>(null);
  const [paused, setPaused] = useState(false);
  const current = services[active];
  const previews = Array.from({ length: Math.min(2, services.length - 1) }, (_, index) => (active + index + 1) % services.length);

  const choose = useCallback((index: number, source?: HTMLElement) => {
    const next = (index + services.length) % services.length;
    const previous = activeIndex.current;
    if (next === previous) return;
    held.current.manualUntil = performance.now() + 5000;
    const offset = (next - previous + services.length) % services.length;
    const previewCards = Array.from(section.current?.querySelectorAll<HTMLElement>('.home-service-preview') || []);
    const preview = source || previewCards[offset === 2 ? 1 : 0];
    const bounds = preview?.getBoundingClientRect();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setMotion(!reduced && bounds?.width && bounds.height ? {
      previous, next, left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height,
      radius: parseFloat(getComputedStyle(preview!).borderTopLeftRadius) || 0,
      previews: previewCards.map((card, slot) => {
        const box = card.getBoundingClientRect();
        return { index: (previous + slot + 1) % services.length, left: box.left, top: box.top, width: box.width, height: box.height };
      }),
    } : null);
    activeIndex.current = next;
    setActive(next);
  }, [services.length]);

  useLayoutEffect(() => {
    const image = featured.current;
    if (!motion || !image) return;
    const layers = image.querySelectorAll<HTMLElement>('.home-service-photo');
    const incoming = layers[motion.next];
    const outgoing = layers[motion.previous];
    if (!incoming || !outgoing) return;
    const target = image.getBoundingClientRect();
    if (!target.width || !target.height) return;
    const radius = getComputedStyle(image).getPropertyValue('--service-radius').trim() || '0px';
    const options: KeyframeAnimationOptions = { duration: 1800, easing: 'cubic-bezier(.45, 0, .2, 1)' };
    const enter = incoming.animate([
      { left: `${motion.left - target.left}px`, top: `${motion.top - target.top}px`, width: `${motion.width}px`, height: `${motion.height}px`, borderRadius: `${motion.radius}px` },
      { left: '0px', top: '0px', width: `${target.width}px`, height: `${target.height}px`, borderRadius: radius },
    ], options);
    const leave = outgoing.animate([
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      { transform: `translate3d(${-target.width * .35}px, ${-target.height * .45}px, 0) scale(.22)`, opacity: 0 },
    ], options);
    const direction = (motion.next - motion.previous + services.length) % services.length === services.length - 1 ? -1 : 1;
    const previewAnimations = Array.from(section.current?.querySelectorAll<HTMLElement>('.home-service-preview') || []).map((card, slot) => {
      const index = (motion.next + slot + 1) % services.length;
      const previous = motion.previews.find(item => item.index === index);
      const destination = card.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(card.parentElement!).columnGap) || 18;
      const entryOffset = direction * (destination.width + gap);
      return previous ? card.animate([
        { transform: `translate3d(${previous.left - destination.left}px, ${previous.top - destination.top}px, 0)`, opacity: 1 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ], options) : card.animate([
        { transform: `translate3d(${entryOffset}px, 0, 0)`, opacity: 1 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ], options);
    });
    const settle = () => setMotion(current => current === motion ? null : current);
    Promise.all([enter.finished, leave.finished]).then(settle).catch(() => { /* Replaced transitions are cancelled on rapid navigation. */ });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const preferenceChanged = () => { if (reduced.matches) settle(); };
    reduced.addEventListener('change', preferenceChanged);
    window.addEventListener('resize', settle);
    return () => {
      enter.cancel();
      leave.cancel();
      previewAnimations.forEach(animation => animation.cancel());
      reduced.removeEventListener('change', preferenceChanged);
      window.removeEventListener('resize', settle);
    };
  }, [motion, services.length]);

  useEffect(() => {
    const image = featured.current;
    const root = section.current;
    if (!image || !root) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let current = 1;
    let target = 1;
    let previousTime = 0;
    let initialized = false;

    function paint() {
      image!.style.setProperty('--service-reveal-inset', `${(1 - current) * 14}%`);
      image!.style.setProperty('--service-reveal-rounding', `${(1 - current) * 24}px`);
    }
    function animate(time: number) {
      frame = 0;
      const elapsed = previousTime ? Math.min(64, time - previousTime) : 1000 / 60;
      previousTime = time;
      current = Math.abs(target - current) < .0001 ? target : current + (target - current) * (1 - Math.exp(-elapsed / 110));
      paint();
      if (Math.abs(target - current) > .0001) frame = requestAnimationFrame(animate);
    }
    function measure() {
      if (!image) return;
      if (reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        current = target = 1;
        paint();
        return;
      }
      const top = image.getBoundingClientRect().top;
      target = image.contains(document.activeElement) ? 1 : Math.min(1, Math.max(0, (window.innerHeight * .95 - top) / (window.innerHeight * .65)));
      if (!initialized) { current = target; initialized = true; paint(); }
      if (!frame) { previousTime = 0; frame = requestAnimationFrame(animate); }
    }

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(root);
    sizes.observe(image);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    image.addEventListener('focusin', measure);
    image.addEventListener('focusout', measure);
    reduced.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      image.removeEventListener('focusin', measure);
      image.removeEventListener('focusout', measure);
      reduced.removeEventListener('change', measure);
      image.style.removeProperty('--service-reveal-inset');
      image.style.removeProperty('--service-reveal-rounding');
    };
  }, []);

  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(entries => { held.current.visible = entries[0].isIntersecting; }, { threshold: .2 });
    observer.observe(node);
    let timer: ReturnType<typeof setInterval> | undefined;
    function start() {
      clearInterval(timer);
      if (paused || preference.matches || services.length < 2) return;
      timer = setInterval(() => {
        const state = held.current;
        if (state.visible && !state.hovered && !state.focused && performance.now() >= state.manualUntil) choose(activeIndex.current + 1);
      }, 5000);
    }
    start();
    preference.addEventListener('change', start);
    return () => { clearInterval(timer); observer.disconnect(); preference.removeEventListener('change', start); };
  }, [paused, choose, services.length]);

  return <section ref={section} data-reveal-scope className="home-services" aria-labelledby="home-services-title"
    onPointerEnter={event => { if (event.pointerType === 'mouse') held.current.hovered = true; }}
    onPointerLeave={() => { held.current.hovered = false; }}
    onFocusCapture={() => { held.current.focused = true; }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) held.current.focused = false; }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); choose(active + (event.key === 'ArrowRight' ? 1 : -1)); }
    }}>
    <header className="home-services-header">
      <p className="home-services-label">Our Services<span aria-hidden="true" /></p>
      <h2 id="home-services-title">Expertise that moves you forward.</h2>
    </header>
    <div className="home-services-showcase" aria-roledescription="carousel" aria-label="Our services">
      <Link ref={featured} href={`/services/${encodeURIComponent(current.slug)}`} className="home-service-featured" data-transitioning={motion ? 'true' : undefined} aria-label={`Explore ${current.title}`}
        onTouchStart={event => { const point = event.touches[0]; touch.current = { x: point.clientX, y: point.clientY }; swiped.current = false; }}
        onTouchEnd={event => {
          if (!touch.current) return;
          const point = event.changedTouches[0];
          const dx = point.clientX - touch.current.x;
          const dy = point.clientY - touch.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; choose(active + (dx < 0 ? 1 : -1)); }
          touch.current = null;
        }}
        onClick={event => { if (swiped.current) { event.preventDefault(); swiped.current = false; } }}>
        {services.map((service, index) => <span key={service.slug} className="home-service-photo" data-active={active === index ? 'true' : undefined} data-outgoing={motion?.previous === index ? 'true' : undefined} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={service.image} alt="" width={1600} height={1200} loading="lazy" decoding="async" onError={event => { if (!event.currentTarget.src.endsWith('/images/project-processing-hd.jpg')) event.currentTarget.src = '/images/project-processing-hd.jpg'; }} style={{ objectPosition: service.position }} />
        </span>)}
        <span className="home-service-featured-link">Explore service<ArrowRight size={19} aria-hidden="true" /></span>
      </Link>
      <div className="home-service-sidebar">
        <div className="home-service-details">
          <div className="home-service-detail-top">
            <div className="home-service-title" aria-live="polite" aria-atomic="true"><h3 key={current.title}>{current.title}</h3></div>
            <div className="home-services-controls" aria-label="Service carousel controls">
              <button type="button" aria-label="Previous service" disabled={services.length < 2} onClick={() => choose(active - 1)}><ArrowLeft size={18} aria-hidden="true" /></button>
              <button type="button" aria-label="Next service" disabled={services.length < 2} onClick={() => choose(active + 1)}><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          </div>
          <p>{current.summary}</p>
          <div className="home-service-detail-bottom">
            <GlassButton className="home-services-link" href="/services">Explore all services<ArrowRight size={18} aria-hidden="true" /></GlassButton>
            <div className="home-service-playback">
              <span aria-label={`Service ${active + 1} of ${services.length}`}>{String(active + 1).padStart(2, '0')}<span aria-hidden="true"> / {String(services.length).padStart(2, '0')}</span></span>
              <button type="button" aria-label={paused ? 'Play service auto-slide' : 'Pause service auto-slide'} aria-pressed={paused} disabled={services.length < 2} onClick={() => setPaused(value => !value)}>{paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}</button>
            </div>
          </div>
        </div>
        <div className="home-service-previews" aria-label="Upcoming services">
          {previews.map((index, slot) => <button type="button" key={slot} className="home-service-preview" onClick={event => choose(index, event.currentTarget)} aria-label={`Show ${services[index].title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={services[index].title} src={services[index].image} alt="" width={800} height={600} loading="lazy" decoding="async" onError={event => { if (!event.currentTarget.src.endsWith('/images/project-processing-hd.jpg')) event.currentTarget.src = '/images/project-processing-hd.jpg'; }} style={{ objectPosition: services[index].position }} />
            <span>{services[index].title}</span>
          </button>)}
        </div>
      </div>
    </div>
  </section>;
}
