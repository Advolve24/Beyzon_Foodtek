'use client';

import { useLayoutEffect, useRef } from 'react';
import { canRegisterReveal, revealHydratedEvent } from './reveal-hydration';

const targets = [
  'main > h1', 'main > h2', '.public-hero > *', '.public-section > .section-title',
  '.home-banner-copy > *',
  '.home-banner-about-main-image', '.home-banner-about-detail-image',
  '.public-section > h2', '.public-section > h3', '.public-section > p', '.public-rich > *',
  '.content-card', '.scope-item', '.client-slider > div', '.public-form > label',
  '.public-form > button', '.public-form > .form-error', '.form-success > *', '.journey li',
  '.section-image', '.gallery-image', '.home-cta > .site-button',
  '.projects-listing-hero > h1', '.projects-introduction > *', '.projects-explore > h2',
  '.project-filters', '.project-card', '.project-empty > *', '.project-feedback', '.project-pagination',
  '.project-breadcrumbs', '.project-detail-intro > *', '.project-client-brand',
  '.project-section-top', '.project-product', '.project-scope > h2', '.project-scope-columns li',
  '.project-information > h2', '.project-information dl > div',
  '.project-carousel-gallery .project-carousel-rail > img', '.project-cta > div > *',
  '.project-enquiry-trigger',
  '.home-services-header > div:first-child > *', '.home-services-intro > *', '.home-service-card:not([data-service-copy])',
  '.home-stats-eyebrow', '.home-stat',
  '.services-listing-banner-copy > *', '.services-listing-introduction > div > *', '.services-listing-introduction > p',
  '.services-listing-toolbar > div > *', '.services-listing-search', '.services-listing-filters', '.services-listing-count', '.services-listing-card', '.service-catalogue-detail > *',
  '.home-portfolio-eyebrow', '.home-portfolio-heading', '.home-portfolio-intro',
  '.home-portfolio-link', '.home-portfolio-pause', '.home-portfolio-row',
  '.home-work-header > div > *', '.home-work-all', '.home-work-media', '.home-work-number',
  // About, project copy and the Approach introduction already own their text reveals.
  '.home-clients-heading > *', '.home-clients-motion',
  '.home-end-section-top > div > *', '.home-end-section-top > .home-end-intro',
  '.home-end-section-top > .home-end-pill', '.home-end-testimonial',
  '.home-end-faq > div:first-child > *', '.home-end-faq-item',
  '.home-end-article', '.home-end-feedback', '.home-end-cta-image', '.home-end-cta-content > *',
  '.home-end-footer-grid > *', '.home-end-footer-bottom > *',
].join(',');

const clippingRails = '.project-carousel-rail, .client-slider, .home-services-rail, .home-work-viewport, .home-approach-panels, .home-end-testimonial-grid';

/** Hero content reveals on load; other content reveals on entry without timing-sensitive callbacks. */
export default function ScrollReveal() {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const root = marker.current?.closest('main[data-scroll-reveal]');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!root) return;
    const footer = root.parentElement?.querySelector('.home-end-footer');
    const scopes = footer ? [root, footer] : [root];

    const tracked = new Set<Element>();
    const fresh = new Set<Element>();
    const clips = new Map<Element, Element | null>();
    let lastY = Math.max(0, window.scrollY);
    let directionAnchor = lastY;
    let direction: 'down' | 'up' | 'idle' = 'idle';
    let scrollPending = false;
    let contentScrollPending = false;
    let frame = 0;

    function arm(node: Element) {
      if (!node.contains(document.activeElement) && node.getAttribute('data-reveal-state') !== 'pending') node.setAttribute('data-reveal-state', 'pending');
    }
    function finish(node: Element) {
      node.removeAttribute('data-reveal-state');
      fresh.delete(node);
    }
    function schedule(scrolled = false) {
      if (preference.matches) return;
      scrollPending ||= scrolled;
      if (!frame) frame = requestAnimationFrame(syncScroll);
    }
    function register() {
      if (preference.matches) return;
      for (const node of tracked) {
        if (scopes.some(scope => scope.contains(node))) continue;
        node.removeAttribute('data-reveal-state');
        node.removeAttribute('data-reveal-step');
        tracked.delete(node);
        fresh.delete(node);
        clips.delete(node);
      }
      for (const node of scopes.flatMap(scope => Array.from(scope.querySelectorAll(targets)))) {
        if (!canRegisterReveal(node)) continue;
        if (tracked.has(node) || node.closest('header, dialog, [role="dialog"], [data-service-page]') || node.closest('footer') && !footer?.contains(node)) continue;
        tracked.add(node);
        fresh.add(node);
        clips.set(node, node.closest(clippingRails));
        const siblings = Array.from(node.parentElement?.children || []).filter(sibling => sibling.matches(targets));
        node.setAttribute('data-reveal-step', String(Math.min(3, siblings.indexOf(node))));
        if (node.getClientRects().length && node.getBoundingClientRect().bottom > 0) arm(node);
      }
      schedule();
    }
    function syncScroll() {
      frame = 0;
      const scrolled = scrollPending;
      const contentScrolled = contentScrollPending;
      scrollPending = false;
      contentScrollPending = false;
      if (preference.matches) return;
      const height = window.innerHeight;
      const width = document.documentElement.clientWidth;
      // Cache clipping bounds and batch geometry reads before updating any animation state.
      const clipBounds = new Map<Element, DOMRect>();
      for (const clip of clips.values()) if (clip && !clipBounds.has(clip)) clipBounds.set(clip, clip.getBoundingClientRect());
      const measured = Array.from(tracked, node => {
        const state = node.getAttribute('data-reveal-state');
        const visual = node.getBoundingClientRect();
        const transform = state === 'revealed' ? getComputedStyle(node).transform : 'none';
        const rise = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
        // Use resting bounds, so cancelling an upward reveal cannot hide an element that's already in view.
        const rect = { top: visual.top - rise, bottom: visual.bottom - rise, left: visual.left, right: visual.right };
        const clip = clips.get(node);
        return { node, rect, hasBox: node.getClientRects().length > 0, state, clip: clip ? clipBounds.get(clip) : undefined };
      });
      for (const { node, rect, hasBox, state, clip } of measured) {
        if (!hasBox) continue;
        const verticallyVisible = rect.bottom > 0 && rect.top < height;
        const visible = verticallyVisible && rect.right > 0 && rect.left < width &&
          (!clip || rect.right > clip.left && rect.left < clip.right && rect.bottom > clip.top && rect.top < clip.bottom);
        if (node.contains(document.activeElement) || rect.bottom <= 0) finish(node);
        else if (scrolled && direction === 'up' && !contentScrolled) {
          if (visible || state === 'revealed') finish(node);
          if (rect.top >= height) arm(node);
        } else if (rect.top >= height && state !== 'revealed') arm(node);
        else if ((state === 'pending' || fresh.has(node)) && verticallyVisible) {
          if (visible && (fresh.has(node) || contentScrolled || scrolled && direction === 'down')) {
            fresh.delete(node);
            node.setAttribute('data-reveal-state', 'revealed');
          }
          // Keep clipped cards armed until a swipe or horizontal project scroll exposes them.
          else if (visible || !clip) finish(node);
        }
      }
    }
    function onScroll() {
      const y = Math.max(0, window.scrollY);
      if (y === lastY) return;
      // Ignore tiny trackpad/scroll-anchor corrections instead of cancelling a slow reveal.
      if (direction === 'down') {
        directionAnchor = Math.max(directionAnchor, y);
        if (y < directionAnchor - 8) { direction = 'up'; directionAnchor = y; }
      } else if (direction === 'up') {
        directionAnchor = Math.min(directionAnchor, y);
        if (y > directionAnchor + 8) { direction = 'down'; directionAnchor = y; }
      } else {
        direction = y > lastY ? 'down' : 'up';
        directionAnchor = y;
      }
      lastY = y;
      schedule(true);
    }
    function onResize() { schedule(); }
    function onContentScroll(event: Event) {
      if (!(event.target instanceof Element) || !event.target.matches(clippingRails)) return;
      contentScrollPending = true;
      schedule(true);
    }
    function onAnimationEnd(event: Event) {
      if ((event as AnimationEvent).animationName === 'site-content-reveal' && event.target instanceof Element) {
        finish(event.target);
        schedule();
      }
    }
    function onFocus(event: Event) {
      if (!(event.target instanceof Node)) return;
      for (const node of tracked) if (node.contains(event.target)) finish(node);
    }
    function stop() {
      mutations.disconnect();
      sizes?.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      scrollPending = false;
      contentScrollPending = false;
      for (const node of tracked) { node.removeAttribute('data-reveal-state'); node.removeAttribute('data-reveal-step'); }
      tracked.clear();
      fresh.clear();
      clips.clear();
    }
    function start() {
      if (preference.matches) return;
      register();
      for (const scope of scopes) {
        mutations.observe(scope, { childList: true, subtree: true });
        sizes?.observe(scope);
      }
    }
    function onPreferenceChange() {
      stop();
      direction = 'idle';
      lastY = Math.max(0, window.scrollY);
      directionAnchor = lastY;
      start();
    }

    const mutations = new MutationObserver(register);
    const sizes = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
    start();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    root.addEventListener('animationend', onAnimationEnd);
    root.addEventListener('focusin', onFocus);
    root.addEventListener('scroll', onContentScroll, true);
    root.addEventListener(revealHydratedEvent, register);
    footer?.addEventListener('animationend', onAnimationEnd);
    footer?.addEventListener('focusin', onFocus);
    preference.addEventListener('change', onPreferenceChange);
    return () => {
      stop();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('animationend', onAnimationEnd);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('scroll', onContentScroll, true);
      root.removeEventListener(revealHydratedEvent, register);
      footer?.removeEventListener('animationend', onAnimationEnd);
      footer?.removeEventListener('focusin', onFocus);
      preference.removeEventListener('change', onPreferenceChange);
    };
  }, []);
  return <span ref={marker} hidden aria-hidden="true" />;
}
