'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { projectNavigation } from '@/lib/project-view';

export default function ProjectNavigation() {
  const [open, setOpen] = useState(false);
  return <>
    <button className="project-menu-button" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="project-navigation" onClick={() => setOpen(value => !value)}>{open ? <X /> : <Menu />}</button>
    <nav id="project-navigation" className={`project-navigation ${open ? 'is-open' : ''}`} aria-label="Main navigation">
      {projectNavigation.map(link => <Link key={link.href} href={link.href} aria-current={link.href === '/projects' ? 'page' : undefined} onClick={() => setOpen(false)}>{link.label}</Link>)}
    </nav>
  </>;
}
