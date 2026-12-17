'use client';

import { useRef, useState, useEffect, useId, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';
import { asset } from '@/lib/content';
import { normalizeRichText } from '@/lib/rich-text';
import { validBullets, validItems, type ServiceItem, type ServiceSection } from '@/lib/service-view';
import CircularRevealButton from './circular-reveal-button';
import PortfolioMarquee from './portfolio-marquee';

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, SplitText);
export function ServiceRich({ value, className = '' }: { value?: string; className?: string }) {
  return value ? <div className={`svc-rich ${className}`} dangerouslySetInnerHTML={{ __html: normalizeRichText(value, 3) }} /> : null;
}
export function ServiceGeometry({ number }: { number?: number }) {
  return <div className="svc-geometry" aria-hidden="true"><svg viewBox="0 0 600 400" fill="none"><path data-svc-curve d="M-100 300C80-200 350 650 700 70M-100 330C80-170 350 680 700 100M-100 360C80-140 350 710 700 130" /><circle cx="300" cy="200" r="150" /><circle cx="300" cy="200" r="100" /><path d="M0 200H600M300 0V400" /></svg>{number !== undefined && <span>{String(number + 1).padStart(2, '0')}</span>}</div>;
}
export function ServiceMedia({ image, title = '', number, className = '' }: { image?: string; title?: string; number?: number; className?: string }) {
  return image ? <div className={`svc-media ${className}`} data-svc-mask><Image unoptimized src={asset(image)} alt={title} width={1200} height={850} sizes="(max-width: 700px) 100vw, 60vw" /></div> : <ServiceGeometry number={number} />;
}
export function useServiceMotion(scope: React.RefObject<HTMLDivElement | null>, dependency: unknown) {
  useGSAP(() => {
    const root = scope.current;
    if (!root) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const splits: SplitText[] = [];
      root.querySelectorAll<HTMLElement>('[data-svc-lines]').forEach(node => {
        splits.push(SplitText.create(node, { type: 'lines', autoSplit: true, onSplit(split) {
          return gsap.from(split.lines, { y: 32, opacity: .2, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: node, start: 'top 95%', once: true } });
        } }));
      });
      root.querySelectorAll<HTMLElement>('[data-svc-words]').forEach(node => {
        splits.push(SplitText.create(node, { type: 'words', aria: 'none', onSplit(split) {
          return gsap.fromTo(split.words, { opacity: .3 }, { opacity: 1, stagger: .08, ease: 'none', scrollTrigger: { trigger: node, start: 'top 85%', end: 'bottom 40%', scrub: .5 } });
        } }));
      });
      root.querySelectorAll<HTMLElement>('[data-svc-stagger]').forEach(node => {
        gsap.from(node.children, { y: 28, opacity: .25, stagger: { amount: Math.min(1.4, node.children.length * .1) }, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: node, start: 'top 90%', once: true } });
      });
      root.querySelectorAll<HTMLElement>('[data-svc-mask]').forEach(node => {
        gsap.fromTo(node, { clipPath: 'inset(12% 6% 12% 6% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: node, start: 'top 90%', once: true } });
      });
      root.querySelectorAll<HTMLElement>('[data-svc-parallax]').forEach(node => {
        gsap.fromTo(node, { y: -14 }, { y: 14, ease: 'none', scrollTrigger: { trigger: node, start: 'top bottom', end: 'bottom top', scrub: .8 } });
      });
      root.querySelectorAll<SVGPathElement>('[data-svc-curve]').forEach(node => {
        const length = node.getTotalLength();
        gsap.fromTo(node, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: node, start: 'top 95%', once: true } });
      });
      const observer = new ResizeObserver(() => ScrollTrigger.refresh());
      observer.observe(root);
      return () => { observer.disconnect(); splits.forEach(split => split.revert()); };
    });
    return () => media.revert();
  }, { scope, dependencies: [dependency], revertOnUpdate: true });
}
function ItemDetail({ item, index, bullets = false }: { item: ServiceItem; index: number; bullets?: boolean }) {
  return <><div className="svc-card-copy"><span className="svc-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><h3>{item.title}</h3><ServiceRich value={item.description} />{bullets && <ul data-svc-stagger>{validBullets(item.bulletPoints).map((point, i) => <li key={i}>{point}</li>)}</ul>}</div><ServiceMedia image={item.image} title={item.title} number={index} /></>;
}
export function HorizontalStackingCards({ items: source }: { items: ServiceItem[] }) {
  const items = validItems(source);
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; scroll: number } | null>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const move = (index: number) => {
    const root = rail.current; const target = root?.children[index] as HTMLElement | undefined;
    if (!root || !target) return;
    root.scrollTo({ left: target.offsetLeft - (root.children[0] as HTMLElement).offsetLeft, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const sync = () => {
    const root = rail.current; if (!root) return;
    const max = root.scrollWidth - root.clientWidth;
    setProgress(max > 0 ? root.scrollLeft / max : 1);
    const first = (root.children[0] as HTMLElement)?.offsetLeft || 0;
    const distances = Array.from(root.children).map(node => Math.abs((node as HTMLElement).offsetLeft - first - root.scrollLeft));
    setActive(distances.indexOf(Math.min(...distances)));
  };
  useEffect(() => { const node = rail.current; if (!node) return; const observer = new ResizeObserver(sync); observer.observe(node); return () => observer.disconnect(); }, [items.length]);
  return <div className="svc-horizontal"><div ref={rail} className="svc-horizontal-rail" tabIndex={0} role="region" aria-label="Service scope cards" onScroll={sync} onKeyDown={event => {
    const next = event.key === 'ArrowRight' ? Math.min(items.length - 1, active + 1) : event.key === 'ArrowLeft' ? Math.max(0, active - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : null;
    if (next !== null) { event.preventDefault(); move(next); }
  }} onPointerDown={event => { if (event.pointerType !== 'mouse' || event.button !== 0) return; drag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft }; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.dragging = 'true'; }} onPointerMove={event => { if (drag.current) event.currentTarget.scrollLeft = drag.current.scroll + drag.current.x - event.clientX; }} onPointerUp={event => { drag.current = null; delete event.currentTarget.dataset.dragging; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={event => { drag.current = null; delete event.currentTarget.dataset.dragging; }}>
    {items.map((item, index) => <article className="svc-horizontal-card" key={index}><ItemDetail item={item} index={index} /></article>)}
  </div><div className="svc-controls"><span aria-live="polite">{active + 1} / {items.length}</span><progress aria-label="Scope progress" value={progress} max={1} /><button type="button" disabled={active <= 0} aria-label="Previous scope item" onClick={() => move(Math.max(0, active - 1))}><ArrowLeft /></button><button type="button" disabled={progress >= .999 || items.length === 1} aria-label="Next scope item" onClick={() => move(Math.min(items.length - 1, active + 1))}><ArrowRight /></button></div></div>;
}
export function InteractiveIndex({ items: source, categories = false }: { items: ServiceItem[]; categories?: boolean }) {
  const items = validItems(source);
  const [selection, setActive] = useState(0);
  const active = Math.min(selection, items.length - 1);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from(root.current?.querySelectorAll('[data-active="true"] .svc-card-copy > *, [data-active="true"] .svc-media') || [], { x: 22, opacity: .3, duration: .6, stagger: .07, ease: 'power3.out' });
  }, { scope: root, dependencies: [active, items.length], revertOnUpdate: true });
  return <div ref={root} className={`svc-index ${categories ? 'svc-side-stack' : ''}`}><div role="tablist" aria-label={categories ? 'Categories' : 'Service scope'} aria-orientation="vertical" className="svc-index-nav">{items.map((item, index) => <button type="button" role="tab" id={`${id}-tab-${index}`} key={index} aria-selected={active === index} tabIndex={active === index ? 0 : -1} aria-controls={`${id}-panel-${index}`} onClick={() => setActive(index)} onKeyDown={event => {
    const next = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? (index + 1) % items.length : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? (index - 1 + items.length) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : null;
    if (next !== null) { event.preventDefault(); setActive(next); document.getElementById(`${id}-tab-${next}`)?.focus(); }
  }}><span>{String(index + 1).padStart(2, '0')}</span>{item.title}<ArrowRight aria-hidden="true" /></button>)}</div><div className="svc-index-panels">{items.map((item, index) => <article role="tabpanel" tabIndex={0} id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={active !== index} data-active={active === index} key={index} className="svc-index-card"><ItemDetail item={item} index={index} bullets={categories} /></article>)}</div></div>;
}
export function FullscreenCardReveal({ items: source }: { items: ServiceItem[] }) {
  const items = validItems(source);
  const [expanded, setExpanded] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const { contextSafe } = useGSAP({ scope: root });
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let width = node.clientWidth;
    const observer = new ResizeObserver(() => {
      if (node.clientWidth === width) return;
      width = node.clientWidth;
      // Finish an in-flight Flip before a new responsive grid takes over.
      Flip.killFlipsOf(node.querySelectorAll('.svc-flip-card'), true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const expand = (index: number) => {
    const cards = root.current?.querySelectorAll('.svc-flip-card');
    if (!cards) return;
    const state = Flip.getState(cards);
    flushSync(() => setExpanded(old => old === index ? null : index));
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) contextSafe(() => Flip.from(state, { duration: .8, ease: 'power3.inOut', nested: true, onComplete: () => ScrollTrigger.refresh() }))();
  };
  return <div ref={root} className="svc-flip-grid">{items.map((item, index) => <article className={`svc-flip-card ${expanded === index ? 'is-expanded' : ''}`} key={index}><button type="button" className="svc-expand" aria-expanded={expanded === index} aria-controls={`${id}-${index}`} onClick={() => expand(index)}>{expanded === index ? <Minus /> : <Plus />}<span>{expanded === index ? 'Collapse' : 'Expand'} {item.title}</span></button><div id={`${id}-${index}`} className="svc-flip-content"><ItemDetail item={item} index={index} bullets /></div></article>)}</div>;
}
export function StickyLayeredCards({ items: source }: { items: ServiceItem[] }) {
  const items = validItems(source);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cards = root.current?.querySelectorAll<HTMLElement>('.svc-layered-card');
    if (!cards) return;
    const sync = () => cards.forEach(card => { card.dataset.sticky = String(card.offsetHeight < window.innerHeight - 140); });
    const observer = new ResizeObserver(sync);
    cards.forEach(card => observer.observe(card));
    window.addEventListener('resize', sync);
    sync();
    return () => { observer.disconnect(); window.removeEventListener('resize', sync); };
  }, [items.length]);
  return <div ref={root} className="svc-layered">{items.map((item, index) => <article className={`svc-layered-card ${index % 2 ? 'svc-inverse' : ''}`} key={index}><ItemDetail item={item} index={index} bullets /></article>)}</div>;
}
export function ContentList({ section }: { section: ServiceSection }) {
  const items = validBullets(section.bulletPoints);
  return <div className={`svc-list-layout ${section.image ? 'has-media' : ''}`}><ol className={section.layout === 'numberedGrid' ? 'svc-numbered-grid' : 'svc-technical-list'} data-svc-stagger>{items.map((point, index) => <li key={index}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><p>{point}</p></li>)}</ol>{section.image && <ServiceMedia image={section.image} title={section.heading} />}</div>;
}
export function IntegratedApproach({ section }: { section: ServiceSection }) {
  return <div className={`svc-approach ${section.layout === 'wordHighlight' ? 'svc-word-highlight' : ''}`}><div {...(section.layout === 'wordHighlight' ? { 'data-svc-words': true } : {})}><ServiceRich value={section.description} /></div><ServiceMedia image={section.image} title={section.heading} /></div>;
}
export function StickyNumberJourney({ steps: source }: { steps: ServiceItem[] }) {
  const steps = validItems(source);
  const root = useRef<HTMLDivElement>(null);
  const [selection, setActive] = useState(0);
  const active = Math.min(selection, steps.length - 1);
  useGSAP(() => {
    root.current?.querySelectorAll<HTMLElement>('[data-svc-step]').forEach((node, index) => {
      ScrollTrigger.create({ trigger: node, start: 'top 55%', end: 'bottom 55%', onEnter: () => setActive(index), onEnterBack: () => setActive(index) });
    });
  }, { scope: root, dependencies: [steps.length], revertOnUpdate: true });
  const navigate = (index: number) => { root.current?.querySelectorAll<HTMLElement>('[data-svc-step]')[index]?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); };
  return <div ref={root} className="svc-journey"><aside><div className="svc-rolling-number" style={{ '--svc-digits': Math.max(2, String(steps.length).length) } as CSSProperties} aria-hidden="true"><span style={{ transform: `translateY(-${active * 100 / steps.length}%)` }}>{steps.map((_, index) => <b key={index}>{String(index + 1).padStart(2, '0')}</b>)}</span></div><progress value={active + 1} max={steps.length} aria-label="Journey progress" /><nav aria-label="Journey steps">{steps.map((step, index) => <button type="button" key={index} aria-current={active === index ? 'step' : undefined} onClick={() => navigate(index)} aria-label={`Go to step ${index + 1}: ${step.title}`}>{String(index + 1).padStart(2, '0')}</button>)}</nav></aside><ol>{steps.map((step, index) => <li key={index} data-svc-step><span className="svc-step-label">Step {String(index + 1).padStart(2, '0')}</span><h3>{step.title}</h3><ServiceRich value={step.description} /></li>)}</ol></div>;
}
export function SupportingServices({ section }: { section: ServiceSection }) {
  return <div className="svc-supporting" data-svc-stagger>{(section.services || []).map(service => <Link key={service._id} href={`/services/${encodeURIComponent(service.slug)}`}><span>{service.serviceName}<small>{service.subtitle}</small></span>{service.thumbnailImage && <Image unoptimized src={asset(service.thumbnailImage)} alt="" width={200} height={140} />}<ArrowRight aria-hidden="true" /></Link>)}</div>;
}
export function ServicePortfolio({ section }: { section: ServiceSection }) {
  return <PortfolioMarquee heading={section.heading || ''} description={section.description || ''} headingId={`service-heading-${section.id}`} rowCount={3} items={(section.portfolios || []).map(item => ({ id: item._id, title: item.name || '', image: asset(item.thumbnailImage || item.bannerImage), href: `/product-portfolio/${encodeURIComponent(item.slug)}`, description: item.description }))} />;
}
export function BottomCTA({ section }: { section: ServiceSection }) {
  return <div className={`svc-bottom-cta ${section.backgroundImage ? 'has-image' : ''}`}>{section.backgroundImage && <Image unoptimized src={asset(section.backgroundImage)} alt="" fill sizes="100vw" />}<ServiceGeometry /><div className="svc-cta-copy">{section.heading && <h2 id={`service-heading-${section.id}`} data-svc-lines>{section.heading}</h2>}<ServiceRich value={section.description} /><CircularRevealButton tone={section.backgroundImage ? 'light' : 'auto'} href="#enquire" className="site-button">{section.buttonText || 'Get in touch'}<ArrowRight aria-hidden="true" /></CircularRevealButton></div></div>;
}
