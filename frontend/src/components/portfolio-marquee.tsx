'use client';
import GlassButton from './glass-button';
import { useRevealHydrated } from './reveal-hydration';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { normalizeRichText } from '@/lib/rich-text';
import { ArrowRight, ArrowUpRight, Layers3, Pause, Play } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import './portfolio-marquee.css';
import { mediaWithPreviews, portfolioPreviews } from '@/lib/home-media-previews';

gsap.registerPlugin(useGSAP);

type PortfolioItem = { id: string; title: string; image: string; href: string; description?: string };
const cardWidth = 'w-[220px] sm:w-[300px] lg:w-[360px]';

export function MarqueeRow({ items, row, paused, label }: { items: PortfolioItem[]; row: number; paused: boolean; label?: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Tween | null>(null);
  const held = useRef({ paused, hover: false, focus: false });

  function syncPlayback() {
    const tween = animation.current;
    if (tween) gsap.to(tween, { timeScale: Object.values(held.current).some(Boolean) ? 0 : 1, duration: .4, overwrite: true });
  }

  useEffect(() => {
    held.current.paused = paused;
    syncPlayback();
  }, [paused]);

  useGSAP(() => {
    const root = viewport.current;
    const belt = track.current;
    const original = group.current;
    if (!root || !belt || !original) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const originals = Array.from(original.children);
    let extraCards: Element[] = [];
    let duplicate: HTMLElement | null = null;
    let lastWidth = 0;

    function clear() {
      if (animation.current) {
        gsap.killTweensOf(animation.current);
        animation.current.kill();
        animation.current = null;
      }
      duplicate?.remove();
      duplicate = null;
      extraCards.forEach(card => card.remove());
      extraCards = [];
      gsap.set(belt, { clearProps: 'transform' });
    }

    function clone(node: Element) {
      const copy = node.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      copy.dataset.portfolioCopy = 'true';
      copy.querySelectorAll('a').forEach(link => link.tabIndex = -1);
      if (copy.matches('a')) copy.tabIndex = -1;
      return copy;
    }

    function build() {
      clear();
      if (preference.matches || !root!.clientWidth) return;
      // A complete sequence must cover the viewport before it can be looped.
      while (original!.getBoundingClientRect().width < root!.clientWidth) {
        const previousWidth = original!.getBoundingClientRect().width;
        for (const card of originals) {
          const copy = clone(card);
          original!.append(copy);
          extraCards.push(copy);
        }
        // Hidden containers or a changing media query must never block the page.
        if (original!.getBoundingClientRect().width <= previousWidth) break;
      }
      const distance = original!.getBoundingClientRect().width;
      duplicate = clone(original!);
      belt!.append(duplicate);
      animation.current = gsap.fromTo(belt, { x: row === 1 ? -distance : 0 }, {
        x: row === 1 ? 0 : -distance,
        duration: distance / [32, 23, 28][row % 3],
        ease: 'none', repeat: -1,
      });
      animation.current.timeScale(Object.values(held.current).some(Boolean) ? 0 : 1);
    }

    build();
    const observer = new ResizeObserver(() => {
      const width = root.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      build();
    });
    observer.observe(root);
    preference.addEventListener('change', build);
    return () => { observer.disconnect(); preference.removeEventListener('change', build); clear(); };
  }, { scope: viewport, dependencies: [items, row], revertOnUpdate: true });

  return <div ref={viewport} data-svc-parallax className="home-portfolio-row" role="group" aria-label={label ?? `Product Portfolio row ${row + 1}`}
    onPointerEnter={event => { if (event.pointerType === 'mouse') { held.current.hover = true; syncPlayback(); } }}
    onPointerLeave={() => { held.current.hover = false; syncPlayback(); }}
    onFocusCapture={event => {
      held.current.focus = true;
      syncPlayback();
      const target = event.target;
      requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }));
    }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) { held.current.focus = false; event.currentTarget.scrollLeft = 0; syncPlayback(); } }}>
    <div ref={track} className={`home-portfolio-track flex w-max`}>
      <div ref={group} className={`home-portfolio-group flex w-max shrink-0 gap-3 pr-3 sm:gap-4 sm:pr-4`}>
        {items.map(item => <Link key={item.id} href={item.href} className={`home-portfolio-card ${cardWidth} relative flex h-[170px] shrink-0 items-end overflow-hidden rounded-2xl sm:h-[210px] lg:h-[240px]`}>
          <div className="home-portfolio-placeholder" aria-hidden="true"><Layers3 size={48} strokeWidth={.7} /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image || '/images/project-processing-hd.jpg'} alt="" loading="lazy" decoding="async" width={640} height={420} className="home-portfolio-image" onError={event => { if (!event.currentTarget.src.endsWith('/images/project-processing-hd.jpg')) event.currentTarget.src = '/images/project-processing-hd.jpg'; }} />
          <div className={`home-portfolio-caption relative z-10 flex w-full items-end justify-between gap-4 p-5 sm:p-6`}>
            <h3>{item.title}</h3>{item.description && <div className="svc-rich" dangerouslySetInnerHTML={{ __html: normalizeRichText(item.description, 3) }} />}<span className="home-portfolio-arrow"><ArrowUpRight size={19} aria-hidden="true" /></span>
          </div>
        </Link>)}
      </div>
    </div>
  </div>;
}

export default function PortfolioMarquee({ items: publishedItems, error, heading, description, headingId = 'home-product-portfolio-title', rowCount = 2 }: { items: PortfolioItem[]; error?: string; heading?: string; description?: string; headingId?: string; rowCount?: number }) {
  const items = mediaWithPreviews<PortfolioItem>(publishedItems, portfolioPreviews, error);
  const section = useRef<HTMLElement>(null);
  useRevealHydrated(section);
  const [paused, setPaused] = useState(false);
  // Keep every entry and balance them across the requested rows, including small portfolios.
  const rows = useMemo(() => Array.from({ length: rowCount }, (_, row) => {
    const entries = items.filter((_, index) => index % rowCount === row);
    return entries.length ? entries : items.length ? [items[row % items.length]] : [];
  }), [items, rowCount]);

  return <section ref={section} data-reveal-scope className={`home-portfolio-section py-12 sm:py-16 lg:py-20`} aria-labelledby={heading === '' ? undefined : headingId}>
    <div className="mb-8 flex flex-col justify-between gap-7 px-[5%] sm:mb-10 lg:flex-row lg:items-end lg:px-[8%]">
      <div>
        <p className="home-portfolio-eyebrow">Product Portfolio<span aria-hidden="true" /></p>
        {heading !== '' && <h2 id={headingId} className="home-portfolio-heading">{heading ?? <>Made possible.<br />Made with Beyzon.</>}</h2>}
      </div>
      <div className="max-w-[440px]">
        <div className="home-portfolio-intro" dangerouslySetInnerHTML={{ __html: normalizeRichText(description ?? 'Discover our Product Portfolio. Thoughtful engineering, brought to life across the food we make every day.', 3) }} />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <GlassButton href="/product-portfolio" className="home-portfolio-link">Explore Product Portfolio<ArrowRight size={18} aria-hidden="true" /></GlassButton>
          {items.length > 0 && <button type="button" className="home-portfolio-pause" aria-label={paused ? 'Play Product Portfolio animation' : 'Pause Product Portfolio animation'} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}</button>}
        </div>
      </div>
    </div>
    <div className={`home-portfolio-marquee flex flex-col gap-3 sm:gap-4`}>
      {rows.map((entries, row) => <MarqueeRow key={row} items={entries} row={row} paused={paused} />)}
    </div>
    {items === portfolioPreviews && <p className="sr-only" role="status">Showing portfolio preview images until published categories are available.</p>}
  </section>;
}
