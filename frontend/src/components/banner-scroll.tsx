'use client';

import { useLayoutEffect, useRef } from 'react';

export default function BannerScroll({ children }: { children: React.ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = scene.current;
    const stage = root?.querySelector<HTMLElement>('.home-banner-stage');
    const video = root?.querySelector<HTMLVideoElement>('video');
    const copy = root?.querySelector<HTMLElement>('.home-banner-copy');
    const stats = root?.querySelector<HTMLElement>('.home-banner-stats');
    const about = root?.querySelector<HTMLElement>('.home-banner-about');
    if (!root || !stage || !video || !copy) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let progress = 0;
    let previousTime = 0;
    let start = 0;
    let distance = 1;
    let geometry = { left: 0, top: 0, width: 0, height: 0, radius: 0, endLeft: 0, endTop: 0, endWidth: 0, endHeight: 0 };
    const originalVideoStyle = video.getAttribute('style');
    const originalAboutInert = about?.inert ?? false;
    const originalAboutHidden = about?.getAttribute('aria-hidden') ?? null;
    const overlays = [copy, stats].filter((element): element is HTMLElement => !!element).map(element => ({
      element, style: element.getAttribute('style'), inert: element.inert, hidden: element.getAttribute('aria-hidden'),
    }));
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

    function restore() {
      stage!.removeAttribute('data-about-visible');
      if (about) {
        about.inert = originalAboutInert;
        if (originalAboutHidden === null) about.removeAttribute('aria-hidden');
        else about.setAttribute('aria-hidden', originalAboutHidden);
      }
      if (originalVideoStyle === null) video!.removeAttribute('style');
      else video!.setAttribute('style', originalVideoStyle);
      for (const original of overlays) {
        if (original.style === null) original.element.removeAttribute('style');
        else original.element.setAttribute('style', original.style);
        original.element.inert = original.inert;
        if (original.hidden === null) original.element.removeAttribute('aria-hidden');
        else original.element.setAttribute('aria-hidden', original.hidden);
      }
    }

    function paint() {
      const p = progress * progress * (3 - 2 * progress);
      video!.style.left = `${mix(geometry.left, geometry.endLeft, p)}px`;
      video!.style.top = `${mix(geometry.top, geometry.endTop, p)}px`;
      video!.style.width = `${mix(geometry.width, geometry.endWidth, p)}px`;
      video!.style.height = `${mix(geometry.height, geometry.endHeight, p)}px`;
      video!.style.maxHeight = 'none';
      video!.style.maxWidth = 'none';
      video!.style.borderRadius = `${geometry.radius * (1 - p)}px`;
      video!.style.zIndex = progress > .001 ? '1' : '';
      copy!.style.position = 'relative';
      copy!.style.zIndex = '2';
      const hidden = progress >= .35;
      for (const original of overlays) {
        original.element.style.opacity = String(1 - clamp(progress / .35));
        original.element.inert = hidden;
        if (hidden) original.element.setAttribute('aria-hidden', 'true');
        else if (original.hidden === null) original.element.removeAttribute('aria-hidden');
        else original.element.setAttribute('aria-hidden', original.hidden);
      }
      const showAbout = progress >= .999;
      stage!.toggleAttribute('data-about-visible', showAbout);
      if (about) {
        about.inert = !showAbout;
        if (showAbout) about.removeAttribute('aria-hidden');
        else about.setAttribute('aria-hidden', 'true');
      }
    }

    function tick(time: number) {
      frame = 0;
      const target = clamp((window.scrollY - start) / distance);
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16;
      previousTime = time;
      progress += (target - progress) * (1 - Math.exp(-elapsed / 180));
      if (Math.abs(target - progress) < .0001) progress = target;
      paint();
      if (progress !== target) frame = requestAnimationFrame(tick);
      else previousTime = 0;
    }

    function schedule() {
      if (!preference.matches && !frame) frame = requestAnimationFrame(tick);
    }

    function measure() {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
      restore();
      root!.removeAttribute('data-video-scroll');
      root!.style.removeProperty('height');
      if (preference.matches) return;
      root!.setAttribute('data-video-scroll', '');
      const stageBox = stage!.getBoundingClientRect();
      const videoBox = video!.getBoundingClientRect();
      geometry = {
        left: videoBox.left - stageBox.left,
        top: videoBox.top - stageBox.top,
        width: videoBox.width,
        height: videoBox.height,
        radius: parseFloat(getComputedStyle(video!).borderTopLeftRadius),
        endLeft: 0,
        endTop: 0,
        endWidth: stage!.clientWidth,
        endHeight: window.innerHeight,
      };
      start = root!.getBoundingClientRect().top + window.scrollY;
      distance = window.innerHeight * 1.65;
      root!.style.height = `${stage!.offsetHeight + distance + window.innerHeight * 1.35}px`;
      progress = clamp((window.scrollY - start) / distance);
      paint();
    }

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    preference.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      preference.removeEventListener('change', measure);
      root.removeAttribute('data-video-scroll');
      root.style.removeProperty('height');
      restore();
    };
  }, []);

  return <div ref={scene} className="home-banner-scroll-scene">{children}</div>;
}
