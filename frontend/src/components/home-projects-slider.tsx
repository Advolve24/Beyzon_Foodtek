'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import GlassButton from './glass-button';
import 'swiper/css';
import './home-projects.css';
import { mediaWithPreviews, projectPreviews } from '@/lib/home-media-previews';

type Project = { id: string; title: string; description: string; image: string; href: string };

export default function HomeProjectsSlider({ projects, error }: { projects: Project[]; error?: string }) {
  const entries = mediaWithPreviews(projects, projectPreviews, error);
  const slider = useRef<SwiperInstance | null>(null);
  const scene = useRef<HTMLDivElement | null>(null);
  const section = useRef<HTMLElement | null>(null);
  const scrollDistance = useRef(0);
  const syncingFromScroll = useRef(false);
  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const featured = entries.slice(0, 4);
  const total = featured.length + 1;
  const current = featured[active];
  const hasDescription = !current || current.description.trim().toLowerCase() !== current.title.trim().toLowerCase();

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const wrapper = scene.current;
    const stage = section.current;
    if (!wrapper || !stage || !featured.length) return;
    const desktop = window.matchMedia('(min-width: 1024px) and (min-height: 650px) and (pointer: fine)');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    function syncSlide() {
      frame = 0;
      if (!scrollDistance.current || !wrapper || !slider.current) return;
      const top = wrapper.getBoundingClientRect().top + window.scrollY;
      const progress = Math.min(1, Math.max(0, (window.scrollY - top) / scrollDistance.current));
      const index = Math.round(progress * (total - 1));
      if (slider.current.activeIndex === index) return;
      syncingFromScroll.current = true;
      slider.current.slideTo(index);
      syncingFromScroll.current = false;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(syncSlide);
    }
    function measure() {
      if (!wrapper || !stage) return;
      const enabled = desktop.matches && !preference.matches;
      scrollDistance.current = enabled ? Math.max(320, window.innerHeight * .65) * (total - 1) : 0;
      wrapper.toggleAttribute('data-work-sticky', enabled);
      if (enabled) wrapper.style.height = `${stage.offsetHeight + scrollDistance.current}px`;
      else wrapper.style.removeProperty('height');
      schedule();
    }
    function skipFromOutsideGallery(event: WheelEvent) {
      if (!scrollDistance.current || !wrapper || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (event.target instanceof Element && event.target.closest('.home-work-gallery, .home-work-pagination')) return;
      const bounds = wrapper.getBoundingClientRect();
      if (bounds.top > 1 || bounds.bottom < window.innerHeight - 1) return;
      event.preventDefault();
      const top = bounds.top + window.scrollY;
      window.scrollTo({ top: event.deltaY > 0 ? top + wrapper.offsetHeight : Math.max(0, top - window.innerHeight), behavior: 'instant' });
    }
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(stage);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    stage.addEventListener('wheel', skipFromOutsideGallery, { passive: false });
    desktop.addEventListener('change', measure);
    preference.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      stage.removeEventListener('wheel', skipFromOutsideGallery);
      desktop.removeEventListener('change', measure);
      preference.removeEventListener('change', measure);
      scrollDistance.current = 0;
      wrapper.removeAttribute('data-work-sticky');
      wrapper.style.removeProperty('height');
    };
  }, [total, featured.length, error]);

  function handleSlideChange(instance: SwiperInstance) {
    setActive(instance.realIndex);
    if (syncingFromScroll.current || !scene.current || !scrollDistance.current) return;
    const top = scene.current.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY < top - 1 || window.scrollY > top + scrollDistance.current + 1) return;
    window.scrollTo({ top: top + instance.realIndex / (total - 1) * scrollDistance.current, behavior: 'instant' });
  }

  return <div className="home-work-scene" ref={scene}><section ref={section} className="home-work" aria-labelledby="home-work-title" aria-roledescription="carousel">
    <div className="home-work-header">
      <p className="home-work-eyebrow">Projects<span aria-hidden="true" /></p>
      <h2 id="home-work-title">Our work.</h2>
    </div>
    <>
      <div className="home-work-heading" aria-live="polite" aria-atomic="true">
        <h3 key={current?.id || 'all-projects'} className="heading-subsection">{current?.title || 'More possibilities. More projects.'}</h3>
        {hasDescription && <p key={`${current?.id || 'all-projects'}-description`} className="text-intro">{current?.description || 'Explore the facilities and production lines we help bring to life.'}</p>}
      </div>
      <div className="home-work-gallery">
        <Swiper
          className="home-work-slider"
          modules={[A11y, Keyboard]}
          centeredSlides
          direction="horizontal"
          loop={false}
          rewind={false}
          resistanceRatio={0}
          slidesPerView={1.18}
          spaceBetween={12}
          breakpoints={{ 640: { slidesPerView: 1.4, spaceBetween: 18 }, 1024: { slidesPerView: 1.6, spaceBetween: 24 } }}
          speed={reducedMotion ? 0 : 850}
          keyboard={{ enabled: true, onlyInViewport: true }}
          a11y={{ containerMessage: 'Featured projects', itemRoleDescriptionMessage: 'slide' }}
          onSwiper={instance => { slider.current = instance; }}
          onSlideChange={handleSlideChange}
        >
          {featured.map((project, index) => <SwiperSlide key={project.id}>
            {({ isActive }) => <Link className="home-work-card" href={project.href} tabIndex={isActive ? 0 : -1} aria-label={`View ${project.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="home-work-image" src={project.image || '/images/project-production-hd.jpg'} alt={project.title} width={2400} height={1350} loading="lazy" decoding="async" onError={event => {
                if (!event.currentTarget.src.endsWith('/images/project-production-hd.jpg')) event.currentTarget.src = '/images/project-production-hd.jpg';
              }} />
              <span className="home-work-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="home-work-view">View Project<ArrowRight size={18} aria-hidden="true" /></span>
            </Link>}
          </SwiperSlide>)}
          <SwiperSlide key="all-projects">
            {({ isActive }) => <div className="home-work-card home-work-card-all">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="home-work-image" src={featured[0]?.image || '/images/project-production-hd.jpg'} alt="" width={2400} height={1350} loading="lazy" decoding="async" onError={event => { if (!event.currentTarget.src.endsWith('/images/project-production-hd.jpg')) event.currentTarget.src = '/images/project-production-hd.jpg'; }} />
              <div className="home-work-overlay">
                <span className="home-work-overlay-eyebrow">Explore our portfolio</span>
                <p>See the bigger picture.</p>
                <GlassButton href="/projects" tone="light" className="home-work-cta" tabIndex={isActive ? 0 : -1}>View All Projects<ArrowRight size={20} aria-hidden="true" /></GlassButton>
              </div>
            </div>}
          </SwiperSlide>
        </Swiper>
        <button className="home-work-arrow home-work-prev" type="button" aria-label="Previous project" disabled={active === 0} onClick={() => slider.current?.slidePrev()}><ArrowLeft size={18} aria-hidden="true" /></button>
        <button className="home-work-arrow home-work-next" type="button" aria-label="Next project" disabled={active === total - 1} onClick={() => slider.current?.slideNext()}><ArrowRight size={18} aria-hidden="true" /></button>
      </div>
      <div className="home-work-pagination">
        <span className="home-work-count" aria-label={`Slide ${active + 1} of ${total}`}>{String(active + 1).padStart(2, '0')}<span aria-hidden="true"> / {String(total).padStart(2, '0')}</span></span>
        <div className="home-work-progress" role="group" aria-label="Choose a project slide">
          {Array.from({ length: total }, (_, index) => <button key={index} type="button" aria-label={index === featured.length ? 'View all projects slide' : `Show project ${index + 1}`} aria-current={active === index ? 'true' : undefined} onClick={() => slider.current?.slideTo(index)} />)}
        </div>
      </div>
      {entries === projectPreviews && <p className="sr-only" role="status">Showing project preview images until published projects are available.</p>}
    </>
  </section></div>;
}

