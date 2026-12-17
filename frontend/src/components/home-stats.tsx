import GlassButton from './glass-button';
import { ArrowRight } from 'lucide-react';
import './home-stats.css';

// Placeholder impact figures for the homepage design.
const growth = [5, 8, 12, 15, 17, 22, 30, 38, 45, 52, 60, 69, 78, 86, 93, 100, 99, 94, 96, 101, 108, 117, 124, 129, 135, 142, 148, 154, 163, 172];

export default function HomeStats() {
  return <section className="home-stats" aria-labelledby="home-stats-title">
    <h2 id="home-stats-title" className="home-stats-eyebrow">Our Impact<span aria-hidden="true" /></h2>
    <div className="home-stats-grid">
      <article className="home-stat home-stat-experience">
        <GlassButton href="/about" className="home-stat-link" aria-label="Discover our experience"><ArrowRight size={21} aria-hidden="true" /></GlassButton>
        <svg className="home-stat-growth" viewBox="0 0 330 200" fill="none" aria-hidden="true">
          {growth.map((height, index) => <path key={index} d={`M${5 + index * 11} 190v-${height}`} />)}
        </svg>
        <div className="home-stat-copy"><p className="home-stat-value">17+</p><h3>Years of Experience</h3></div>
      </article>
      <article className="home-stat home-stat-industries">
        <svg className="home-stat-orbits" viewBox="0 0 320 260" fill="none" aria-hidden="true"><circle cx="250" cy="45" r="62" /><circle cx="250" cy="45" r="103" /><circle cx="250" cy="45" r="141" /></svg>
        <div className="home-stat-copy"><p className="home-stat-value">26+</p><h3>Industries Served</h3></div>
      </article>
      <article className="home-stat home-stat-projects">
        <svg className="home-stat-orbits" viewBox="0 0 320 260" fill="none" aria-hidden="true"><ellipse cx="250" cy="65" rx="110" ry="130" transform="rotate(30 250 65)" /><ellipse cx="250" cy="65" rx="85" ry="135" transform="rotate(55 250 65)" /><ellipse cx="250" cy="65" rx="60" ry="135" transform="rotate(75 250 65)" /></svg>
        <div className="home-stat-copy"><p className="home-stat-value">200+</p><h3>Projects Delivered</h3></div>
      </article>
      <article className="home-stat home-stat-efficiency">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/videos/food-manufacturing-poster.jpg" alt="" loading="lazy" width={1600} height={900} />
        <div className="home-stat-copy"><p className="home-stat-value">68%</p><h3>Average Efficiency Gain</h3></div>
      </article>
    </div>
  </section>;
}
