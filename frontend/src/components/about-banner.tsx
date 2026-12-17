import Image from 'next/image';
import './about-banner.css';

export default function AboutBanner() {
  return <section className="about-banner" aria-labelledby="about-banner-title">
    <Image
      className="about-banner-image"
      src="/images/about-banner.webp"
      alt="Modern food manufacturing facility with landscaped grounds"
      fill
      sizes="100vw"
      preload
      unoptimized
    />
    <div className="about-banner-shade" aria-hidden="true" />
    <div className="about-banner-copy">
      <p className="about-banner-eyebrow"><span aria-hidden="true" />About Beyzon Foodtek</p>
      <h1 id="about-banner-title">Built on expertise.<br />Driven by possibility.</h1>
      <p className="about-banner-description">Food processing solutions, from the first idea to the finished facility.</p>
    </div>
  </section>;
}
