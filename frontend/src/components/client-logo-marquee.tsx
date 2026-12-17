'use client';

import { useRef, type CSSProperties } from 'react';
import { useRevealHydrated } from './reveal-hydration';
import './home-clients.css';

type ClientLogo = { id: string; name: string; logo: string; crop?: { x: number; y: number; width: number; height: number; sourceWidth: number; sourceHeight: number } };

export default function ClientLogoMarquee({ clients }: { clients: ClientLogo[] }) {
  const section = useRef<HTMLElement>(null);
  useRevealHydrated(section);
  const columnCount = Math.min(4, clients.length);
  const columns = Array.from({ length: columnCount }, (_, index) => clients.filter((_, clientIndex) => clientIndex % columnCount === index));

  return <section ref={section} data-reveal-scope className="home-clients" aria-labelledby="home-clients-title">
    <div className="home-clients-heading"><p>Trusted By<span aria-hidden="true" /></p><h2 id="home-clients-title">Our clientele.</h2></div>
    <div className="home-clients-motion">
      <div className="home-clients-viewport" role="region" aria-label="Animated client logos; hover or focus to pause" tabIndex={0} style={{ '--client-columns': columnCount || 1 } as CSSProperties}>
        {columns.map((column, columnIndex) => {
          // Fill one complete column before repeating it for a seamless vertical loop.
          const rows = Array.from({ length: Math.max(3, column.length) }, (_, index) => column[index] ?? clients[(columnIndex + index * columnCount) % clients.length]);
          return <div className="home-clients-column" key={columnIndex}>
            <div className="home-clients-track">
              {[0, 1].map(copy => <ul className="home-clients-group" key={copy} aria-hidden={copy === 1 ? true : undefined} data-client-copy={copy === 1 ? '' : undefined}>
                {rows.map((client, rowIndex) => <li className="home-clients-slot" key={`${client.id}-${rowIndex}`} aria-hidden={rowIndex >= column.length ? true : undefined} data-client-copy={rowIndex >= column.length ? '' : undefined}>
                  <span className="home-clients-logo-frame">
                    <span className="home-clients-logo-artwork" data-cropped={client.crop ? '' : undefined} style={client.crop ? { '--logo-ratio': client.crop.width / client.crop.height } as CSSProperties : undefined}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={client.logo} alt={client.name} width={140} height={60} loading="lazy" decoding="async" style={client.crop ? {
                        width: (client.crop.sourceWidth / client.crop.width * 100) + '%',
                        height: (client.crop.sourceHeight / client.crop.height * 100) + '%',
                        left: (-client.crop.x / client.crop.width * 100) + '%',
                        top: (-client.crop.y / client.crop.height * 100) + '%',
                      } : undefined} />
                    </span>
                  </span>
                </li>)}
              </ul>)}
            </div>
          </div>;
        })}
      </div>
    </div>
  </section>;
}
