import { asset, titleOf } from '@/lib/content';
import { homepagePortfolio } from '@/lib/home-portfolio';
import HomePortfolioGrid from './home-portfolio-grid';

export default async function HomeProductPortfolio() {
  const result = await homepagePortfolio();
  // Stable creation order keeps the existing categories first as the directory grows.
  const ordered = [...result.data].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')) || String(a._id).localeCompare(String(b._id)));
  return <HomePortfolioGrid error={result.error} items={ordered.slice(0, 5).map(item => ({
    id: String(item._id),
    title: titleOf(item),
    image: asset(item.thumbnailImage || item.bannerImage || item.categoryImage),
    href: item.slug ? `/product-portfolio/${encodeURIComponent(String(item.slug))}` : '/product-portfolio',
  }))} />;
}
