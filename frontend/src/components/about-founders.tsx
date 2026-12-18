'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from './content-image';
import { ArrowUpRight, X } from 'lucide-react';
import { asset, type Content } from '@/lib/content';
import { normalizeRichText } from '@/lib/rich-text';
import './about-founders.css';

const nameOf = (member: Content) => String(member.fullName || '');
const keyOf = (member: Content) => String(member._id || member.fullName);
const initialsOf = (member: Content) => nameOf(member).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('');
const portraitOf = (member: Content) => String(member.profileImage).startsWith('/images/founders/') ? String(member.profileImage) : asset(member.profileImage);

function FounderBiography({ member }: { member: Content }) {
  return <div className="about-founder-profile-copy">
    {member.qualification && <p className="text-body">{String(member.qualification)}</p>}
    {member.experience && <p className="text-body">{String(member.experience)}</p>}
    {member.biography && <div className="public-rich about-founder-profile-biography" dangerouslySetInnerHTML={{ __html: normalizeRichText(member.biography, 3) }} />}
  </div>;
}

export default function AboutFounders({ members, error }: { members: Content[]; error?: string }) {
  const [selected, setSelected] = useState<Content | null>(null);
  const [expanded, setExpanded] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const id = useId();

  useEffect(() => {
    opener.current?.focus({ preventScroll: true });
  }, [expanded, selected]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  function closeProfile() {
    setExpanded(false);
  }

  function openProfile(member: Content, trigger: HTMLButtonElement) {
    if (expanded && selected && keyOf(selected) === keyOf(member)) {
      closeProfile();
      return;
    }
    opener.current = trigger;
    setSelected(member);
    setExpanded(true);
  }

  return <section className="public-section about-founders" aria-labelledby="about-founders-title">
    <div className="about-founders-grid">
      <header className="about-founders-intro">
        <p className="eyebrow">Our People<span aria-hidden="true" /></p>
        <h2 className="heading-section" id="about-founders-title">The minds behind Beyzon.</h2>
        <p className="text-intro">Experience that moves the industry forward.</p>
      </header>
      <div className="about-founders-list">
        {error ? <p className="about-founders-feedback" role="alert">{error}</p> : !members.length
          ? <p className="about-founders-feedback">Our founding members will be introduced here soon.</p>
          : members.map((member, index) => {
            const isSelected = !!selected && keyOf(selected) === keyOf(member);
            const isOpen = expanded && isSelected;
            return <article className="about-founder-card" data-profile-expanded={isOpen ? '' : undefined} key={keyOf(member)}>
              <div className="about-founder-front"><div className="about-founder-portrait">
                {member.profileImage ? <Image unoptimized fill fallback="/images/placeholders/person.svg" src={portraitOf(member)} alt={nameOf(member)} sizes="(max-width: 600px) 100px, (max-width: 900px) 160px, 220px" />
                  : <span className="about-founder-placeholder heading-hero" aria-hidden="true">{initialsOf(member)}</span>}
              </div>
              <div className="about-founder-caption">
                <div className="about-founder-summary">
                  <div><h3 className="heading-subsection">{nameOf(member)}</h3><p className="text-intro">{String(member.designation || 'Founding member')}</p></div>
                  <button className="about-founder-arrow" type="button" aria-label={isOpen ? `Close profile for ${nameOf(member)}` : `Read about ${nameOf(member)}`} aria-expanded={isOpen} aria-controls={`${id}-${index}-profile`} onClick={event => openProfile(member, event.currentTarget)}>{isOpen ? <X size={22} aria-hidden="true" /> : <ArrowUpRight size={24} aria-hidden="true" />}</button>
                </div>
                <div className="about-founder-profile" id={`${id}-${index}-profile`} role="region" aria-label={`About ${nameOf(member)}`} aria-hidden={!isOpen} inert={!isOpen}>
                  <div className="about-founder-profile-inner">
                    {isSelected && <FounderBiography member={member} />}
                  </div>
                </div>
              </div></div>
            </article>;
          })}
      </div>
    </div>
  </section>;
}
