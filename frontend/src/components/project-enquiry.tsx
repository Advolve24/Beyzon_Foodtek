'use client';
import GlassButton from './glass-button';

import { useCallback, useEffect, useId, useRef } from 'react';
import { X, ArrowRight } from 'lucide-react';
import PublicForm from './public-form';

export default function ProjectEnquiry({ projectId }: { projectId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const scrollLock = useRef<{ overflow: string; paddingRight: string } | null>(null);
  const restoreScroll = useCallback(() => {
    const previous = scrollLock.current;
    if (!previous) return;
    document.body.style.overflow = previous.overflow;
    document.body.style.paddingRight = previous.paddingRight;
    scrollLock.current = null;
  }, []);
  useEffect(() => restoreScroll, [restoreScroll]);

  function open() {
    if (!dialog.current || dialog.current.open) return;
    const body = document.body;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    scrollLock.current = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
    dialog.current.showModal();
    body.style.overflow = 'hidden';
    if (gap > 0) body.style.paddingRight = `${padding + gap}px`;
    dialog.current.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }

  return <section className="project-enquiry" id="enquire">
    <GlassButton type="button" className="project-enquiry-trigger project-pill project-pill-filled" aria-haspopup="dialog" onClick={open}>Discuss this project<ArrowRight size={18} aria-hidden="true" /></GlassButton>
    <dialog ref={dialog} className="project-enquiry-dialog" aria-labelledby={titleId} onClose={restoreScroll} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
    }}>
      <header><h2 className="heading-section" id={titleId}>Let’s discuss your requirements</h2><button type="button" className="project-enquiry-close" aria-label="Close enquiry form" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button></header>
      <PublicForm enquiryType="Project" referenceId={projectId} successTitle="Enquiry sent successfully" />
    </dialog>
  </section>;
}
