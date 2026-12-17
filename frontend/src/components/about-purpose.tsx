import './about-purpose.css';

export default function AboutPurpose() {
  return <section className="public-section about-purpose" aria-labelledby="about-purpose-title">
    <header className="about-purpose-header">
      <p className="eyebrow" id="about-purpose-title">Our Purpose</p>
    </header>
    <div className="about-purpose-grid">
      <article className="about-purpose-statement about-purpose-vision" aria-labelledby="about-vision-title">
        <h2 className="heading-section" id="about-vision-title">Vision</h2>
        <p className="text-body">To help food manufacturers build efficient, sustainable and future-ready operations.</p>
      </article>
      <article className="about-purpose-statement about-purpose-mission" aria-labelledby="about-mission-title">
        <h2 className="heading-section" id="about-mission-title">Mission</h2>
        <p className="text-body">To help food manufacturers improve productivity, efficiency and quality through practical engineering, technology and management solutions.</p>
      </article>
    </div>
  </section>;
}
