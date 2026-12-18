'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { Pause, Play } from 'lucide-react';
import Image from './content-image';
import { asset, type Content } from '@/lib/content';
import './team-portrait-grid.css';

const portraits = [
  { name: 'Keyur Tare', image: '/images/team/keyur-tare.webp', role: 'Project Engineer', qualification: 'B.Tech Mech', experience: 'Total Experience: 3 Yrs' },
  { name: 'Nayan Dhadave', image: '/images/team/nayan-dhadave.webp', role: 'Engineer - Operation Excellence', qualification: 'B.Tech Mech', experience: 'Total Experience: 4.5 Yrs' },
  { name: 'Krishna Kalsekar', image: '/images/team/krishna-kalsekar.webp', role: 'Food Technologist', qualification: 'B.Tech & M.Tech Food Tech', experience: 'Total Experience: 4.5 Yrs' },
  { name: 'Digambar Kanwate', image: '/images/founders/digambar-kanwate.webp', role: 'Director', qualification: 'B. Tech Food Tech', experience: 'Experience: 30+ Yrs' },
  { name: 'Umakant Gupte', image: '/images/founders/umakant-gupte.webp', role: 'Director', qualification: 'B.SC. DBM, DPM (Norway), DCM', experience: 'Experience: 40+ Yrs' },
  { name: 'Leena Rayakar', image: '/images/team/leena-rayakar.webp', role: 'Executive - Admin & Commercial', qualification: 'B.com, M.com, DBM', experience: 'Total Experience: 15 Yrs' },
  { name: 'Vishal Patil', image: '/images/team/vishal-patil.webp', role: 'Senior Project Engineer', qualification: 'B.Tech Mech', experience: 'Total Experience: 9.5 Yrs' },
  { name: 'Chitralekha Durge', image: '/images/team/chitralekha-durge.webp', role: 'Executive - Business Support', qualification: 'B.Sc., MBA', experience: 'Total Experience: 7 Yrs' },
  { name: 'Shweta Mohite', image: '/images/team/shweta-mohite.webp', role: 'Senior Food Technologist', qualification: 'B.Tech Food Tech, PGDM', experience: 'Total Experience: 15 Yrs' },
];
const emptyMembers: Content[] = [];

export default function TeamPortraitGrid({ members = emptyMembers }: { members?: Content[] }) {
  const root = useRef<HTMLElement>(null);
  const [flipped, setFlipped] = useState<string | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(0);
  const [paused, setPaused] = useState(false);
  const people = useMemo(() => {
    const normalize = (name: unknown) => String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const people = [...portraits];
    for (const member of members) {
      if (people.some(person => normalize(person.name) === normalize(member.fullName))) continue;
      people.push({ name: String(member.fullName || 'Team member'), image: asset(member.profileImage), role: String(member.designation || ''), qualification: String(member.qualification || ''), experience: String(member.experience || '') });
    }
    return people;
  }, [members]);
  const ordered = [...people.slice(first % people.length), ...people.slice(0, first % people.length)];

  useEffect(() => {
    const viewport = rail.current;
    if (!viewport) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let previousTime = 0;
    let position = viewport.scrollLeft;
    let written = position;
    let step = 0;
    let hovered = false;
    let focused = false;
    let touching = false;
    let visible = false;
    const measure = () => {
      const card = viewport.firstElementChild as HTMLElement | null;
      step = card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(viewport).columnGap) || 0) : 0;
    };
    function tick(time: number) {
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 0;
      previousTime = time;
      if (paused || preference.matches || hovered || focused || touching || !visible || document.hidden) position = viewport!.scrollLeft;
      else if (step > 0 && viewport!.scrollWidth > viewport!.clientWidth) {
        if (Math.abs(viewport!.scrollLeft - written) > 2) position = viewport!.scrollLeft;
        position += elapsed * .024;
        // Rotate the original cards at the edge, keeping every profile interactive.
        // The matching scroll adjustment makes the loop visually continuous.
        const passed = Math.floor(position / step);
        if (passed > 0) {
          flushSync(() => setFirst(index => (index + passed) % people.length));
          position -= passed * step;
        }
        viewport!.scrollLeft = position;
      }
      written = viewport!.scrollLeft;
      frame = requestAnimationFrame(tick);
    }
    const enter = (event: PointerEvent) => { if (event.pointerType === 'mouse') hovered = true; };
    const leave = () => { hovered = false; };
    const focus = () => { focused = true; };
    const blur = (event: FocusEvent) => { focused = event.relatedTarget instanceof Node && viewport.contains(event.relatedTarget); };
    const down = () => { touching = true; };
    const up = () => { touching = false; };
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: .1 });
    observer.observe(viewport);
    const sizes = new ResizeObserver(measure);
    sizes.observe(viewport);
    measure();
    viewport.addEventListener('pointerenter', enter);
    viewport.addEventListener('pointerleave', leave);
    viewport.addEventListener('focusin', focus);
    viewport.addEventListener('focusout', blur);
    viewport.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      viewport.removeEventListener('pointerenter', enter);
      viewport.removeEventListener('pointerleave', leave);
      viewport.removeEventListener('focusin', focus);
      viewport.removeEventListener('focusout', blur);
      viewport.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [paused, people.length]);

  useLayoutEffect(() => {
    const section = root.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute('data-visible', '');
        observer.unobserve(entry.target);
      });
    }, { threshold: .15 });
    section.setAttribute('data-team-reveal', '');
    section.querySelectorAll('.team-portrait').forEach(portrait => observer.observe(portrait));
    const heading = section.previousElementSibling;
    const copy = heading?.matches('.team-page-heading') ? Array.from(heading.children) : [];
    if (copy.length) {
      heading?.setAttribute('data-team-reveal', '');
      copy.forEach(node => { node.setAttribute('data-team-copy', ''); observer.observe(node); });
    }
    return () => {
      observer.disconnect();
      section.removeAttribute('data-team-reveal');
      heading?.removeAttribute('data-team-reveal');
      copy.forEach(node => { node.removeAttribute('data-team-copy'); node.removeAttribute('data-visible'); });
    };
  }, [members]);

  return <section ref={root} className="public-section team-portrait-section" aria-label="Meet the Beyzon Foodtek team">
    <div className="team-portrait-stage">
      <div ref={rail} className="team-portrait-grid" role="list" tabIndex={0} aria-label="Team profiles. Hover or focus to pause; scroll to explore.">
        {ordered.map((person, index) => <figure className="team-portrait" role="listitem" key={person.name} style={{ '--portrait-delay': `${index % 5 * 70}ms` } as CSSProperties}>
          <button className="team-portrait-button" type="button" aria-label={`${person.name}. ${person.role}. ${person.qualification}. ${person.experience}. Toggle profile details.`} aria-pressed={flipped === person.name} data-flipped={flipped === person.name ? '' : undefined} onClick={() => setFlipped(current => current === person.name ? null : person.name)} onKeyDown={event => { if (event.key === 'Escape') setFlipped(null); }}>
            <span className="team-portrait-flipper">
              <span className="team-portrait-front" aria-hidden="true"><Image unoptimized fallback="/images/placeholders/person.svg" src={person.image} alt={person.name} width={627} height={627} sizes="(max-width: 400px) 80vw, (max-width: 700px) 65vw, (max-width: 1100px) 30vw, 20vw" /><span className="team-portrait-caption"><strong>{person.name}</strong><span>{person.role}</span></span></span>
              <span className="team-portrait-back">
                <strong className="team-portrait-name">{person.name}</strong>
                <span className="team-portrait-role">{person.role}</span>
                <span className="team-portrait-qualification">{person.qualification}</span>
                <span className="team-portrait-experience">{person.experience}</span>
              </span>
            </span>
          </button>
        </figure>)}
      </div>
      <div className="team-slider-controls"><button type="button" className="team-slider-playback" onClick={() => setPaused(value => !value)} aria-pressed={paused} aria-label={paused ? 'Play team slider' : 'Pause team slider'}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}<span>{paused ? 'Play' : 'Pause'}</span></button></div>
    </div>
  </section>;
}
