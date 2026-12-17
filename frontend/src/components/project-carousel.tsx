'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function ProjectCarousel({ title, kind, children }: { title: string; kind: 'products' | 'gallery'; children: React.ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true, scrollable: false });
  const update = useCallback(() => {
    const node = rail.current;
    if (node) {
      const scrollable = node.scrollWidth > node.clientWidth + 2;
      const start = !scrollable || node.scrollLeft < 2;
      const end = !scrollable || node.scrollLeft + node.clientWidth >= node.scrollWidth - 2;
      setEdges(current => current.start === start && current.end === end && current.scrollable === scrollable ? current : { start, end, scrollable });
    }
  }, []);
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    for (const child of node.children) observer.observe(child);
    node.addEventListener('scroll', update, { passive: true });
    // Image decoding can change a rail's scroll width without resizing its box.
    node.addEventListener('load', update, true);
    return () => { observer.disconnect(); node.removeEventListener('scroll', update); node.removeEventListener('load', update, true); };
  }, [update, children]);
  function move(direction: number) {
    const node = rail.current;
    if (node) node.scrollBy({ left: direction * node.clientWidth * .8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  return <section className={`project-section project-carousel project-carousel-${kind}`} aria-label={title}>
    <div className="project-section-top flex items-start justify-between gap-5"><h2 className="project-section-title heading-section">{title}</h2>{edges.scrollable && <div className="project-carousel-arrows">
      <button type="button" aria-label={`Previous ${kind}`} disabled={edges.start} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
      <button type="button" aria-label={`Next ${kind}`} disabled={edges.end} onClick={() => move(1)}><ArrowRight size={18} /></button>
    </div>}</div>
    <div className="project-carousel-rail" ref={rail} tabIndex={0} aria-label={`${title} — scroll to explore`}>{children}</div>
  </section>;
}
