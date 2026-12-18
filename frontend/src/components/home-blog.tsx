import GlassButton from './glass-button';
import { RevealSection } from './reveal-hydration';
import Link from 'next/link';
import ContentImage from './content-image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { asset, content, titleOf } from '@/lib/content';

const sampleArticles = [
  { id: 'sample-flow', title: 'Designing food plants for better flow.', description: 'A practical look at layouts that connect people, processes and production.', category: 'Plant design', image: '/images/projects-plant.png', href: '/blog', sample: true, date: '' },
  { id: 'sample-performance', title: 'Making more of your manufacturing capacity.', description: 'Finding opportunities for better performance within everyday operations.', category: 'Operational excellence', image: '/videos/food-manufacturing-poster.jpg', href: '/blog', sample: true, date: '' },
  { id: 'sample-growth', title: 'Planning today for tomorrow’s production.', description: 'Thinking ahead about flexibility, equipment and long-term manufacturing growth.', category: 'Engineering', image: '/images/projects-plant.png', href: '/blog', sample: true, date: '' },
];

export default async function HomeBlog() {
  const featured = await content('blogs', 'featuredOnHomepage=true', 3);
  const result = featured.data.length ? featured : await content('blogs', '', 3);
  const articles = result.data.length ? result.data.map(article => {
    const publishDate = typeof article.publishDate === 'string' ? new Date(article.publishDate) : null;
    const category = article.category && typeof article.category === 'object' && !Array.isArray(article.category) ? article.category : null;
    return {
      id: String(article._id), title: titleOf(article), description: String(article.shortDescription || ''),
      category: String(category?.categoryName || category?.name || 'Insights'),
      image: asset(article.featuredImage), href: article.slug ? `/blog/${encodeURIComponent(String(article.slug))}` : '/blog', sample: false,
      date: publishDate && !Number.isNaN(publishDate.getTime()) ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(publishDate) : '',
    };
  }) : sampleArticles;

  return <RevealSection className="home-end-section home-end-blog" aria-labelledby="home-blog-title">
    <div className="home-end-section-top">
      <div><p className="home-end-eyebrow">Blog & Insights<span aria-hidden="true" /></p><h2 className="home-end-title" id="home-blog-title">Ideas for better<br />manufacturing.</h2></div>
      <GlassButton className="home-end-pill" href="/blog">View All Articles<ArrowRight size={19} aria-hidden="true" /></GlassButton>
    </div>
    {result.error && <p className="home-end-feedback" role="status">Published articles are temporarily unavailable. Showing sample insights.</p>}
    <div className="home-end-blog-grid">
      {articles.map(article => <article className="home-end-article" key={article.id}><Link href={article.href}>
        <div className="home-end-article-image">
          <ContentImage unoptimized src={article.image} fallback="/images/project-production-hd.jpg" alt="" width={800} height={540} loading="lazy" />
        </div>
        <span className="home-end-article-arrow circular-reveal-button" data-reveal-tone="light" aria-hidden="true"><ArrowUpRight size={23} /><span className="circular-reveal-fill pointer-events-none absolute inset-0 -z-10" /></span>
        <div className="home-end-article-content">
          <div className="home-end-article-meta"><span>{article.category}</span>{article.date && <span>{article.date}</span>}{article.sample && <span>Sample insight</span>}</div>
          <h3>{article.title}</h3><p>{article.description}</p>
        </div>
      </Link></article>)}
    </div>
  </RevealSection>;
}
