'use client';

import { Children, useLayoutEffect, useRef, type ComponentPropsWithRef } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import './circular-reveal-button.css';

type SharedProps = {
  /** Use light lettering over imagery or other permanently dark surfaces. */
  tone?: 'auto' | 'light' | 'dark';
};
type LinkButtonProps = ComponentPropsWithRef<typeof Link> & SharedProps;
type NativeButtonProps = ComponentPropsWithRef<'button'> & SharedProps & { href?: never };
export type CircularRevealButtonProps = LinkButtonProps | NativeButtonProps;

/** Links and native buttons share the reveal without changing their layout or behavior. */
export default function CircularRevealButton(props: CircularRevealButtonProps) {
  const revealRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const reveal = revealRef.current;
    const button = reveal?.parentElement;
    if (!reveal || !button) return;

    const icon = button.querySelector<HTMLElement | SVGElement>('svg, [data-reveal-arrow]');
    const measure = () => {
      const bounds = button.getBoundingClientRect();
      const iconBounds = icon?.getBoundingClientRect();
      const width = button.clientWidth;
      const height = button.clientHeight;
      const visibleIcon = iconBounds && iconBounds.width > 0;
      const x = visibleIcon ? iconBounds.left + iconBounds.width / 2 - bounds.left - button.clientLeft : width - height / 2;
      const y = visibleIcon ? iconBounds.top + iconBounds.height / 2 - bounds.top - button.clientTop : height / 2;
      const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1;
      reveal.style.setProperty('--reveal-x', `${x}px`);
      reveal.style.setProperty('--reveal-y', `${y}px`);
      reveal.style.setProperty('--reveal-radius', `${radius}px`);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    if (icon) observer.observe(icon);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [props.children]);

  // Keep text arrows within the same flex item to preserve existing gaps and widths.
  const children = Children.map(props.children, child => {
    if (typeof child !== 'string' || !/[↗→]$/.test(child)) return child;
    return <span>{child.slice(0, -1)}<span className="circular-reveal-text-arrow" data-reveal-arrow="" aria-hidden="true">→</span></span>;
  });
  const hasIcon = Children.toArray(props.children).some(child =>
    typeof child === 'object' || (typeof child === 'string' && /[↗→]$/.test(child))
  );
  const arrow = hasIcon ? null : <ArrowRight size={18} aria-hidden="true" />;
  const decoration = <span ref={revealRef} className="circular-reveal-fill pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />;
  const classes = `circular-reveal-button relative inline-flex items-center justify-center isolate overflow-hidden rounded-full transition-colors duration-[500ms] ease-[cubic-bezier(.22,1,.36,1)] ${props.className || 'circular-reveal-default'}`;

  if (props.href !== undefined) {
    const { tone = 'auto', ...linkProps } = props;
    return <Link {...linkProps} data-reveal-tone={tone} className={classes}>{children}{arrow}{decoration}</Link>;
  }
  const { tone = 'auto', type = 'button', ...buttonProps } = props;
  return <button {...buttonProps} type={type} data-reveal-tone={tone} className={classes}>{children}{arrow}{decoration}</button>;
}
