'use client';
import GlassButton from './glass-button';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import Brand from './brand';
import ThemeToggle from './theme-toggle';
import './site-header.css';

const mainLinks = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/product-portfolio', label: 'Product Portfolio' },
  { href: '/projects', label: 'Projects' },
  { href: '/contact', label: 'Contact' },
];
const moreLinks = [
  { href: '/about', label: 'About Us' },
  { href: '/our-team', label: 'Our Team' },
  { href: '/clientele', label: 'Clientele' },
  { href: '/career', label: 'Career' },
  { href: '/blog', label: 'Blog' },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    if (!open || !dialog.current) return;
    const modal = dialog.current;
    const opener = trigger.current;
    const overflow = document.body.style.overflow;
    closing.current = false;
    modal.removeAttribute('data-closing');
    modal.showModal();
    document.body.style.overflow = 'hidden';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      modal.animate([
        { clipPath: 'inset(100% 0 0 0)' },
        { clipPath: 'inset(0% 0 0 0)' },
      ], { duration: 850, easing: 'cubic-bezier(.76, 0, .24, 1)' });
    }
    return () => {
      modal.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      modal.close();
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open]);

  const close = () => {
    const modal = dialog.current;
    if (!modal || closing.current) return;
    closing.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOpen(false);
      return;
    }
    const currentClip = getComputedStyle(modal).clipPath;
    modal.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    modal.setAttribute('data-closing', '');
    const exit = modal.animate([
      { clipPath: currentClip === 'none' ? 'inset(0 0 0% 0)' : currentClip },
      { clipPath: 'inset(0 0 100% 0)' },
    ], { duration: 650, easing: 'cubic-bezier(.76, 0, .24, 1)', fill: 'forwards' });
    exit.finished.then(() => setOpen(false)).catch(() => {});
  };
  return <>
    <header className="beyzon-header">
      <Link href="/" className="beyzon-header-brand" aria-label="Beyzon Foodtek home"><Brand /></Link>
      <div className="beyzon-header-actions">
        <GlassButton href="/contact" className="beyzon-header-contact">Get in Touch<ArrowRight aria-hidden="true" /></GlassButton>
        <ThemeToggle />
        <button ref={trigger} type="button" className="beyzon-menu-trigger" aria-label="Open menu" aria-expanded={open} aria-controls="beyzon-site-menu" onClick={() => setOpen(true)}><Menu aria-hidden="true" /></button>
      </div>
    </header>
    <dialog ref={dialog} id="beyzon-site-menu" className="beyzon-menu-dialog" aria-label="Site navigation" onCancel={event => { event.preventDefault(); close(); }} onClose={() => setOpen(false)} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="beyzon-menu-panel">
        <div className="beyzon-menu-top"><Link href="/" className="beyzon-menu-brand" aria-label="Beyzon Foodtek home" onClick={close}><Brand /></Link><button type="button" aria-label="Close menu" onClick={close} autoFocus><span>Close</span><X aria-hidden="true" /></button></div>
        <nav className="beyzon-menu-main" aria-label="Main navigation">{mainLinks.map((link, index) => <Link key={link.href} href={link.href} onClick={close} style={{ '--menu-order': index } as CSSProperties}><span className="beyzon-menu-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span className="beyzon-menu-label"><span className="beyzon-menu-text">{link.label}<ArrowRight aria-hidden="true" /></span></span></Link>)}</nav>
        <div className="beyzon-menu-bottom">
          <nav className="beyzon-menu-more" aria-label="More pages">{moreLinks.map(link => <Link key={link.href} href={link.href} onClick={close}>{link.label}</Link>)}</nav>
          <div className="beyzon-menu-media"><a href="https://www.linkedin.com/company/beyzon-foodtek-pvt-ltd/" target="_blank" rel="noreferrer" onClick={close}>LinkedIn<ArrowRight aria-hidden="true" /></a></div>
        </div>
      </div>
    </dialog>
  </>;
}
