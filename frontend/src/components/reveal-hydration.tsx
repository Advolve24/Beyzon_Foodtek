'use client';

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from 'react';

export const revealHydratedEvent = 'scroll-reveal:hydrated';
const hydratedScopes = new WeakSet<Element>();

export function canRegisterReveal(node: Element) {
  let scope = node.closest('[data-reveal-scope]');
  while (scope) {
    if (!hydratedScopes.has(scope)) return false;
    scope = scope.parentElement?.closest('[data-reveal-scope]') ?? null;
  }
  return true;
}

/** Streaming inserts HTML before React hydrates it; only the owning commit may release it. */
export function useRevealHydrated(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const scope = ref.current;
    if (!scope) return;
    hydratedScopes.add(scope);
    scope.dispatchEvent(new Event(revealHydratedEvent, { bubbles: true }));
    return () => { hydratedScopes.delete(scope); };
  }, [ref]);
}

/** Keeps the existing section markup for server-rendered, streamed content. */
export function RevealSection(props: ComponentPropsWithoutRef<'section'>) {
  const ref = useRef<HTMLElement>(null);
  useRevealHydrated(ref);
  return <section {...props} ref={ref} data-reveal-scope />;
}
